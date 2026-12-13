import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup} from '../turtlewatch/static/draft_backup.js';
import {planningUI} from '../turtlewatch/static/planning.js';
import {mergeProjectedMedicationEvents} from '../turtlewatch/static/scenario_sync.js';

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
const product=(id,ingredient_id)=>({id,ingredient_id,ingredient:ingredient_id.toUpperCase(),name:id,strength:'50',unit:'µg',split_denominator:2,source:{status:'manufacturer_supported'}});

const catalog=[product('p4','t4'),product('p4b','t4'),product('p3','t3')];
const range={start:'2026-12-14',days:7,catalog};
const imported={event_id:'plan_12345678-1234-1234-1234-123456789abc_20261214_080000000000_0',kind:'medication',at:'2026-12-14T08:00:00+01:00',product_id:'p4',half_units:1,locked:true};
const meal={event_id:'evt-meal',kind:'meal',at:'2026-12-14T10:00:00+01:00',locked:true};

test('registry plan import retains explicit context and is idempotent',()=>{
 const first=mergeProjectedMedicationEvents([meal],[imported],range);
 assert.equal(first.added,1);assert.deepEqual(first.events,[meal,imported]);
 assert.notEqual(first.events[1],imported);
 assert.deepEqual(mergeProjectedMedicationEvents(first.events,[imported],range),{events:first.events,added:0});
 assert.deepEqual(mergeProjectedMedicationEvents([{...imported,at:'2026-12-07T08:00:00+01:00',event_id:imported.event_id.replace('20261214','20261207')}],[imported],range).events.length,2);
});

test('registry import rejects edited, superseded or duplicate medication occurrences atomically',()=>{
 const changed={...imported,at:'2026-12-14T09:00:00+01:00'};
 const superseded={...imported,event_id:imported.event_id.replace('12345678-','87654321-')};
 const manual={...imported,event_id:'evt-manual',product_id:'p4b',at:'2026-12-14T12:00:00+01:00'};
 for(const [local,incoming] of [[[changed],[imported]],[[imported],[superseded]],[[imported],[]],[[manual],[imported]],[[meal],[imported,imported]]]){
  const before=structuredClone(local);assert.throws(()=>mergeProjectedMedicationEvents(local,incoming,range));assert.deepEqual(local,before);
 }
 assert.equal(mergeProjectedMedicationEvents([{...manual,product_id:'p3'}],[imported],range).added,1);
 assert.throws(()=>mergeProjectedMedicationEvents(Array.from({length:200},(_,i)=>({...meal,event_id:`evt-${i}`})),[imported],range),/200/);
});

test('actual planning controller imports active test occurrences without server writes or duplicate rows',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 $('pl-zone').value='Europe/Berlin';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('pl-period').value='week';$('level').value='2';
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 let incoming=[imported],writes=0,checks=0,imports=0;
 const api=async(url,body)=>{
  if(body!==undefined){
   if(url.endsWith('/project-medication-plans')){imports++;assert.deepEqual(body,{synthetic:true,start:'2026-12-14',days:7,timezone:'Europe/Berlin'});return {stored:false,synthetic:true,clinical_ready:false,forecast_ready:false,scope_id:'scope-a',start:body.start,days:body.days,timezone:body.timezone,events:structuredClone(incoming)};}
   if(url.endsWith('/evaluate')){checks++;return {conflicts:[]};}
   writes++;throw Error('Unerwartete Mutation');
  }
  if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'}];
  if(url==='medications/catalog')return catalog;
  throw Error(url);
 };
 try{
  await planningUI(api,createDraftBackup(storage))();
  $('pl-monday').value='2026-12-14';$('pl-kind').value='meal';$('pl-at').value=meal.at;$('pl-add').onclick();
  await $('pl-import-medication-plans').onclick();assert.match($('pl-result').textContent,/1 Testplanereignisse/);assert.equal($('pl-events').children.length,2);
  await $('pl-import-medication-plans').onclick();assert.match($('pl-result').textContent,/0 Testplanereignisse/);assert.equal($('pl-events').children.length,2);
  incoming=[{...imported,event_id:imported.event_id.replace('12345678-','87654321-')}];
  await $('pl-import-medication-plans').onclick();assert.match($('pl-result').textContent,/nicht mehr aktiv/);assert.equal($('pl-events').children.length,2);
  await new Promise(resolve=>setTimeout(resolve,200));assert.equal(writes,0);assert.equal(imports,3);assert.ok(checks>0);
 }finally{globalThis.document=oldDoc;}
});
