import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup,withDraftWriteLock,backupStatus,afterMutation} from '../turtlewatch/static/draft_backup.js';

// Deterministic Web Locks test double. No claim of real browser validation.
function environment(){
 const map=new Map();let tail=Promise.resolve(),active=false;const calls=[];
 const locks={request(name,options,fn){
  calls.push({name,options});
  const run=tail.then(async()=>{assert.equal(active,false);active=true;try{return await fn();}finally{active=false;}});
  tail=run.catch(()=>{});return run;
 }};
 const storage={getItem:k=>map.get(k)??null,setItem(k,v){assert.equal(active,true,'unprotected write');map.set(k,v);},removeItem(k){assert.equal(active,true,'unprotected delete');map.delete(k);}};
 const client=()=>withDraftWriteLock(createDraftBackup(storage),()=>locks);
 return {client,locks,storage,map,calls};
}
const ctx={id:'test-scenario',revision:4};
const lockName='turtlewatch:test-draft:v1:write';
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};

test('exclusive lock prevents competing first saves and snapshots the queued edit',async()=>{
 const {client,locks,calls}=environment(),a=client(),b=client(),gate=defer();
 const blocker=locks.request(lockName,{mode:'exclusive'},()=>gate.promise);
 const data={values:[1]};const first=a.save('planning',ctx,data);data.values[0]=99;
 const competing=b.save('planning',ctx,{values:[2]});const rejection=assert.rejects(competing,/wiederherstellen/);
 assert.equal(a.read('planning',ctx.id),null);gate.resolve();await blocker;await first;await rejection;
 assert.deepEqual(b.read('planning',ctx.id).data,{values:[1]});
 assert.ok(calls.every(c=>c.name===lockName&&c.options.mode==='exclusive'));
});
test('explicit discard is fenced at request time, not after lock wait or later reads',async()=>{
 const {client,locks}=environment(),a=client(),b=client(),gate=defer();
 await a.save('planning',ctx,{x:1});b.restore('planning',ctx);
 const blocker=locks.request(lockName,{mode:'exclusive'},()=>gate.promise);
 const newer=b.save('planning',ctx,{x:2});const discard=a.discard('planning',ctx.id);const rejection=assert.rejects(discard,/zwischenzeitlich/);
 gate.resolve();await blocker;await newer;await rejection;assert.deepEqual(a.read('planning',ctx.id).data,{x:2});
 // The explicit new inspection is allowed to discard exactly that record.
 await a.discard('planning',ctx.id);assert.equal(b.read('planning',ctx.id),null);
});
test('save, reload-discard, rebase and server-save cleanup share the lock and preserve newer records',async()=>{
 const {client,locks}=environment(),a=client(),b=client(),gate=defer();
 await a.save('simulator',ctx,{x:1});const old=a.read('simulator',ctx.id),reload=a.prepareDiscard('simulator',ctx.id);b.restore('simulator',ctx);
 const blocker=locks.request(lockName,{mode:'exclusive'},()=>gate.promise);
 const newer=b.save('simulator',ctx,{x:2});const pendingReload=assert.rejects(reload(),/zwischenzeitlich/);
 const pendingRebase=assert.rejects(a.rebase('simulator',old,{...ctx,revision:5},{x:3}),/zwischenzeitlich/);
 const cleanup=a.discardOwned('simulator',ctx.id);
 gate.resolve();await blocker;await newer;await pendingReload;await pendingRebase;await cleanup;
 assert.deepEqual(a.read('simulator',ctx.id).data,{x:2});
 const record=b.read('simulator',ctx.id);await b.rebase('simulator',record,{...ctx,revision:5},{x:4});
 assert.equal(a.read('simulator',ctx.id).context.revision,5);await b.discardOwned('simulator',ctx.id);assert.equal(a.read('simulator',ctx.id),null);
});
test('unsupported or rejected lock never falls back to an unprotected mutation',async()=>{
 const {storage,map}=environment();const out={};const unsupported=withDraftWriteLock(createDraftBackup(storage),()=>null);
 assert.equal(backupStatus(out,()=>unsupported.save('planning',ctx,{})),false);assert.match(out.textContent,/Web Locks erforderlich/);assert.equal(map.size,0);
 const rejected=withDraftWriteLock(createDraftBackup(storage),()=>({request:()=>Promise.reject(Error('Lock denied'))}));
 assert.equal(await backupStatus(out,()=>rejected.save('planning',ctx,{})),false);assert.match(out.textContent,/Lock denied/);assert.equal(map.size,0);
});
test('pending status never claims a write succeeded and old completions do not replace newer messages',async()=>{
 const out={},first=defer(),second=defer();
 const a=backupStatus(out,()=>afterMutation(first.promise,()=> 'old saved'));
 assert.match(out.textContent,/ausstehend/);
 const b=backupStatus(out,()=>afterMutation(second.promise,()=> 'new saved'));
 second.resolve();assert.equal(await b,true);first.resolve();assert.equal(await a,true);assert.equal(out.textContent,'new saved');
});
test('legacy records are recovered without migration or loss, then protected by the same lock',async()=>{
 const {map,client}=environment(),a=client();const key='turtlewatch:test-draft:v1:planning:'+ctx.id;
 const legacy={version:1,synthetic:true,editor:'planning',context:ctx,data:{x:1}};map.set(key,JSON.stringify(legacy));
 assert.deepEqual(a.restore('planning',ctx),legacy.data);assert.equal(map.get(key),JSON.stringify(legacy));
 await a.save('planning',ctx,{x:2});assert.match(a.read('planning',ctx.id).write_id,/^[a-f0-9]{32}$/);assert.deepEqual(a.read('planning',ctx.id).data,{x:2});
});
