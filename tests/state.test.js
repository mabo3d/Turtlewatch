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

test('scenario context guard protects dirty drafts but permits a buffered mode toggle',async()=>{
 const {createContextGuard}=await import('../turtlewatch/static/scenario_sync.js');
 const guard=createContextGuard();let dirty=true,busy=false;
 const unregister=guard.register('Planung',()=>({dirty,busy}));
 for(const operation of ['switch','create','restore'])assert.match(guard.begin(operation).error,/ungespeicherter Entwurf/);
 const off=guard.begin('toggle');assert.equal(guard.transitioning(),true);
 assert.match(guard.begin('switch').error,/Szenariowechsel läuft/);off.release();assert.equal(guard.transitioning(),false);
 busy=true;assert.match(guard.begin('toggle').error,/laufende Bearbeitung/);busy=false;dirty=false;
 const first=guard.begin('switch');assert.equal(guard.transitioning(),true);first.release();
 const second=guard.begin('create');first.release();assert.equal(guard.transitioning(),true,'alte Freigabe darf neueren Wechsel nicht öffnen');second.release();
 dirty=true;unregister();const third=guard.begin('restore');assert.ok(third.release);third.release();
});
test('a rejected scenario operation cannot acquire the transition lock',async()=>{
 const {createContextGuard}=await import('../turtlewatch/static/scenario_sync.js');const guard=createContextGuard();
 guard.register('Planung',()=>({dirty:true,busy:false}));guard.register('Forschung',()=>({dirty:false,busy:true}));
 assert.ok(guard.begin('switch').error);assert.ok(guard.begin('toggle').error);assert.equal(guard.transitioning(),false);
});

test('live draft projections are scoped, revision-labelled and isolated from editor mutation',async()=>{
 const {createDraftProjections,draftNotice}=await import('../turtlewatch/static/scenario_sync.js');
 const bus=createDraftProjections();let calls=0;const unsub=bus.subscribe(()=>calls++);
 const context={id:'a',revision:4},p={requests:[{ingredient_id:'t4',target:'123.456',period:'day',choices:[{product_id:'p',denominator:2}]}],events:7};
 bus.publish('planning',context,p);p.requests[0].target='1';context.revision=9;
 assert.equal(bus.read('planning','b'),null);assert.equal(bus.read('simulator','a'),null);
 const view=bus.read('planning','a');assert.equal(view.context.revision,4);assert.equal(view.projection.requests[0].target,'123.456');view.projection.requests[0].target='0';
 const text=draftNotice(bus.read('planning','a'),5);assert.match(text,/123\.456 µg\/Tag/);assert.match(text,/neuerer gespeicherter Stand/);assert.match(text,/keine Übernahme oder medizinische Freigabe/);
 assert.equal(draftNotice(null,5),'');assert.throws(()=>bus.publish('planning',{id:'a',revision:-1},p));
 bus.clear('planning');assert.equal(bus.read('planning','a'),null);assert.equal(calls,2);unsub();bus.publish('planning',{id:'b',revision:0},p);assert.equal(calls,2);
});

test('new event IDs are independent of timing and retained through manual edits and both projections',async()=>{
 const {newPlanningEventId,variantEventProjection,editDraftEvent,timeVariantProjection}=await import('../turtlewatch/static/scenario_sync.js');
 const id=newPlanningEventId(),second=newPlanningEventId();assert.match(id,/^evt-[a-f0-9]{32}$/);assert.notEqual(id,second);
 const row={index:0,event_id:id,kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:false};
 const synthetic={index:1,kind:'medication',at:row.at,locked:false};
 const projected=variantEventProjection({events:[row,synthetic]},1);assert.equal(projected.events[0].event_id,id);assert.equal(projected.events[1].event_id,undefined);
 const moved=editDraftEvent(projected.events,projected.generated,0,'move','2026-12-14T09:00:00+01:00');assert.equal(moved.events[0].event_id,id);
 const promoted=editDraftEvent(moved.events,moved.generated,1,'move','2026-12-14T10:00:00+01:00');assert.match(promoted.events[1].event_id,/^evt-/);assert.notEqual(promoted.events[1].event_id,id);assert.equal(promoted.generated.size,0);
 const time=timeVariantProjection({events:promoted.events.map((e,index)=>({...e,index}))},promoted.events,promoted.generated);assert.deepEqual(time.events.map(e=>e.event_id),promoted.events.map(e=>e.event_id));
});
