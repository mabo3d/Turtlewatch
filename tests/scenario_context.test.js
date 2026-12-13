import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup,withDraftWriteLock} from '../turtlewatch/static/draft_backup.js';
import {simulatorUI} from '../turtlewatch/static/simulator.js';
import {scenarioContextGuard,scenarioDrafts} from '../turtlewatch/static/scenario_sync.js';
class Element {
 constructor(tag='div'){this.tag=tag;this.children=[];this.value='';this.checked=false;this.disabled=false;this.inert=false;this.hidden=false;this.dataset={};this.textContent='';}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){}
}
class MockDocument extends EventTarget {
 constructor(){super();this.nodes=new Map();}
 getElementById(id){if(!this.nodes.has(id))this.nodes.set(id,new Element());return this.nodes.get(id);}
 createElement(tag){return new Element(tag);}
}
const mk=(id,revision=0,optimizer=null)=>({id,label:id,baseline_id:'base',snapshot:{captured_at:'test',plans:[],labs:[],stock_half_units:{}},current:{workspace_id:id,revision,payload:{labs:[],optimizer,medication_locked:false,result:null}}});
test('actual simulator handlers: reject dirty context switch, preserve mode buffer, serialize successful switch and revision events',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const req={ingredient_id:'t4',target:'123.456',period:'day',choices:[],synthetic:true};const a=mk('test-a',0,req),b=mk('test-b');let pending,dirty=false,reads=0,contextEvents=0,modeEvents=0;
 const unregister=scenarioContextGuard.register('Planung',()=>({dirty,busy:false}));
 doc.addEventListener('tw-scenario-context',()=>contextEvents++);doc.addEventListener('tw-scenario-mode',()=>modeEvents++);
 const api=async url=>{
  if(url==='health/records')return [{id:'base',label:'Test'}];
  if(url==='simulator/workspaces')return [a,b];
  if(url==='medications/catalog')return [];
  if(url==='simulator/network')return {reason:'Test',edges:[]};
  if(url.endsWith('/revisions'))return [];
  if(url.endsWith('/test-a')){reads++;return a;}
  if(url.endsWith('/test-b')){reads++;return await new Promise(resolve=>pending=()=>resolve(b));}
  if(url.endsWith('/test-a/save'))throw Error('unerwarteter Schreibzugriff');
  throw Error(url);
 };
 try{
  const load=simulatorUI(api,()=>{});await load();$('sim-toggle').checked=true;await $('sim-toggle').onchange();
  $('sim-workspace').value='test-a';await $('sim-workspace').onchange();assert.equal(contextEvents,1);assert.equal(reads,1);
  scenarioDrafts.publish('planning',{id:'test-a',revision:0},{requests:[req],events:7});assert.match($('sim-live-planning').textContent,/123\.456 µg\/Tag/);assert.equal($('sim-live-planning').hidden,false);
  dirty=true;$('sim-workspace').value='test-b';await $('sim-workspace').onchange();assert.equal($('sim-workspace').value,'test-a');assert.equal(reads,1);assert.equal(contextEvents,1);assert.match($('sim-message').textContent,/ungespeicherter Entwurf/);
  $('sim-toggle').checked=false;await $('sim-toggle').onchange();assert.equal($('sim-edit').hidden,true);assert.equal($('sim-live-planning').hidden,true);$('sim-toggle').checked=true;await $('sim-toggle').onchange();assert.equal($('sim-workspace').value,'test-a');assert.equal(modeEvents,3);assert.equal(contextEvents,1);assert.equal($('sim-live-planning').hidden,false);
  $('sim-med-lock').checked=true;$('sim-med-lock').onchange();const projected=scenarioDrafts.read('simulator','test-a');assert.equal(projected.projection.requests[0].period,'day');assert.equal(projected.projection.requests[0].target,'123.456');assert.equal(projected.projection.medication_locked,true);
  await $('sim-reload').onclick();assert.equal(scenarioDrafts.read('simulator','test-a'),null);
  dirty=false;scenarioDrafts.clear('planning');$('sim-workspace').value='test-b';const switching=$('sim-workspace').onchange();assert.equal($('sim-workspace').value,'test-a');assert.equal($('planning').inert,true);assert.equal($('sim-toggle').disabled,true);
  pending();await switching;assert.equal($('sim-workspace').value,'test-b');assert.equal(contextEvents,2);assert.equal($('planning').inert,false);assert.equal(scenarioContextGuard.transitioning(),false);
 }finally{scenarioDrafts.clear('planning');scenarioDrafts.clear('simulator');unregister();globalThis.document=oldDoc;}
});


test('simulator recovery restores locks and display period, mode OFF does not create a server revision',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const $=id=>globalThis.document.getElementById(id);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};let tail=Promise.resolve();const locks={request(_name,_opts,fn){const run=tail.then(fn);tail=run.catch(()=>{});return run;}};const client=()=>withDraftWriteLock(createDraftBackup(storage),()=>locks);const prior=client(),ctx={id:'sim-restart-a',revision:2};
 await prior.save('simulator',ctx,{labs:[],opt:null,lock:true,period:'day'});
 const w=mk(ctx.id,2);let writes=0,pauseRead=false,finishRead;
 const api=async(url,body)=>{if(body!==undefined){writes++;throw Error('Unexpected mutation');}if(url==='health/records')return [{id:'base',label:'Test'}];if(url==='simulator/workspaces')return [w];if(url==='medications/catalog')return [];if(url==='simulator/network')return {reason:'Test',edges:[]};if(url.endsWith('/revisions'))return [];if(url.endsWith('/'+ctx.id)){if(pauseRead)await new Promise(resolve=>{finishRead=resolve;});return structuredClone(w);}throw Error(url);};
 try{
  const load=simulatorUI(api,()=>{},client());await load();$('sim-toggle').checked=true;await $('sim-toggle').onchange();$('sim-workspace').value=ctx.id;await $('sim-workspace').onchange();
  assert.equal($('sim-med-lock').checked,false);assert.match($('sim-backup-status').textContent,/Basisrevision 2/);$('sim-backup-load').onclick();assert.equal($('sim-med-lock').checked,true);assert.equal($('sim-period').value,'day');assert.match($('sim-backup-status').textContent,/wiederhergestellt/);
  $('sim-toggle').checked=false;await $('sim-toggle').onchange();assert.equal(writes,0);assert.equal($('sim-edit').hidden,true);assert.equal(prior.read('simulator',ctx.id).data.lock,true);
  $('sim-toggle').checked=true;await $('sim-toggle').onchange();assert.equal($('sim-med-lock').checked,true);await $('sim-reload').onclick();assert.equal($('sim-med-lock').checked,false);assert.equal(prior.read('simulator',ctx.id),null);assert.equal(writes,0);
  pauseRead=true;const pending=$('sim-reload').onclick();await prior.save('simulator',ctx,{labs:[],opt:null,lock:true,period:'week'});finishRead();await pending;assert.equal(prior.read('simulator',ctx.id).data.lock,true);assert.match($('sim-backup-status').textContent,/zwischenzeitlich geändert/);assert.match($('sim-message').textContent,/Sicherung prüfen/);assert.equal(writes,0);
 }finally{scenarioDrafts.clear('simulator');globalThis.document=oldDoc;}
});
