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
