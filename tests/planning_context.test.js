import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planningUI} from '../turtlewatch/static/planning.js';
import {scenarioContextGuard,scenarioDrafts} from '../turtlewatch/static/scenario_sync.js';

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
const makeWorkspace=(revision,target)=>({id:'plan-test-a',baseline_id:'base-a',current:{workspace_id:'plan-test-a',revision,payload:{optimizer:request(target),planning:null}}});

test('actual planning controller preserves a multi-ingredient draft through mode changes and rejects a different scope or revision',async()=>{
 const previous=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 $('sim-toggle').checked=true;$('sim-workspace').value='plan-test-a';$('pl-zone').value='Europe/Berlin';$('pl-period').value='day';$('pl-second-period').value='week';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('level').value='2';
 let w=makeWorkspace(0,'125.125'),writes=0;
 const api=async(url,body)=>{
  if(body!==undefined){writes++;throw Error('Unerwarteter Schreibzugriff');}
  if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'},{id:'scope-b',label:'B',baseline_id:'base-b'}];
  if(url==='medications/catalog')return [product('p4','t4'),product('p3','t3')];
  if(url==='simulator/workspaces/plan-test-a')return structuredClone(w);
  throw Error(url);
 };
 try{
  const load=planningUI(api);await load();assert.equal($('pl-scope').value,'scope-a');assert.equal($('pl-target').value,'125.125');
  $('pl-target').value='130.125';$('pl-target').dispatchEvent(new Event('input'));
  $('pl-second-ingredient').value='t3';$('pl-second-ingredient').onchange();$('pl-second-ingredient').dispatchEvent(new Event('change'));
  $('pl-second-target').value='7.125';$('pl-second-target').dispatchEvent(new Event('input'));
  let entry=scenarioDrafts.read('planning','plan-test-a');assert.equal(entry.context.revision,0);assert.deepEqual(entry.projection.requests.map(r=>[r.ingredient_id,r.target,r.period]),[['t4','130.125','day'],['t3','7.125','week']]);
  assert.match(scenarioContextGuard.reason('switch'),/ungespeicherter Entwurf/);
  $('pl-scope').value='scope-b';$('pl-scope').onchange();assert.equal($('pl-scope').value,'scope-a');assert.equal($('pl-second-target').value,'7.125');
  scenarioDrafts.publish('simulator',{id:'plan-test-a',revision:0},{requests:[request('142.125')],labs:1});assert.match($('pl-live-simulator').textContent,/142\.125 µg\/Tag/);
  $('sim-toggle').checked=false;doc.dispatchEvent(new CustomEvent('tw-scenario-mode'));assert.equal($('pl-live-simulator').hidden,true);assert.equal($('pl-model-controls').hidden,true);assert.equal($('pl-target').value,'130.125');
  $('sim-toggle').checked=true;doc.dispatchEvent(new CustomEvent('tw-scenario-mode'));await load();assert.equal($('pl-target').value,'130.125');assert.equal($('pl-second-target').value,'7.125');assert.equal($('pl-live-simulator').hidden,false);
  w=makeWorkspace(1,'150.125');doc.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:w.id,revision:w.current,baseline_id:w.baseline_id}}));
  assert.equal($('pl-target').value,'130.125');assert.equal($('pl-second-target').value,'7.125');assert.match($('pl-work-revision').textContent,/Neuerer gespeicherter Stand 1/);
  entry=scenarioDrafts.read('planning','plan-test-a');assert.equal(entry.context.revision,0);
  await $('pl-work-load').onclick();assert.equal($('pl-target').value,'150.125');assert.equal($('pl-second-target').value,'');assert.equal($('pl-second-ingredient').value,'');assert.equal(scenarioDrafts.read('planning','plan-test-a'),null);assert.equal(scenarioContextGuard.reason('switch'),null);
  assert.equal(writes,0,'Vorschau, Ablehnung und explizites Laden dürfen keine Schreibzugriffe auslösen');
 }finally{scenarioDrafts.clear('planning');scenarioDrafts.clear('simulator');globalThis.document=previous;}
});
