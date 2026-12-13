import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup,backupStatus} from '../turtlewatch/static/draft_backup.js';
export function memoryStorage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
const context={id:'test-scenario',revision:4};
test('local backup survives controller restart and is isolated by scenario/editor/revision',()=>{
 const store=memoryStorage(),first=createDraftBackup(store),data={requests:[{target:'123.456',period:'day'}],events:[{kind:'coffee',at:'2026-12-14T08:00:00+01:00'}],generated:[0]};
 first.save('planning',context,data);data.requests[0].target='1';
 const restarted=createDraftBackup(store);
 assert.equal(restarted.read('simulator',context.id),null);
 assert.equal(restarted.read('planning','other'),null);
 assert.throws(()=>restarted.restore('planning',{...context,revision:5}),/Basisrevision/);
 assert.throws(()=>restarted.save('planning',context,{new:true}),/wiederherstellen/);
 assert.deepEqual(restarted.restore('planning',context).requests,[{target:'123.456',period:'day'}]);
 restarted.save('planning',context,{next:true});assert.deepEqual(first.read('planning',context.id).data,{next:true});
 restarted.discard('planning',context.id);assert.equal(first.read('planning',context.id),null);
});
test('older editor cannot overwrite or silently clear another editor version',()=>{
 const store=memoryStorage(),a=createDraftBackup(store),b=createDraftBackup(store);
 a.save('simulator',context,{x:1});b.restore('simulator',context);b.save('simulator',context,{x:2});
 assert.throws(()=>a.save('simulator',context,{x:3}),/wiederherstellen/);
 a.discardOwned('simulator',context.id);assert.deepEqual(b.read('simulator',context.id).data,{x:2});
 assert.throws(()=>b.save('simulator',{...context,revision:5},{x:4}),/Ältere/);
 b.discardOwned('simulator',context.id);assert.equal(b.read('simulator',context.id),null);
});
test('invalid records and storage failures are reported without claiming success',()=>{
 const store=memoryStorage(),backup=createDraftBackup(store),out={};
 store.setItem('turtlewatch:test-draft:v1:planning:test-scenario','{"version":2}');
 assert.throws(()=>backup.read('planning',context.id),/beschädigt/);
 assert.equal(backupStatus(out,()=>backup.save('planning',context,{})),false);assert.match(out.textContent,/beschädigt/);
 const unavailable=createDraftBackup({getItem(){throw Error('Storage disabled');}});
 assert.equal(backupStatus(out,()=>unavailable.read('planning',context.id)),false);assert.match(out.textContent,/Storage disabled/);
 const quota=createDraftBackup({...memoryStorage(),setItem(){throw Error('Quota exceeded');}});
 assert.equal(backupStatus(out,()=>quota.save('planning',context,{})),false);assert.match(out.textContent,/Quota exceeded/);
});

test('delayed reload cannot discard a backup created or changed by another tab',()=>{
 const store=memoryStorage(),a=createDraftBackup(store),b=createDraftBackup(store);
 const empty=a.prepareDiscard('planning',context.id);
 b.save('planning',context,{x:1});assert.throws(empty,/zwischenzeitlich/);
 const delayed=a.prepareDiscard('planning',context.id);
 b.save('planning',context,{x:2});assert.throws(delayed,/zwischenzeitlich/);
 assert.deepEqual(a.read('planning',context.id).data,{x:2});
 a.prepareDiscard('planning',context.id)();assert.equal(b.read('planning',context.id),null);
});
test('external storage notifications are scoped to active editor and context, with no writes',()=>{
 const store=memoryStorage(),target=new EventTarget(),backup=createDraftBackup(store,target,e=>e.storageArea===store);
 let id=context.id,notices=0;const stop=backup.watch('planning',()=>id,()=>notices++);
 function emit(key,storageArea=store){const e=new Event('storage');Object.assign(e,{key,storageArea});target.dispatchEvent(e);}
 const key='turtlewatch:test-draft:v1:planning:test-scenario';
 emit('turtlewatch:test-draft:v1:simulator:test-scenario');emit(key,{});emit('other');assert.equal(notices,0);
 emit(key);emit(null);assert.equal(notices,2);assert.equal(backup.read('planning',id),null);
 id='other';emit(key);assert.equal(notices,2);stop();emit(null);assert.equal(notices,2);
});

test('identical content saved in another tab cannot be discarded by old ownership or pending reload',()=>{
 const store=memoryStorage(),a=createDraftBackup(store),b=createDraftBackup(store);
 a.save('planning',context,{x:1});const pending=a.prepareDiscard('planning',context.id);
 b.restore('planning',context);b.save('planning',context,{x:1});
 assert.throws(pending,/zwischenzeitlich/);
 assert.throws(()=>a.discard('planning',context.id),/zwischenzeitlich/);
 a.discardOwned('planning',context.id);assert.deepEqual(b.read('planning',context.id).data,{x:1});
 assert.throws(()=>a.save('planning',context,{x:2}),/wiederherstellen/);
});
test('legacy backups remain readable and explicit discard requires a previously inspected record',()=>{
 const store=memoryStorage(),a=createDraftBackup(store),b=createDraftBackup(store);
 store.setItem('turtlewatch:test-draft:v1:planning:test-scenario',JSON.stringify({version:1,synthetic:true,editor:'planning',context,data:{old:true}}));
 assert.throws(()=>a.discard('planning',context.id),/zuerst prüfen/);
 assert.deepEqual(a.read('planning',context.id).data,{old:true});
 b.restore('planning',context);b.save('planning',context,{old:true});
 assert.throws(()=>a.discard('planning',context.id),/zwischenzeitlich/);
 a.read('planning',context.id);a.discard('planning',context.id);assert.equal(b.read('planning',context.id),null);
});

test('failed recovery validation never acquires ownership of an incompatible backup',()=>{
 const store=memoryStorage(),a=createDraftBackup(store),b=createDraftBackup(store);
 a.save('planning',context,{invalid:true});
 assert.throws(()=>b.restore('planning',context,()=>{throw Error('Incompatible catalogue');}),/Incompatible catalogue/);
 assert.throws(()=>b.save('planning',context,{valid:true}),/wiederherstellen/);
 b.discardOwned('planning',context.id);
 assert.deepEqual(a.read('planning',context.id).data,{invalid:true});
});
test('recovery cannot acquire ownership if validation observes a concurrent write',()=>{
 const store=memoryStorage(),a=createDraftBackup(store),b=createDraftBackup(store);
 a.save('simulator',context,{x:1});
 assert.throws(()=>b.restore('simulator',context,()=>a.save('simulator',context,{x:2})),/zwischenzeitlich/);
 b.discardOwned('simulator',context.id);
 assert.deepEqual(a.read('simulator',context.id).data,{x:2});
});
