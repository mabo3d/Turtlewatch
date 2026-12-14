// Private device vault. No personal data is embedded in the application.
// AES-GCM protects the payload; PBKDF2 is used because it is available in
// WebCrypto on iPadOS. A future native build should prefer Argon2id.
const DB_NAME = 'turtlewatch-private-v1';
const STORE = 'vault';
const KEY = 'current';
const ITERATIONS = 600000;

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
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function writeRecord(value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).put(value, KEY);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function derive(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Verschlüsselung wird von diesem Browser nicht unterstützt.');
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
  try {
    const key = await derive(password, new Uint8Array(record.salt));
    const plaintext = await crypto.subtle.decrypt({name:'AES-GCM', iv:new Uint8Array(record.iv)}, key, new Uint8Array(record.ciphertext));
    return {payload:JSON.parse(new TextDecoder().decode(plaintext)),key};
  } catch { throw new Error('Passwort falsch oder privater Speicher beschädigt.'); }
}

function session(payload,key,salt) {
  return {payload, save: async next => { const record=await encrypt(next,key); record.salt=salt; await writeRecord(record); return next; }};
}

export async function save(payload, password) {
  if (typeof password !== 'string' || password.length < 8) throw new Error('Das Gerätepasswort muss mindestens 8 Zeichen haben.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derive(password, salt);
  const record=await encrypt(payload,key);record.salt=Array.from(salt);await writeRecord(record);
  return session(payload,key,record.salt);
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
  return session(opened.payload,opened.key,record.salt);
}

export async function exportEncrypted() {
  const record=await readRecord();
  if (!record) throw new Error('Kein privater Tresor eingerichtet.');
  validRecord(record);
  return JSON.stringify({format:'turtlewatch-private-v1',exported_at:new Date().toISOString(),record},null,2);
}

export async function importEncrypted(serialized,password) {
  let envelope;
  try { envelope=typeof serialized==='string'?JSON.parse(serialized):serialized; } catch { throw new Error('Tresordatei ist kein gültiges JSON.'); }
  if (envelope?.format!=='turtlewatch-private-v1') throw new Error('Unbekanntes Tresordateiformat.');
  const record=validRecord(envelope.record);
  const opened=await decryptRecord(record,password);
  await writeRecord(record);
  return session(opened.payload,opened.key,record.salt);
}

export async function clear() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(KEY);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
