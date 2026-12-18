import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createModelDependencies,createLatestTaskQueue,fetchModelWorkspace,modelContextCurrent} from '../turtlewatch/static/model_dependencies.js';
import {scenarioRevisions,scenarioDrafts} from '../turtlewatch/static/scenario_sync.js';
import {absorptionUI} from '../turtlewatch/static/absorption.js';
import {planningUI} from '../turtlewatch/static/planning.js';
import {createDraftBackup} from '../turtlewatch/static/draft_backup.js';

// Deterministic DOM test doubles exercise the actual controllers, not a browser.
class Node extends EventTarget {
 constructor(tag='div',ns=''){super();this.tag=tag;this.namespaceURI=ns;this.children=[];this._value='';this.checked=false;this.disabled=false;this.hidden=false;this.dataset={};this.textContent='';}
 get value(){return this._value;}
 set value(v){this._value=String(v);}
 get options(){return this.children.filter(n=>n.tag==='option');}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;if(this.tag==='select')this._value=this.options[0]?.value??'';}
 setAttribute(){}
 insertAdjacentElement(){}
 querySelectorAll(selector){
  const rules=selector.split(','),result=[];
  const matches=(n,r)=>r==='input:checked'?n.tag==='input'&&n.checked:r===n.tag;
  const visit=n=>{for(const child of n.children||[]){if(rules.some(r=>matches(child,r)))result.push(child);visit(child);}};visit(this);return result;
 }
 querySelector(selector){return this.querySelectorAll(selector)[0]??null;}
}
class MockDocument extends EventTarget {
 constructor(){super();this.nodes=new Map();}
 getElementById(id){if(!this.nodes.has(id))this.nodes.set(id,new Node(/^(pl-scope|pl-product|pl-opt-ingredient|pl-second-ingredient)$/.test(id)?'select':'div'));return this.nodes.get(id);}
 createElement(tag){return new Node(tag);}
 createElementNS(ns,tag){return new Node(tag,ns);}
 createTextNode(value){const node=new Node('#text');node.textContent=value;return node;}
 querySelectorAll(){return [];}
}
const detail=(id,revision,refresh=false)=>({wid:id,revision:{workspace_id:id,revision,payload:{}},refresh});
const notify=(doc,id,revision,refresh=false,event='tw-simulator-revision')=>{scenarioRevisions.accept(id,revision);doc.dispatchEvent(new CustomEvent(event,{detail:detail(id,revision,refresh)}));};
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const turn=()=>new Promise(resolve=>setImmediate(resolve));

test('central dependency routing filters unrelated, malformed, old and duplicate revisions but preserves explicit refresh',()=>{
 let active={enabled:true,id:'a'},latest=2;const router=createModelDependencies(()=>active,()=>latest),seen=[];
 const unsubscribe=router.subscribe(e=>seen.push(e));
 assert.equal(router.revision(detail('b',2)),false);
 assert.equal(router.revision({wid:'a',revision:{workspace_id:'b',revision:2}}),false);
 assert.equal(router.revision(detail('a',1)),false);
 assert.equal(router.revision(detail('a',2)),true);
 assert.equal(router.revision(detail('a',2)),false);
 assert.equal(router.revision(detail('a',2,true)),true);
 latest=3;assert.equal(router.revision(detail('a',3)),true);
 assert.equal(router.revision(detail('a',2,true)),false);
 active.enabled=false;router.context('mode');assert.equal(router.revision(detail('a',3)),false);
 active={enabled:true,id:'b'};latest=0;router.context('context');assert.equal(router.revision(detail('b',0)),true);
 assert.deepEqual(seen.map(e=>[e.kind,e.id,e.revision,e.refresh]),[['revision','a',2,false],['revision','a',2,true],['revision','a',3,false],['mode',undefined,undefined,undefined],['context',undefined,undefined,undefined],['revision','b',0,false]]);
 unsubscribe();router.context('mode');assert.equal(seen.length,6);
});

test('a failing invalidation callback cannot suppress the other model invalidations',()=>{
 const router=createModelDependencies(()=>({enabled:true,id:'a'}));let invalidated=0;
 router.subscribe(()=>{throw Error('test failure');});router.subscribe(()=>invalidated++);
 assert.throws(()=>router.context('mode'),AggregateError);assert.equal(invalidated,1);
});

