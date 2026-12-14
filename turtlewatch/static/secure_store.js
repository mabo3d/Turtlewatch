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

export async function save(payload, password) {
  if (typeof password !== 'string' || password.length < 8) throw new Error('Das Gerätepasswort muss mindestens 8 Zeichen haben.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt);
  const data = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, data);
  await writeRecord({version:1, iterations:ITERATIONS, salt:Array.from(salt), iv:Array.from(iv), ciphertext:Array.from(new Uint8Array(ciphertext))});
}

export async function load(password) {
  const record = await readRecord();
  if (!record) return null;
  try {
    const key = await derive(password, new Uint8Array(record.salt));
    const plaintext = await crypto.subtle.decrypt({name:'AES-GCM', iv:new Uint8Array(record.iv)}, key, new Uint8Array(record.ciphertext));
    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch { throw new Error('Passwort falsch oder privater Speicher beschädigt.'); }
}

export async function clear() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(KEY);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
