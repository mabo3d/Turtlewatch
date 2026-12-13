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

test('planning rebase controller preserves both requests, locked event and weekly hours across unrelated revisions; changed planning is refused',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const id='plan-rebase-a';$('sim-toggle').checked=true;$('sim-workspace').value=id;$('pl-zone').value='Europe/Berlin';$('pl-period').value='day';$('pl-second-period').value='week';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('level').value='2';
 const rev=(revision,target,labs=[])=>({workspace_id:id,revision,payload:{optimizer:request(target),planning:null,medication_locked:false,labs}});
 const original=rev(4,'125.125');let current=rev(5,'125.125',[{event_id:'lab-a',value:{value:'2',unit:'TEST'},locked:false}]),history=[current,original];
 const workspace=()=>({id,baseline_id:'base-a',current});
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},prior=createDraftBackup(storage),ctx={id,revision:4};
 const fields=Object.fromEntries(['pl-zone','pl-monday','pl-schedules','pl-search-mode','pl-pattern-mode','pl-times','pl-at','pl-kind','pl-product','pl-parts'].map(k=>[k,'']));
 Object.assign(fields,{'pl-zone':'Europe/Berlin','pl-monday':'2026-12-14','pl-search-mode':'extended','pl-pattern-mode':'daily','pl-kind':'coffee','pl-parts':'2'});
 const second={...request('7.125'),ingredient_id:'t3',period:'week',choices:[{product_id:'p3',denominator:2}]};
 const local={scope:'scope-a',requests:[request('130.125'),second],events:[{kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:true}],generated:[],fields,checks:{'pl-auto-opt':false,'pl-unlock':false},hours:[],daily:[[8],[8],[8],[8],[8],[8],[8]],plan_id:null,revision:0};prior.save('planning',ctx,local);
 let writes=0,evaluations=0,done;const evaluated=new Promise(resolve=>done=resolve);const api=async(url,body)=>{if(body!==undefined){if(url.endsWith('/evaluate')){evaluations++;done();return {conflicts:[]};}writes++;throw Error('Unexpected mutation');}if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'}];if(url==='medications/catalog')return [product('p4','t4'),product('p3','t3')];if(url.endsWith('/revisions'))return structuredClone(history);if(url.endsWith('/'+id))return structuredClone(workspace());throw Error(url);};
 try{
  const load=planningUI(api,createDraftBackup(storage));await load();assert.equal($('pl-target').value,'125.125');assert.match($('pl-backup-status').textContent,/Basisrevision 4/);
  await $('pl-backup-rebase').onclick();assert.equal($('pl-target').value,'130.125');assert.equal($('pl-second-target').value,'7.125');assert.equal($('pl-pattern-mode').value,'daily');assert.equal($('pl-events').children.length,1);assert.match($('pl-events').children[0].textContent,/coffee/);assert.match($('pl-backup-status').textContent,/Revision 5 abgeglichen/);assert.equal(scenarioRevisions.revision(id),5);assert.equal(scenarioDrafts.read('planning',id).context.revision,5);const rebased=prior.read('planning',id);assert.deepEqual(rebased.context,{id,revision:5});assert.deepEqual(rebased.data.events,local.events);assert.deepEqual(rebased.data.daily,local.daily);assert.equal(writes,0);await evaluated;await Promise.resolve();assert.equal(evaluations,1);
  current=rev(6,'135.125');history=[current,...history];await $('pl-backup-rebase').onclick();assert.match($('pl-result').textContent,/Planungskonflikt/);assert.deepEqual(prior.read('planning',id),rebased);assert.equal($('pl-target').value,'130.125');assert.equal($('pl-second-target').value,'7.125');assert.equal(scenarioContextGuard.transitioning(),false);assert.equal(writes,0);assert.equal(scenarioRevisions.revision(id),6);assert.equal(evaluations,1);
 }finally{scenarioDrafts.clear('planning');globalThis.document=oldDoc;}
});
