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

test('identified planning events and independent ingredient edits merge without mixing event fields',async()=>{
 const {mergeIdentifiedEvents}=await import('../turtlewatch/static/draft_merge.js');
 const ev=(id,at,locked=false)=>({event_id:id,kind:'coffee',at,locked});
 const a=ev('a','2026-12-14T08:00:00+01:00'),b=ev('b','2026-12-14T09:00:00+01:00');
 const la={...a,at:'2026-12-14T10:00:00+01:00'},cb={...b,at:'2026-12-14T11:00:00+01:00'};
 const t3={...req('20'),ingredient_id:'t3'},p=(events,optimizers)=>({scope_id:'s',selected:null,result:{},search:{events,optimizers,timezone:'Europe/Berlin'}});
 const l={scope:'s',events:[la,b],requests:[req('110'),t3],generated:[],plan_id:null,fields:{'pl-zone':'Europe/Berlin'}};
 const result=rebasePlanningDraft(base([],null,false,p([a,b],[req('100'),t3])),l,base([],null,false,p([a,cb],[req('100'),{...t3,target:'21'}])));
 assert.deepEqual(result.conflicts,[]);assert.deepEqual(result.data.events.map(e=>e.at),[la.at,cb.at]);assert.deepEqual(result.data.requests.map(r=>r.target),['110','21']);
 assert.equal(mergeIdentifiedEvents([a],[la],[{...a,at:cb.at}]).data,null);
 assert.equal(mergeIdentifiedEvents([{...a,locked:true}],[la],[a]).data,null);
 assert.throws(()=>mergeIdentifiedEvents([a,a],[la],[a]),/identitäten/);
 assert.throws(()=>mergeIdentifiedEvents([{kind:'coffee'}],[],[]),/identitäten/);
});
test('event merge preserves independent insertions and refuses ambiguous identity collisions',async()=>{
 const {mergeIdentifiedEvents}=await import('../turtlewatch/static/draft_merge.js');
 const a={event_id:'a',kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:false},b={...a,event_id:'b'};
 assert.deepEqual(mergeIdentifiedEvents([], [a],[b]).data.map(e=>e.event_id),['b','a']);
 assert.equal(mergeIdentifiedEvents([], [a],[{...a,kind:'meal'}]).data,null);
});

test('identified conflicts require explicit resolution, locked event cannot be replaced even with a supplied choice',async()=>{
 const {mergeIdentifiedEvents,indexPlanningEventIds}=await import('../turtlewatch/static/draft_merge.js');
 const e={event_id:'med-a',kind:'medication',at:'2026-12-14T08:00:00+01:00',product_id:'p4',half_units:2,locked:false};
 const local={...e,half_units:3},current={...e,at:'2026-12-14T09:00:00+01:00'};
 const conflict=mergeIdentifiedEvents([e],[local],[current]);assert.equal(conflict.data,null);assert.equal(conflict.conflicts[0].localAllowed,true);
 assert.deepEqual(mergeIdentifiedEvents([e],[local],[current],{'Ereignis med-a':'local'}).data,[local]);
 assert.deepEqual(mergeIdentifiedEvents([e],[local],[current],{'Ereignis med-a':'current'}).data,[current]);
 const locked={...current,locked:true};assert.equal(mergeIdentifiedEvents([e],[local],[locked],{'Ereignis med-a':'local'}).data,null);
 assert.deepEqual(mergeIdentifiedEvents([e],[local],[locked],{'Ereignis med-a':'current'}).data,[locked]);
 assert.equal(indexPlanningEventIds([{kind:'coffee'},{event_id:null},e]).size,1);
 assert.throws(()=>indexPlanningEventIds([e,e]),/identitäten/);
 assert.throws(()=>mergeIdentifiedEvents([e],[{...e,unrecognized:'preserve me'}],[current]),/nicht eindeutig/);
});
test('planning merge compares active weekly pattern group atomically and preserves inactive local controls',()=>{
 const e={event_id:'a',kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:false};
 const p=(hours,target='100')=>({scope_id:'s',selected:null,result:{},search:{events:[e],optimizers:[req(target)],timezone:'Europe/Berlin',monday:'2026-12-14',search_mode:'standard',automatic_hours:hours,schedules:[],automatic_day_hours:[]}});
 const l={scope:'s',events:[e],requests:[req('110')],generated:[],plan_id:null,fields:{'pl-zone':'Europe/Berlin','pl-monday':'2026-12-14','pl-pattern-mode':'automatic','pl-search-mode':'standard','pl-schedules':'unused text'},hours:[8],daily:Array.from({length:7},()=>[7])};
 const b=base([],null,false,p([8])),c=base([],null,false,p([9]));
 let r=rebasePlanningDraft(b,l,c);assert.deepEqual(r.conflicts,[]);assert.deepEqual(r.data.hours,[9]);assert.deepEqual(r.data.daily,l.daily);assert.equal(r.data.fields['pl-schedules'],'unused text');assert.equal(r.data.requests[0].target,'110');
 const conflicting={...l,hours:[10]};r=rebasePlanningDraft(b,conflicting,c);assert.deepEqual(r.conflicts,['Wochenzeitmuster']);assert.equal(r.data,null);
 assert.deepEqual(rebasePlanningDraft(b,conflicting,c,{'Wochenzeitmuster':'local'}).data.hours,[10]);
 assert.deepEqual(rebasePlanningDraft(b,conflicting,c,{'Wochenzeitmuster':'current'}).data.hours,[9]);
 const selected=base([],null,false,{...p([9]),selected:0});assert.equal(rebasePlanningDraft(b,l,selected).data,null);
 const foreign=base([],null,false,{...p([9]),scope_id:'other'});assert.equal(rebasePlanningDraft(b,l,foreign).data,null);
});