test('model reads require the observed revision and never silently advance editor state',async()=>{
 const doc=new MockDocument(),id='context-fence-test';doc.getElementById('sim-toggle').checked=true;doc.getElementById('sim-workspace').value=id;
 const workspace=revision=>({id,current:{workspace_id:id,revision,payload:{}}});
 await assert.rejects(fetchModelWorkspace(async()=>workspace(0),doc),/zuerst laden/);
 scenarioRevisions.accept(id,1);
 assert.equal(modelContextCurrent({id,revision:1},doc),true);
 await assert.rejects(fetchModelWorkspace(async()=>workspace(2),doc),/neu laden/);
 assert.equal(scenarioRevisions.revision(id),1);
 assert.deepEqual(await fetchModelWorkspace(async()=>workspace(1),doc),workspace(1));
 const d=deferred(),read=fetchModelWorkspace(()=>d.promise,doc);scenarioRevisions.accept(id,2);d.resolve(workspace(1));await assert.rejects(read,/neu laden/);
 doc.getElementById('sim-toggle').checked=false;assert.equal(modelContextCurrent({id,revision:2},doc),false);
});

test('model context helpers tolerate missing simulator controls',async()=>{
 const doc={getElementById:()=>null};
 assert.equal(modelContextCurrent({id:'missing',revision:1},doc),false);
 await assert.rejects(fetchModelWorkspace(async()=>({}),doc),/Simulator einschalten/);
});

test('latest-only queue serializes requests, discards pending and in-flight stale adoption, and recovers after failure',async()=>{
 const queue=createLatestTaskQueue(),gate=deferred(),started=[],adopted=[];
 const a=queue.submit(async current=>{started.push(1);await gate.promise;if(current())adopted.push(1);});await turn();
 const b=queue.submit(async current=>{started.push(2);if(current())adopted.push(2);});
 const c=queue.submit(async current=>{started.push(3);if(current())adopted.push(3);});
 assert.equal(await b,false);assert.deepEqual(started,[1]);gate.resolve();assert.equal(await a,false);assert.equal(await c,true);
 assert.deepEqual(started,[1,3]);assert.deepEqual(adopted,[3]);
 const stop=deferred(),d=queue.submit(async current=>{await stop.promise;if(current())adopted.push(4);});await turn();queue.cancel();stop.resolve();assert.equal(await d,false);
 await assert.rejects(queue.submit(()=>{throw Error('failure');}),/failure/);
 assert.equal(await queue.submit(current=>{if(current())adopted.push(5);}),true);assert.deepEqual(adopted,[3,5]);
});

