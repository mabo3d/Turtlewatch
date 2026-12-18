// Private device vault. No personal data is embedded in the application.
// AES-GCM protects the payload; PBKDF2 is used because it is available in
// WebCrypto on iPadOS. A future native build should prefer Argon2id.
const DB_NAME = 'turtlewatch-private-v1';
const STORE = 'vault';
const KEY = 'current';
const ITERATIONS = 600000;
const CRYPTO_UNSUPPORTED = 'Verschlüsselung wird von diesem Browser nicht unterstützt.';
const PERSIST_UNSUPPORTED = 'Dauerhafte Datenspeicherung wird von diesem Browser nicht unterstützt.';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Privater Speicher nicht verfügbar'));
  });
}

async function readRecord() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(KEY);
    tx.oncomplete = () => { db.close(); resolve(request.result || null); };
    tx.onabort = () => { db.close(); reject(tx.error || request.error || new Error('Privater Speicher konnte nicht gelesen werden.')); };
  });
}

async function writeRecord(value, expected) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite'), store = tx.objectStore(STORE);
    const request = store.get(KEY);
    let conflict = false;
    request.onsuccess = () => {
      if (JSON.stringify(request.result || null) !== JSON.stringify(expected)) {
        conflict = true;
        tx.abort();
        return;
      }
      if (value === null) store.delete(KEY);
      else store.put(value, KEY);
    };
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => {
      db.close();
      reject(conflict ? new Error('Der Tresor wurde zwischenzeitlich geändert. Bitte erneut entsperren.') :
        tx.error || request.error || new Error(value === null ? 'Privater Speicher konnte nicht gelöscht werden.' : 'Privater Speicher konnte nicht gespeichert werden.'));
    };
  });
}

function requireCrypto() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) throw new Error(CRYPTO_UNSUPPORTED);
}

async function derive(password, salt) {
  requireCrypto();
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:ITERATIONS, hash:'SHA-256'}, material,
    {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
}

export async function exists() { return Boolean(await readRecord()); }

function validRecord(record) {
  if (!record || record.version !== 1 || record.iterations !== ITERATIONS || !Array.isArray(record.salt) || record.salt.length !== 16 || !Array.isArray(record.iv) || record.iv.length !== 12 || !Array.isArray(record.ciphertext) || record.ciphertext.length < 17) throw new Error('Ungültige oder unvollständige Tresordatei.');
  const arrays=[record.salt,record.iv,record.ciphertext];
  if (arrays.some(a=>a.some(x=>!Number.isInteger(x)||x<0||x>255))) throw new Error('Ungültiges Tresordateiformat.');
  return record;
}

async function encrypt(payload,key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, data);
  return {version:1, iterations:ITERATIONS, salt:null, iv:Array.from(iv), ciphertext:Array.from(new Uint8Array(ciphertext))};
}

async function decryptRecord(record,password) {
  validRecord(record);
  requireCrypto();
  try {
    const key = await derive(password, new Uint8Array(record.salt));
    const plaintext = await crypto.subtle.decrypt({name:'AES-GCM', iv:new Uint8Array(record.iv)}, key, new Uint8Array(record.ciphertext));
    return {payload:JSON.parse(new TextDecoder().decode(plaintext)),key};
  } catch { throw new Error('Passwort falsch oder privater Speicher beschädigt.'); }
}

function session(payload,key,initialRecord) {
  let expected = initialRecord, closed = false;
  return {payload, save: async next => {
    if (closed) throw new Error('Der Tresor wurde gelöscht. Bitte neu einrichten.');
    const previous = expected;
    const record=await encrypt(next,key); record.salt=initialRecord.salt;
    await writeRecord(record,previous);
    expected=record;
    return next;
  }, clear: async () => {
    if (closed) throw new Error('Der Tresor wurde bereits gelöscht.');
    const previous = expected;
    await writeRecord(null,previous);
    closed = true;
  }};
}

export async function save(payload, password) {
  if (typeof password !== 'string' || password.length < 8) throw new Error('Das Gerätepasswort muss mindestens 8 Zeichen haben.');
  requireCrypto();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derive(password, salt);
  const record=await encrypt(payload,key);record.salt=Array.from(salt);await writeRecord(record,null);
  return session(payload,key,record);
}

export async function load(password) {
  const record = await readRecord();
  if (!record) return null;
  return (await decryptRecord(record,password)).payload;
}

export async function unlock(password) {
  const record=await readRecord();
  if (!record) return null;
  const opened=await decryptRecord(record,password);
  return session(opened.payload,opened.key,record);
}

export async function exportEncrypted() {
  const record=await readRecord();
  if (!record) throw new Error('Kein privater Tresor eingerichtet.');
  validRecord(record);
  return JSON.stringify({format:'turtlewatch-private-v1',exported_at:new Date().toISOString(),record},null,2);
}

export async function importEncrypted(serialized,password,validatePayload = () => {}) {
  const previous = await readRecord();
  let envelope;
  try { envelope=typeof serialized==='string'?JSON.parse(serialized):serialized; } catch { throw new Error('Tresordatei ist kein gültiges JSON.'); }
  if (envelope?.format!=='turtlewatch-private-v1') throw new Error('Unbekanntes Tresordateiformat.');
  const record=validRecord(envelope.record);
  const opened=await decryptRecord(record,password);
  validatePayload(opened.payload);
  const imported = {...record, mutation_id:Array.from(crypto.getRandomValues(new Uint8Array(16)))};
  await writeRecord(imported,previous);
  return session(opened.payload,opened.key,imported);
}

export async function clear() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('Privater Speicher konnte nicht gelöscht werden.')); };
  });
}

function storageManager() {
  const storage = globalThis.navigator?.storage;
  return storage?.persisted && storage?.persist ? storage : null;
}

export async function storagePersistenceGranted() {
  const storage = storageManager();
  if (!storage) return null;
  return Boolean(await storage.persisted());
}

export async function requestStoragePersistence() {
  const storage = storageManager();
  if (!storage) throw new Error(PERSIST_UNSUPPORTED);
  return Boolean(await storage.persist());
}