test('unchanged legacy group remains opaque while identified edits merge',async()=>{
 const {mergePlanningEvents}=await import('../turtlewatch/static/draft_merge.js');
 const legacy={kind:'medication',at:'2026-12-14T08:00:00+01:00',locked:true,product_id:'p4',half_units:2};
 const a={event_id:'a',kind:'coffee',at:'2026-12-14T09:00:00+01:00',locked:false};
 const b={...a,event_id:'b'},local={...a,at:'2026-12-14T10:00:00+01:00'};
 const r=mergePlanningEvents([legacy,a],[legacy,local],[legacy,a,b]);
 assert.deepEqual(r.conflicts,[]);assert.deepEqual(r.data.map(e=>e.event_id),[undefined,'a','b']);
 assert.deepEqual(r.data[0],legacy);assert.notEqual(r.data[0],legacy);assert.equal(r.data[1].at,local.at);
});
test('legacy changes, deletions and attempted identity assignment are rejected without guessing',async()=>{
 const {mergePlanningEvents}=await import('../turtlewatch/static/draft_merge.js');
 const legacy={kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:true};
 for(const local of [[],[{...legacy,locked:false}],[{...legacy,event_id:'invented'}],[legacy,legacy]])assert.throws(()=>mergePlanningEvents([legacy],local,[legacy]),/Historische Ereignisse/);
 assert.throws(()=>mergePlanningEvents([legacy],[legacy],[{...legacy,at:'2026-12-14T09:00:00+01:00'}]),/Historische Ereignisse/);
});
test('unchanged duplicate anonymous rows are preserved exactly, not deduplicated',async()=>{
 const {mergePlanningEvents}=await import('../turtlewatch/static/draft_merge.js');
 const legacy={kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:false};
 const a={...legacy,event_id:'a'};const r=mergePlanningEvents([legacy,legacy],[legacy,legacy,a],[legacy,legacy]);
 assert.equal(r.data.length,3);assert.deepEqual(r.data.slice(0,2),[legacy,legacy]);assert.equal(r.data[2].event_id,'a');
});

