import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

function fakeIndexedDB() {
  let record, failWrite = false;
  let tail = Promise.resolve();
  const db = {
    close() {},
    transaction() {
      const start = tail;
      let release;
      tail = new Promise(resolve => { release = resolve; });
      const finish = callback => { callback?.(); release(); };
      const tx = {
        error: null,
        abort() { queueMicrotask(() => finish(tx.onabort)); },
        objectStore() {
          return {
            get() {
              const request = {};
              start.then(() => {
                request.result = structuredClone(record);
                request.onsuccess?.();
                if (!request.onsuccess) finish(tx.oncomplete);
              });
              return request;
            },
            put(value) {
              if (failWrite) {
                failWrite = false;
                tx.error = new Error('transaction failed');
                queueMicrotask(() => finish(tx.onabort));
              } else {
                queueMicrotask(() => { record = structuredClone(value); finish(tx.oncomplete); });
              }
            },
            delete() {
              start.then(() => {
                if (failWrite) {
                  failWrite = false;
                  tx.error = new Error('transaction failed');
                  finish(tx.onabort);
                } else {
                  record = undefined;
                  finish(tx.oncomplete);
                }
              });
            }
          };
        }
      };
      return tx;
    }
  };
  return {
    failNextWrite() { failWrite = true; },
    open() {
      const request = {result:db};
      queueMicrotask(() => request.onsuccess?.());
      return request;
    }
  };
}

test('encrypted vault rejects stale saves and failed imports without changing data', async () => {
  const storage = fakeIndexedDB();
  globalThis.indexedDB = storage;
  const vault = await import('../turtlewatch/static/secure_store.js');
  const password = 'synthetic-password';
  let first = await vault.save({version:1, journal:[{label:'TEST-ONLY'}]}, password);
  const backup = await vault.exportEncrypted();
  assert.doesNotMatch(backup, /TEST-ONLY/);
  await assert.rejects(vault.save({version:1}, password), /zwischenzeitlich/);
  const beforeIdenticalImport = await vault.unlock(password);
  first = await vault.importEncrypted(backup, password);
  await assert.rejects(beforeIdenticalImport.save({version:1, journal:[]}), /zwischenzeitlich/);
  await assert.rejects(beforeIdenticalImport.clear(), /zwischenzeitlich/);
  assert.equal((await vault.load(password)).journal[0].label, 'TEST-ONLY');
  const stale = await vault.unlock(password);
  await first.save({version:1, journal:[{label:'NEW'}]});
  await assert.rejects(stale.save({version:1, journal:[]}), /zwischenzeitlich/);
  await assert.rejects(vault.importEncrypted(backup, 'wrong-password'), /Passwort falsch/);
  await assert.rejects(vault.importEncrypted(backup, password, () => { throw new Error('unsupported'); }), /unsupported/);
  assert.equal((await vault.load(password)).journal[0].label, 'NEW');
  storage.failNextWrite();
  await assert.rejects(first.save({version:1, journal:[]}), /transaction failed/);
  assert.equal((await vault.load(password)).journal[0].label, 'NEW');
  const restored = await vault.importEncrypted(backup, password);
  assert.equal(restored.payload.journal[0].label, 'TEST-ONLY');
  await assert.rejects(first.save({version:1, journal:[]}), /zwischenzeitlich/);
  await restored.save({version:1, journal:[{label:'RESTORED'}]});
  assert.equal((await vault.load(password)).journal[0].label, 'RESTORED');
  const outcomes = await Promise.allSettled([
    restored.save({version:1, journal:[{label:'A'}]}),
    restored.save({version:1, journal:[{label:'B'}]})
  ]);
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
  assert.match(outcomes.find(result => result.status === 'rejected').reason.message, /zwischenzeitlich/);
  assert.ok(['A', 'B'].includes((await vault.load(password)).journal[0].label));
  const beforeChange = await vault.unlock(password);
  await restored.save({version:1, journal:[{label:'LATEST'}]});
  await assert.rejects(beforeChange.clear(), /zwischenzeitlich/);
  storage.failNextWrite();
  await assert.rejects(restored.clear(), /transaction failed/);
  assert.equal((await vault.load(password)).journal[0].label, 'LATEST');
  await restored.clear();
  assert.equal(await vault.exists(), false);
  await assert.rejects(restored.save({version:1}), /gelöscht/);
  await assert.rejects(restored.clear(), /gelöscht/);
  await vault.save({version:1}, password);
  await vault.clear();
  assert.equal(await vault.exists(), false);
});

test('storage persistence API is optional and can be requested explicitly', async () => {
  const storage = fakeIndexedDB();
  globalThis.indexedDB = storage;
  const vault = await import('../turtlewatch/static/secure_store.js?persist=' + Date.now());
  const originalNavigator = globalThis.navigator;
  Object.defineProperty(globalThis, 'navigator', {value:{storage:{persisted:async()=>false,persist:async()=>true}}, configurable:true});
  assert.equal(await vault.storagePersistenceGranted(), false);
  assert.equal(await vault.requestStoragePersistence(), true);
  Object.defineProperty(globalThis, 'navigator', {value:{storage:{persisted:async()=>true,persist:async()=>true}}, configurable:true});
  assert.equal(await vault.storagePersistenceGranted(), true);
  Object.defineProperty(globalThis, 'navigator', {value:{}, configurable:true});
  assert.equal(await vault.storagePersistenceGranted(), null);
  await assert.rejects(vault.requestStoragePersistence(), /nicht unterstützt/);
  if (originalNavigator === undefined) delete globalThis.navigator;
  else Object.defineProperty(globalThis, 'navigator', {value:originalNavigator, configurable:true});
});
