import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../turtlewatch/static/state.js';
test('initial state and notifications',()=>{const store=createStore();assert.equal(store.get().settings,null);let seen;const unsub=store.subscribe(s=>seen=s);store.set({settings:{language_level:1}});assert.equal(seen.settings.language_level,1);unsub();store.set({settings:null});assert.equal(seen.settings.language_level,1);});
test('independent stores and retained keys',()=>{const a=createStore(),b=createStore();a.set({status:{version:'0.3'}});a.set({settings:{language_level:2}});assert.equal(a.get().status.version,'0.3');assert.equal(b.get().status,null);});

test('scenario revision decisions preserve unsaved edits and reject stale responses',async()=>{
 const {revisionDecision}=await import('../turtlewatch/static/scenario_sync.js');
 const token={id:'a',revision:4},w=(id,revision)=>({id,current:{revision}});
 assert.equal(revisionDecision(token,true,w('a',4),'a'),'keep');
 assert.equal(revisionDecision(token,true,w('a',5),'a'),'conflict');
 assert.equal(revisionDecision(token,false,w('a',3),'a'),'ignore');
 assert.equal(revisionDecision(token,false,w('b',5),'a'),'ignore');
 assert.equal(revisionDecision(token,false,w('a',5),'a'),'restore');
});
test('medication projection never aliases saved requests or drops second ingredient',async()=>{
 const {medicationProjection,compatiblePlanningRequest}=await import('../turtlewatch/static/scenario_sync.js');
 const r={ingredient_id:'t4',target:'175',choices:[{denominator:2}],hypothetical:false,allow_zero_days:false};
 const p={optimizer:r,planning:{search:{optimizers:[r,{...r,ingredient_id:'t3'}]},selected:1,scope_id:'s'}};
 const projection=medicationProjection(p);assert.equal(projection.mode,'planning');assert.equal(projection.requests.length,2);
 projection.requests[0].target='1';assert.equal(r.target,'175');assert.equal(compatiblePlanningRequest(r),true);assert.equal(compatiblePlanningRequest({...r,allow_zero_days:true}),false);
 assert.equal(medicationProjection({optimizer:r}).mode,'optimizer');assert.equal(medicationProjection({}).mode,'baseline');
});
test('variant projection distinguishes original inputs from generated events after sorting',async()=>{
 const {variantEventProjection}=await import('../turtlewatch/static/scenario_sync.js');
 const {events,generated}=variantEventProjection({events:[{index:2,kind:'medication',at:'first'},{index:0,kind:'coffee',at:'second'},{index:1,kind:'medication',at:'third'}]},2);
 assert.equal(generated.size,1);assert.deepEqual(events.filter(e=>!generated.has(e)).map(e=>e.at),['second','third']);
});
test('locked draft events require explicit unlock before removal or movement',async()=>{
 const {editDraftEvent}=await import('../turtlewatch/static/scenario_sync.js');
 const a={at:'2026-12-14T08:00:00+01:00',locked:true}, b={at:'2026-12-14T09:00:00+01:00',locked:false};const events=[a,b],generated=new Set([b]);
 assert.throws(()=>editDraftEvent(events,generated,0,'remove'));
 assert.throws(()=>editDraftEvent(events,generated,0,'move','2026-12-14T07:00:00+01:00'));
 const unlocked=editDraftEvent(events,generated,0,'unlock');assert.equal(a.locked,true);assert.equal(unlocked.events[0].locked,false);assert.equal(unlocked.generated.has(b),true);
 assert.equal(editDraftEvent(unlocked.events,unlocked.generated,0,'remove').events.length,1);
});
test('manual editing promotes only the affected generated row and preserves local day',async()=>{
 const {editDraftEvent,timeVariantProjection}=await import('../turtlewatch/static/scenario_sync.js');
 const a={at:'2026-12-14T08:00:00+01:00',locked:false},b={at:'2026-12-15T08:00:00+01:00',locked:false};const events=[a,b],generated=new Set(events);
 assert.throws(()=>editDraftEvent(events,generated,0,'move','2026-12-15T07:00:00+01:00'));
 const r=editDraftEvent(events,generated,0,'move','2026-12-14T07:00:00+01:00');assert.equal(r.generated.has(r.events[0]),false);assert.equal(r.generated.has(b),true);assert.equal(generated.size,2);
 const t=timeVariantProjection({events:[{...b,index:1},{...r.events[0],index:0}]},r.events,r.generated);assert.equal(t.generated.has(t.events[0]),true);assert.equal(t.generated.has(t.events[1]),false);
});


test('revision fence rejects delayed reads even after local context reset',async()=>{
 const {createRevisionFence,revisionDecision}=await import('../turtlewatch/static/scenario_sync.js');
 const fence=createRevisionFence(),w=(id,revision)=>({id,current:{revision}});
 assert.equal(fence.accept('a',4),true);assert.equal(fence.accept('a',7),true);
 assert.equal(fence.accept('a',6),false);assert.equal(fence.revision('a'),7);
 assert.equal(fence.accept('b',1),true);assert.equal(fence.accept('a',7),true);
 assert.equal(fence.accept('a',NaN),false);assert.equal(fence.accept('',1),false);
 assert.equal(revisionDecision({id:'a',revision:7},false,w('a',7),'a'),'keep');
 assert.equal(revisionDecision(null,true,w('a',7),'a'),'conflict');
 assert.equal(revisionDecision(null,false,w('a',7),'a'),'restore');
 assert.equal(revisionDecision(null,false,{id:'a',current:{revision:7,workspace_id:'b'}},'a'),'ignore');
});