test('actual absorption controller follows only saved revisions, coalesces rapid changes and disarms on mode/context switch',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const id='pk-follow-test',other='pk-other-test';$('sim-toggle').checked=true;$('sim-workspace').value=id;$('pk-variant').value=0;$('pk-drug').value='t4';scenarioRevisions.accept(id,0);
 let rev=0,planning=null,hold=deferred(),calls=[],writes=0;
 const point=(hour,amount)=>({hour,t4:{pill:amount,gut:0,absorbed:0,loss:0,input:amount},t3:{pill:0,gut:0,absorbed:0,loss:0,input:0}});
 const answer=(revision,variant=0,contextId=id)=>({synthetic:true,clinical_ready:false,forecast:null,context:{workspace_id:contextId,revision,variant},points:[point(0,revision+1),point(24,revision+1)]});
 const api=async(url,body)=>{
  if(url===`simulator/workspaces/${id}`)return {id,current:{workspace_id:id,revision:rev,payload:{planning}}};
  if(url===`simulator/workspaces/${other}`)return {id:other,current:{workspace_id:other,revision:0,payload:{}}};
  if(url==='research/oral-absorption'){calls.push('impulse');return {synthetic:true,clinical_ready:false,forecast:null,points:[point(0,1),point(24,1)]};}
  if(url.startsWith(`research/oral-absorption/${id}/`)){
   const n=Number(url.split('/').at(-1));calls.push(n);assert.equal(body.synthetic,true);
   if(hold){const d=hold;hold=null;return d.promise;}
   return answer(n,body.variant);
  }
  writes++;throw Error('Unerwarteter Zugriff '+url);
 };
 try{
  absorptionUI(api);$('pk-auto').checked=true;const firstHold=hold,first=$('pk-auto').onchange();await turn();assert.deepEqual(calls,[0]);
  rev=1;notify(doc,id,1);rev=2;notify(doc,id,2,false,'tw-planning-revision');notify(doc,other,0);notify(doc,id,1);
  assert.equal($('pk-values').textContent,'');assert.deepEqual(calls,[0]);firstHold.resolve(answer(0));await first;await turn();
  assert.deepEqual(calls,[0,2]);assert.match($('pk-status').textContent,/Testrevision 2/);assert.match($('pk-values').textContent,/Summe 3\.000/);
  notify(doc,id,2);await turn();assert.deepEqual(calls,[0,2]);
  notify(doc,id,2,true);await turn();assert.deepEqual(calls,[0,2,2]);
  planning={selected:null};rev=3;notify(doc,id,3);await turn();assert.match($('pk-status').textContent,/Keine gespeicherte Planungsvariante/);assert.equal($('pk-values').textContent,'');assert.deepEqual(calls,[0,2,2]);
  planning={selected:1};rev=4;notify(doc,id,4);await turn();assert.match($('pk-status').textContent,/Testrevision 4 · Variante 2/);assert.equal($('pk-variant').disabled,true);
  hold=deferred();const offHold=hold;rev=5;notify(doc,id,5);await turn();$('sim-toggle').checked=false;doc.dispatchEvent(new CustomEvent('tw-scenario-mode'));
  offHold.resolve(answer(5,1));await turn();assert.equal($('pk-auto').checked,false);assert.equal($('pk-values').textContent,'');assert.equal($('pk-status').textContent,'');
  $('sim-toggle').checked=true;doc.dispatchEvent(new CustomEvent('tw-scenario-mode'));await turn();const before=calls.length;
  await $('pk-calc').onclick();assert.equal(calls.at(-1),'impulse');assert.match($('pk-status').textContent,/Einheitsimpuls/);
  rev=6;notify(doc,id,6);await turn();assert.equal(calls.length,before+1);assert.match($('pk-status').textContent,/Einheitsimpuls/);
  $('sim-workspace').value=other;doc.dispatchEvent(new CustomEvent('tw-scenario-context'));assert.equal($('pk-values').textContent,'');assert.equal($('pk-auto').checked,false);assert.equal(writes,0);
 }finally{globalThis.document=oldDoc;}
});

