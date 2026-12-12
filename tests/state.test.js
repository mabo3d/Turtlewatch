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
