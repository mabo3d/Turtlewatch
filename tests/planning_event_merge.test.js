import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup} from '../turtlewatch/static/draft_backup.js';
import {planningUI} from '../turtlewatch/static/planning.js';
import {scenarioContextGuard,scenarioDrafts,scenarioRevisions} from '../turtlewatch/static/scenario_sync.js';

// Deterministic DOM test double for the controller; not a browser/visual test.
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
  const rules=selector.split(',');const result=[];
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
const product=(id,ingredient_id)=>({id,ingredient_id,ingredient:ingredient_id.toUpperCase(),name:id,strength:'50',unit:'ug',split_denominator:2});
const request=(target)=>({synthetic:true,ingredient_id:'t4',target,period:'day',choices:[{product_id:'p4',denominator:2,whole_stock:0,loose_stock:0}],enforce_stock:false,hypothetical:false,allow_zero_days:false});

test('planning controller resolves identified event and time-pattern conflicts, refuses stale decisions and preserves independent changes',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const id='plan-events-rebase';$('sim-toggle').checked=true;$('sim-workspace').value=id;$('pl-zone').value='Europe/Berlin';$('level').value='2';
 const ev=(event_id,h,locked=false)=>({event_id,kind:'coffee',at:`2026-12-14T${h}:00+01:00`,locked,product_id:null,half_units:null});
 const a=ev('a','08:00'),b=ev('b','09:00'),locked=ev('c','11:00',true);
 const second={...request('7.125'),ingredient_id:'t3',period:'week',choices:[{product_id:'p3',denominator:2}]};
 const rev=(revision,events,reqs,hours)=>({workspace_id:id,revision,payload:{optimizer:null,medication_locked:false,labs:[],planning:{scope_id:'scope-a',selected:null,result:{variants:[]},search:{synthetic:true,plan_id:null,revision:0,events,optimizers:reqs,timezone:'Europe/Berlin',monday:'2026-12-14',search_mode:'standard',schedules:[],automatic_hours:hours,automatic_day_hours:[]}}}});
 const original=rev(4,[a,b,locked],[request('100'),second],[8]);let current=rev(5,[ev('a','08:30'),b,locked],[request('100'),{...second,target:'7.25'}],[9]),history=[current,original];
 const workspace=()=>({id,baseline_id:'base-a',current});
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},prior=createDraftBackup(storage),ctx={id,revision:4};
 const fields=Object.fromEntries(['pl-zone','pl-monday','pl-schedules','pl-search-mode','pl-pattern-mode','pl-times','pl-at','pl-kind','pl-product','pl-parts'].map(k=>[k,'']));
 Object.assign(fields,{'pl-zone':'Europe/Berlin','pl-monday':'2026-12-14','pl-search-mode':'standard','pl-pattern-mode':'automatic','pl-kind':'coffee','pl-parts':'2'});
 const local={scope:'scope-a',requests:[request('110.125'),second],events:[ev('a','07:30'),ev('b','10:00'),locked],generated:[],fields,checks:{'pl-auto-opt':false,'pl-unlock':false},hours:[10],daily:Array.from({length:7},()=>[]),plan_id:null,revision:0};prior.save('planning',ctx,local);
 let writes=0,checked=null;const api=async(url,body)=>{if(body!==undefined){if(url.endsWith('/evaluate')){checked=body;return {conflicts:[]};}writes++;throw Error('Unexpected mutation');}if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'}];if(url==='medications/catalog')return [product('p4','t4'),product('p3','t3')];if(url.endsWith('/revisions'))return structuredClone(history);if(url.endsWith('/'+id))return structuredClone(workspace());throw Error(url);};
 const choices=()=> $('pl-rebase-conflicts').children.filter(n=>n.tag==='fieldset').map(n=>n.children.find(x=>x.tag==='select'));
 try{
  const load=planningUI(api,createDraftBackup(storage));await load();assert.equal($('pl-target').value,'100');assert.match($('pl-backup-status').textContent,/Basisrevision 4/);
  await $('pl-backup-rebase').onclick();assert.match($('pl-result').textContent,/Planungskonflikt/);assert.equal(choices().length,2);assert.deepEqual(prior.read('planning',id).data,local);
  await $('pl-rebase-conflicts').children.at(-1).onclick();assert.match($('pl-result').textContent,/ausdrücklich/);
  choices().forEach(x=>x.value='local');current=rev(6,[ev('a','08:45'),b,locked],[request('100'),{...second,target:'7.5'}],[9]);history=[current,...history];
  await $('pl-rebase-conflicts').children.at(-1).onclick();assert.match($('pl-result').textContent,/Vergleichsstände geändert/);assert.deepEqual(prior.read('planning',id).data,local);
  await $('pl-backup-rebase').onclick();assert.equal(choices().length,2);choices()[0].value='current';choices()[1].value='local';await $('pl-rebase-conflicts').children.at(-1).onclick();
  const rebased=prior.read('planning',id);assert.deepEqual(rebased.context,{id,revision:6});assert.deepEqual(rebased.data.events,[ev('a','08:45'),ev('b','10:00'),locked]);assert.equal(rebased.data.requests[0].target,'110.125');assert.equal(rebased.data.requests[1].target,'7.5');assert.deepEqual(rebased.data.hours,[10]);assert.equal($('pl-target').value,'110.125');assert.equal($('pl-second-target').value,'7.5');assert.match($('pl-backup-status').textContent,/Revision 6 abgeglichen/);assert.equal(writes,0);assert.equal(scenarioRevisions.revision(id),6);
  await new Promise(resolve=>setTimeout(resolve,200));assert.deepEqual(checked.events,rebased.data.events);assert.equal(scenarioContextGuard.transitioning(),false);assert.equal(writes,0);
 }finally{scenarioDrafts.clear('planning');globalThis.document=oldDoc;}
});