const product=(id,ingredient_id)=>({id,ingredient_id,ingredient:ingredient_id.toUpperCase(),name:id,strength:'50',unit:'ug',split_denominator:2});
const request={synthetic:true,ingredient_id:'t4',target:'175',period:'week',choices:[{product_id:'p4',denominator:2}],enforce_stock:false,hypothetical:false,allow_zero_days:false};
const planEvent={index:0,kind:'medication',at:'2026-12-14T08:00:00+01:00',utc:'2026-12-14T07:00:00+00:00',product_id:'p4',half_units:1,locked:true};
test('actual planning controller previews without writes, refreshes duration only with current consent, and drops late results',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const id='planning-preview-test';$('sim-toggle').checked=true;$('sim-workspace').value=id;$('pl-zone').value='Europe/Berlin';$('pl-period').value='week';$('pl-second-period').value='week';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('level').value='2';$('pl-duration').value='168';
 const w=revision=>({id,baseline_id:'base-a',current:{workspace_id:id,revision,payload:{planning:{scope_id:'scope-a',selected:0,search:{events:[],timezone:'Europe/Berlin',monday:'2026-12-14',schedules:[],automatic_hours:[8],optimizers:[request]},result:{variants:[{events:[planEvent],conflicts:[]}]}}}}});
 let workspace=w(2),hold=null,calls=[],writes=0;
 const result=(revision,duration)=>({stored:false,result:{clinical_ready:false,forecast:null,planning_context:{workspace_id:id,revision,variant:0,start_utc:planEvent.utc,plan:{timezone:'Europe/Berlin',duration}},points:[{hour:0,tsh_model_output_mIU_L:1,free_t4_model_pmol_L:2,free_t3_model_pmol_L:3},{hour:duration,tsh_model_output_mIU_L:1,free_t4_model_pmol_L:2,free_t3_model_pmol_L:3}],diagnostics:{max_balance_error_umol:0},limitations:[]}});
 const api=async(url,body)=>{
  if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'}];
  if(url==='medications/catalog')return [product('p4','t4')];
  if(url===`simulator/workspaces/${id}`)return structuredClone(workspace);
  if(url.endsWith('/evaluate'))return {conflicts:[]};
  if(url.endsWith('/model-preview')){const revision=Number(url.split('/').at(-2));calls.push([revision,body.duration]);assert.equal(body.confirm_chemical_assumptions,true);if(hold){const d=hold;hold=null;return d.promise;}return result(revision,body.duration);}
  writes++;throw Error('Unerwarteter Schreibzugriff '+url);
 };
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 try{
  const load=planningUI(api,createDraftBackup(storage));await load();assert.equal($('pl-work-revision').textContent,'Lokaler Revisionsstand 2');
  await $('pl-preview').onclick();assert.equal(calls.length,0);assert.match($('pl-result').textContent,/Chemische Annahmen bestätigen/);
  $('pl-confirm').checked=true;$('pl-confirm').onchange();$('pl-preview-auto').checked=true;await $('pl-preview-auto').onchange();
  assert.deepEqual(calls,[[2,168]]);assert.match($('pl-model-status').textContent,/Ungespeicherte Forschungsvorschau · Testrevision 2/);assert.equal($('pl-playback').hidden,false);
  $('pl-duration').value='336';$('pl-duration').dispatchEvent(new Event('change'));await turn();assert.deepEqual(calls,[[2,168],[2,336]]);assert.match($('pl-model-status').textContent,/336 h/);
  hold=deferred();const late=hold;const pending=$('pl-preview').onclick();await turn();workspace=w(3);doc.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:id,revision:workspace.current,baseline_id:workspace.baseline_id}}));late.resolve(result(2,336));await pending;
  assert.equal($('pl-confirm').checked,false);assert.equal($('pl-preview-auto').checked,false);assert.equal($('pl-playback').hidden,true);assert.equal($('pl-model-values').textContent,'');
  await $('pl-preview').onclick();assert.equal(calls.length,3);assert.equal(writes,0);
  $('pl-confirm').checked=true;$('pl-confirm').onchange();await $('pl-preview').onclick();assert.deepEqual(calls.at(-1),[3,336]);
  $('pl-target').value='200';$('pl-target').dispatchEvent(new Event('input'));assert.equal($('pl-confirm').checked,false);assert.equal($('pl-playback').hidden,true);
  $('pl-confirm').checked=true;$('pl-preview-auto').checked=true;await $('pl-preview-auto').onchange();assert.equal($('pl-preview-auto').checked,false);assert.equal(calls.length,4);assert.equal(writes,0);
  $('pl-new').onclick();
 }finally{scenarioDrafts.clear('planning');globalThis.document=oldDoc;}
});

test('timeline event projection follows committed revisions independently of the learning model and rejects late responses',async()=>{
 const {timelineUI}=await import('../turtlewatch/static/timeline.js');
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id),id='event-follow-test';
 $('sim-toggle').checked=true;$('sim-workspace').value=id;scenarioRevisions.accept(id,0);let rev=0,hold=deferred(),calls=[];
 const result=revision=>({workspace_id:id,revision,clinical_ready:false,forecast:null,variants:[]});
 const api=async(url,body)=>{assert.equal(body,undefined);if(url.startsWith('simulator/workspaces/'))return {id,current:{workspace_id:id,revision:rev,payload:{}}};if(url.startsWith('timeline/workspaces/')){const n=Number(url.split('/').at(-2));calls.push(n);if(hold){const d=hold;hold=null;return d.promise;}return result(n);}throw Error(url);};
 try{
  timelineUI(api);$('tl-auto-events').checked=true;const gate=hold,first=$('tl-auto-events').onchange();await turn();rev=1;notify(doc,id,1);rev=2;notify(doc,id,2);gate.resolve(result(0));await first;await turn();
  assert.deepEqual(calls,[0,2]);assert.equal(JSON.parse($('tl-event-data').textContent).revision,2);
  $('tl-auto-events').checked=false;$('tl-auto-events').onchange();rev=3;notify(doc,id,3);await turn();assert.deepEqual(calls,[0,2]);assert.match($('tl-event-data').textContent,/neu laden/);
  hold=deferred();const off=hold,pending=$('tl-events').onclick();await turn();$('sim-toggle').checked=false;doc.dispatchEvent(new CustomEvent('tw-scenario-mode'));off.resolve(result(3));await pending;
  assert.equal($('tl-event-data').textContent,'');assert.equal($('tl-auto-events').checked,false);
 }finally{globalThis.document=oldDoc;}
});
