// Local recovery only for artificial test drafts. Never a server revision.
// Storage errors are visible; no automatic adoption of stale or foreign data.
export function createDraftBackup(storage,events=null,matchesArea=()=>true){
 const key=(editor,id)=>`turtlewatch:test-draft:v1:${editor}:${encodeURIComponent(id)}`;
 const owned=new Map(),observed=new Map();
 // A fresh write identity also distinguishes identical content and ABA changes.
 function encode(editor,context,data){
  const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));
  const write_id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return JSON.stringify({version:1,synthetic:true,editor,context,data,write_id});
 }
 function parse(raw,editor,id){
  if(raw===null)return null;
  const record=JSON.parse(raw);
  if(record?.version!==1||record.synthetic!==true||record.editor!==editor||record.context?.id!==id||!Number.isInteger(record.context.revision)||record.context.revision<0||!record.data||typeof record.data!=='object'||Array.isArray(record.data))throw Error('Lokale Sicherung beschädigt oder inkompatibel.');
  return record;
 }
 function read(editor,id){const k=key(editor,id),raw=storage.getItem(k),record=parse(raw,editor,id);observed.set(k,raw);return record;}
 return {
  read,
  // Capture before an asynchronous reload. A different tab may save while
  // the server read is pending; never discard that newer record on completion.
  prepareDiscard(editor,id){
   const k=key(editor,id);let expected;
   try{expected=storage.getItem(k);}catch(e){return ()=>{throw e;};}
   return ()=>{
    if(storage.getItem(k)!==expected)throw Error('Lokale Sicherung wurde zwischenzeitlich geändert und bleibt erhalten.');
    if(expected!==null)storage.removeItem(k);owned.delete(k);observed.set(k,null);
   };
  },
  // Notifications only: do not acquire ownership, adopt data or write on a
  // storage event. A clear() notification also concerns the active context.
  watch(editor,currentId,notify){
   const listener=e=>{const id=currentId();if(id&&matchesArea(e)&&(e.key===null||e.key===key(editor,id)))notify();};
   events?.addEventListener?.('storage',listener);
   return ()=>events?.removeEventListener?.('storage',listener);
  },
  save(editor,context,data){
   if(!context?.id||!Number.isInteger(context.revision)||context.revision<0)throw Error('Entwurfskontext fehlt');
   const k=key(editor,context.id),raw=storage.getItem(k),old=parse(raw,editor,context.id);
   if(old&&old.context.revision!==context.revision)throw Error('Ältere lokale Sicherung zuerst ausdrücklich verwerfen.');
   if(raw!==null&&owned.get(k)!==raw)throw Error('Vorhandene lokale Sicherung zuerst wiederherstellen oder ausdrücklich verwerfen.');
   const next=encode(editor,context,data);storage.setItem(k,next);owned.set(k,next);observed.set(k,next);
  },
  restore(editor,context,validate=()=>{}){
   const k=key(editor,context.id),raw=storage.getItem(k),record=parse(raw,editor,context.id);
   if(!record)return null;if(record.context.revision!==context.revision)throw Error('Basisrevision abweichend – lokale Sicherung nicht übernommen.');
   // A rejected recovery must never confer write/delete ownership.
   validate(record.data);
   if(storage.getItem(k)!==raw)throw Error('Lokale Sicherung wurde zwischenzeitlich geändert.');
   owned.set(k,raw);observed.set(k,raw);return record.data;
  },
  // Explicit rebase of the exact previously inspected record. This is not a
  // cross-tab transaction; the server still checks the expected revision.
  rebase(editor,record,context,data){
   if(record?.editor!==editor||record.context?.id!==context?.id||!context?.id||!Number.isInteger(context.revision)||context.revision<=record.context.revision||!data||typeof data!=='object'||Array.isArray(data))throw Error('Ungültiger Revisionsabgleich.');
   const k=key(editor,context.id),raw=storage.getItem(k),old=parse(raw,editor,context.id);
   if(!old||JSON.stringify(old)!==JSON.stringify(record))throw Error('Lokale Sicherung wurde zwischenzeitlich geändert.');
   const next=encode(editor,context,data);storage.setItem(k,next);owned.set(k,next);observed.set(k,next);
  },
  prepareExplicitDiscard(editor,id){
   const k=key(editor,id),raw=storage.getItem(k);
   if(raw!==null&&raw!==observed.get(k)&&raw!==owned.get(k))throw Error('Lokale Sicherung wurde zwischenzeitlich geändert – zuerst prüfen.');
   return ()=>{if(storage.getItem(k)!==raw)throw Error('Lokale Sicherung wurde zwischenzeitlich geändert – zuerst prüfen.');if(raw!==null)storage.removeItem(k);owned.delete(k);observed.set(k,null);};
  },
  discard(editor,id){this.prepareExplicitDiscard(editor,id)();},
  // A successful explicit server save may remove only the backup last written
  // or recovered by this editor, never another tab's newer backup.
  discardOwned(editor,id){const k=key(editor,id),raw=storage.getItem(k);if(raw!==null&&owned.get(k)===raw){storage.removeItem(k);observed.set(k,null);}owned.delete(k);}
 };
}
// All mutating browser operations use the same origin-wide exclusive Web Lock.
// A synchronous storage read/check/write runs entirely inside the lock callback.
// Older clients which do not use this protocol must not run concurrently.
export function withDraftWriteLock(backup,getLocks=()=>globalThis.navigator?.locks){
 function write(fn){
  const locks=getLocks();
  if(!locks?.request)throw Error('Sichere lokale Speicherung nicht verfügbar (Web Locks erforderlich). Entwurf im Editor erhalten; ausdrücklich als Serverrevision speichern.');
  return locks.request('turtlewatch:test-draft:v1:write',{mode:'exclusive'},fn);
 }
 return {read:backup.read,watch:backup.watch,restore:backup.restore,canWrite:()=>!!getLocks()?.request,
  save(editor,context,data){const c=structuredClone(context),d=structuredClone(data);return write(()=>backup.save(editor,c,d));},
  rebase(editor,record,context,data){const r=structuredClone(record),c=structuredClone(context),d=structuredClone(data);return write(()=>backup.rebase(editor,r,c,d));},
  prepareDiscard(editor,id){const discard=backup.prepareDiscard(editor,id);return ()=>write(discard);},
  discard(editor,id){const discard=backup.prepareExplicitDiscard(editor,id);return write(discard);},
  discardOwned(editor,id){return write(()=>backup.discardOwned(editor,id));}
 };
}
// Node-based controller tests do not provide localStorage. Keep a process-local
// fallback there; browsers always use their device-local localStorage.
const memoryStorage=new Map();
const browserStorage={
 getItem:k=>globalThis.localStorage?.getItem(k)??memoryStorage.get(k)??null,
 setItem:(k,v)=>globalThis.localStorage?.setItem(k,v)??memoryStorage.set(k,v),
 removeItem:k=>globalThis.localStorage?.removeItem(k)??memoryStorage.delete(k)
};
export const draftBackup=withDraftWriteLock(createDraftBackup(browserStorage,globalThis,e=>{try{return e.storageArea===globalThis.localStorage;}catch{return false;}}));
// Keep recovery status separate from calculation status and server persistence.
// A newer status supersedes an older asynchronous completion.
const statusSequence=new WeakMap();
export function afterMutation(result,next){return result?.then?result.then(next):next();}
export function backupStatus(out,fn){
 const seq=(statusSequence.get(out)||0)+1;statusSequence.set(out,seq);
 const show=message=>{if(statusSequence.get(out)===seq)out.textContent=message||'';return true;};
 const fail=e=>{if(statusSequence.get(out)===seq)out.textContent='Lokale Zwischensicherung: '+e.message;return false;};
 try{const message=fn();if(message?.then){out.textContent='Lokale Zwischensicherung: Schreibvorgang ausstehend …';return message.then(show,fail);}return show(message);}catch(e){return fail(e);}
}