test('planning rebase preserves unchanged anonymous group when new identified events change',async()=>{
 const legacy={kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:true};
 const a={event_id:'a',kind:'meal',at:'2026-12-14T09:00:00+01:00',locked:false};
 const localEvent={...a,at:'2026-12-14T10:00:00+01:00'};
 const p=(target)=>({scope_id:'s',selected:null,result:{},search:{events:[legacy,a],optimizers:[req(target)],timezone:'Europe/Berlin'}});
 const l={scope:'s',events:[legacy,localEvent],requests:[req('100')],generated:[],plan_id:null,fields:{'pl-zone':'Europe/Berlin'}};
 const r=rebasePlanningDraft(base([],null,false,p('100')),l,base([],null,false,p('101')));
 assert.deepEqual(r.conflicts,[]);assert.deepEqual(r.data.events[0],legacy);assert.equal(r.data.events[1].at,localEvent.at);assert.equal(r.data.requests[0].target,'101');
});

test('selected variants are explicitly invalidated, not merged; locked derived events block',()=>{
 const e={event_id:'a',kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:false};
 const d={kind:'medication',at:'2026-12-14T07:00:00+01:00',product_id:'p4',half_units:2,locked:false,index:1};
 const p=(target,locked=false)=>({scope_id:'s',selected:0,result:{variants:[{events:[{...e,index:0},{...d,locked}]}]},search:{events:[e],optimizers:[req(target)],timezone:'Europe/Berlin'}});
 const b=base([],null,false,p('100')),c=base([],null,false,p('105'));
 const l={scope:'s',events:[e,d],requests:[req('100')],generated:[1],plan_id:null,fields:{'pl-zone':'Europe/Berlin'}};
 const key='Berechnete Varianten verwerfen und neu berechnen';
 assert.equal(rebasePlanningDraft(b,l,c).data,null);
 assert.equal(rebasePlanningDraft(b,l,c).details[0].currentLabel,'Nur Eingaben abgleichen; berechnete Varianten verwerfen');
 const result=rebasePlanningDraft(b,l,c,{[key]:'current'});
 assert.equal(result.data.requests[0].target,'105');assert.equal(result.data.events.length,1);assert.deepEqual(result.data.generated,[]);assert.ok(result.changes.includes(key));
 assert.equal(rebasePlanningDraft(b,l,base([],null,false,p('105',true)),{[key]:'current'}).data,null);
 assert.equal(rebasePlanningDraft(b,{...l,generated:[8]},c,{[key]:'current'}).data,null);
 assert.equal(l.events.length,2);assert.equal(c.planning.selected,0);
});

test('variant acknowledgement and input conflicts are resolved together',()=>{
 const p=target=>({scope_id:'s',selected:0,result:{variants:[{events:[]}]},search:{events:[],optimizers:[req(target)],timezone:'Europe/Berlin'}});
 const l={scope:'s',events:[],requests:[req('110')],generated:[],plan_id:null,fields:{'pl-zone':'Europe/Berlin'}};
 const b=base([],null,false,p('100')),c=base([],null,false,p('120'));
 const key='Berechnete Varianten verwerfen und neu berechnen';
 assert.deepEqual(rebasePlanningDraft(b,l,c).conflicts,[key,'Wirkstoff t4']);
 assert.equal(rebasePlanningDraft(b,l,c,{[key]:'current'}).data,null);
 assert.equal(rebasePlanningDraft(b,l,c,{'Wirkstoff t4':'local'}).data,null);
 assert.equal(rebasePlanningDraft(b,l,c,{[key]:'current','Wirkstoff t4':'local'}).data.requests[0].target,'110');
});

test('identified planning rebase retains eight groups and refuses nine',()=>{
 const groups=Array.from({length:9},(_,i)=>({...req(String(i+1)),ingredient_id:'test'+i}));
 const p=optimizers=>({scope_id:'s',selected:null,result:{},search:{events:[],optimizers,timezone:'Europe/Berlin'}});
 const l={scope:'s',events:[],requests:groups.slice(0,8),generated:[],plan_id:null,fields:{'pl-zone':'Europe/Berlin'}};
 const b=base([],null,false,p(groups.slice(0,1))),c=base([],null,false,p([{...groups[0],target:'99'}]));
 const merged=rebasePlanningDraft(b,l,c);assert.deepEqual(merged.conflicts,[]);assert.equal(merged.data.requests.length,8);assert.equal(merged.data.requests[0].target,'99');
 assert.equal(rebasePlanningDraft(b,{...l,requests:groups},c).data,null);
});
