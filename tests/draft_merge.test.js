import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeSimulatorDraft,rebasePlanningDraft,historicalBase,equalDraft} from '../turtlewatch/static/draft_merge.js';
import {createDraftBackup} from '../turtlewatch/static/draft_backup.js';
const lab=(event_id,value,locked=false)=>({event_id,value:{value,unit:'TEST'},locked});
const req=target=>({synthetic:true,ingredient_id:'t4',target,period:'week',choices:[{product_id:'p4',denominator:2}],hypothetical:false,allow_zero_days:false,enforce_stock:false});
const base=(labs=[],optimizer=null,medication_locked=false,planning=null)=>({labs,optimizer,medication_locked,planning});
const local=(labs=[],opt=null,lock=false,period='day')=>({labs,opt,lock,period});
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};

test('three-way simulator merge retains disjoint lab changes and incoming medication, with exact decimal strings',()=>{
 const b=base([lab('a','1'),lab('b','2')],req('100')),l=local([lab('a','1.123456789012'),lab('b','2')],req('100')),c=base([lab('b','2.001'),lab('a','1'),lab('c','3')],req('101'));
 const snapshots=structuredClone([b,l,c]);const result=mergeSimulatorDraft(b,l,c);
 assert.deepEqual(result.conflicts,[]);assert.deepEqual(result.changes,['Labor a']);assert.deepEqual(result.data,local([lab('b','2.001'),lab('a','1.123456789012'),lab('c','3')],req('101')));
 result.data.opt.target='999';assert.deepEqual([b,l,c],snapshots);
 assert.equal(equalDraft({b:2,a:1},{a:1,b:2}),true);assert.equal(equalDraft(['a','b'],['b','a']),false);
});
test('conflicts are field-specific and require explicit selection; medication remains atomic',()=>{
 const b=base([lab('a','1')],req('100')),l=local([lab('a','2')],{...req('123.456'),period:'day'}),c=base([lab('a','3')],{...req('200'),choices:[{product_id:'p5',denominator:1}]});
 const result=mergeSimulatorDraft(b,l,c);assert.equal(result.data,null);assert.deepEqual(result.conflicts.map(x=>[x.path,x.localAllowed]),[['Labor a',true],['Medikamentenvorgabe und Sperre',true]]);
 assert.equal(mergeSimulatorDraft(b,l,c,{'Labor a':'local'}).data,null);
 const chosen=mergeSimulatorDraft(b,l,c,{'Labor a':'current','Medikamentenvorgabe und Sperre':'local'});
 assert.deepEqual(chosen.data,local([lab('a','3')],l.opt));assert.equal(chosen.resolved.length,2);
});
test('stored and historical locks prevent a local override, including unlock plus a value change',()=>{
 const b=base([lab('a','1',true)],req('100'),true),l=local([lab('a','9')],req('90')),c=base([lab('a','1',true)],req('100'),true);
 const malicious={'Labor a':'local','Medikamentenvorgabe und Sperre':'local'};
 const result=mergeSimulatorDraft(b,l,c,malicious);assert.equal(result.data,null);assert.deepEqual(result.conflicts.map(x=>x.localAllowed),[false,false]);
 assert.deepEqual(mergeSimulatorDraft(b,l,c,{'Labor a':'current','Medikamentenvorgabe und Sperre':'current'}).data,local(c.labs,c.optimizer,true));
 assert.equal(mergeSimulatorDraft(b,l,base([lab('a','1')],req('100'),false),malicious).data,null);
 const justUnlock=mergeSimulatorDraft(b,local([lab('a','1')],req('100')),c);assert.equal(justUnlock.data.lock,false);assert.equal(justUnlock.data.labs[0].locked,false);
});
test('new or existing joint planning mode is not replaced by a single medication draft',()=>{
 const b=base([],req('100')),c=base([],null,false,{search:{events:[{locked:true}]}}),l=local([lab('a','1')],req('110'));
 const blocked=mergeSimulatorDraft(b,l,c,{'Medikamentenvorgabe und Sperre':'local'});assert.equal(blocked.data,null);assert.equal(blocked.conflicts[0].localAllowed,false);
 assert.deepEqual(mergeSimulatorDraft(b,l,c,{'Medikamentenvorgabe und Sperre':'current'}).data,local(l.labs,null));
 assert.deepEqual(mergeSimulatorDraft(b,local(l.labs,b.optimizer),c).data,local(l.labs,null));
 assert.equal(mergeSimulatorDraft(c,local(l.labs,req('110')),c).data,null);
});
test('identical edits coalesce and disjoint deletion is retained, malformed or duplicate lab IDs are rejected',()=>{
 const b=base([lab('a','1'),lab('b','2')]),l=local([lab('b','4')]),c=base([lab('a','1'),lab('b','4')]);
 assert.deepEqual(mergeSimulatorDraft(b,l,c).data,local([lab('b','4')]));
 assert.throws(()=>mergeSimulatorDraft(b,local([lab('a','1'),lab('a','2')]),c),/Laborentwurf ungültig/);
 assert.throws(()=>mergeSimulatorDraft(b,local([lab('a','1e3')]),c),/Laborentwurf ungültig/);
 assert.throws(()=>mergeSimulatorDraft(b,{...local([]),opt:undefined},c),/Medikamentenentwurf ungültig/);
});
test('planning rebases only across unchanged medication, search, result and lock, preserving entire local data',()=>{
 const p={scope_id:'a',search:{optimizers:[req('100')],events:[{kind:'coffee',locked:true}]},result:{variants:[1,2]},selected:0};
 const b=base([],null,false,p),c=base([lab('a','1')],null,false,p),l={requests:[req('123.456'),{...req('7.125'),ingredient_id:'t3'}],events:[{locked:true},{locked:false}],generated:[1],fields:{x:'y'}};
 const merged=rebasePlanningDraft(b,l,c);assert.deepEqual(merged.conflicts,[]);assert.deepEqual(merged.data,l);merged.data.requests[0].target='1';assert.equal(l.requests[0].target,'123.456');
 assert.equal(rebasePlanningDraft(b,l,base([],null,false,{...p,selected:1})).data,null);
 assert.equal(rebasePlanningDraft(b,l,base([],null,true,p)).data,null);
 assert.equal(rebasePlanningDraft(base([],req('100')),l,base([],req('101'))).data,null);
});
test('historical comparison rejects foreign context, missing or duplicate history, and racing revisions',()=>{
 const context={id:'a',revision:2},r={workspace_id:'a',revision:2,payload:base()},w={id:'a',current:{workspace_id:'a',revision:3,payload:base()}};
 assert.deepEqual(historicalBase(w,[r],context,3),r.payload);
 assert.throws(()=>historicalBase(w,[],context,3),/Basisrevision/);
 assert.throws(()=>historicalBase(w,[r,r],context,3),/Basisrevision/);
 assert.throws(()=>historicalBase(w,[r,{...r,revision:4}],context,3),/Revision geändert/);
 assert.throws(()=>historicalBase(w,[r],context,4),/Revision geändert/);
 assert.throws(()=>historicalBase(w,[{...r,workspace_id:'b'}],context,3),/Szenariokontext/);
});
test('local backup rebase replaces only the exact inspected record; concurrent edits and storage failures preserve prior state',()=>{
 const store=memory(),a=createDraftBackup(store),b=createDraftBackup(store),ctx={id:'a',revision:2},next={id:'a',revision:3};
 a.save('simulator',ctx,{x:1});const stale=a.read('simulator','a');b.restore('simulator',ctx);b.save('simulator',ctx,{x:2});
 assert.throws(()=>a.rebase('simulator',stale,next,{x:3}),/zwischenzeitlich/);assert.deepEqual(a.read('simulator','a').data,{x:2});
 const fresh=a.read('simulator','a');const fail=createDraftBackup({...store,setItem(){throw Error('quota');}});assert.throws(()=>fail.rebase('simulator',fresh,next,{x:3}),/quota/);assert.deepEqual(a.read('simulator','a'),fresh);
 a.rebase('simulator',fresh,next,{x:3});assert.deepEqual(b.read('simulator','a').context,next);assert.deepEqual(a.restore('simulator',next),{x:3});
 b.discardOwned('simulator','a');assert.deepEqual(a.read('simulator','a').data,{x:3});
 assert.throws(()=>a.rebase('simulator',fresh,{id:'b',revision:4},{}),/Revisionsabgleich/);
});
