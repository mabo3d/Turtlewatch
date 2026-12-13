import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup,withDraftWriteLock} from '../turtlewatch/static/draft_backup.js';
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
 getElementById(id){if(!this.nodes.has(id))this.nodes.set(id,new Node(/^(pl-scope|pl-product|pl-opt-ingredient|pl-second-ingredient|pl-extra-[3-8]-ingredient)$/.test(id)?'select':'div'));return this.nodes.get(id);}
 createElement(tag){return new Node(tag);}
 createElementNS(ns,tag){return new Node(tag,ns);}
 createTextNode(value){const node=new Node('#text');node.textContent=value;return node;}
 querySelectorAll(){return [];}
}
const product=(id,ingredient_id)=>({id,ingredient_id,ingredient:ingredient_id.toUpperCase(),name:id,strength:'50',unit:'ug',split_denominator:2});
const request=(target)=>({synthetic:true,ingredient_id:'t4',target,period:'day',choices:[{product_id:'p4',denominator:2,whole_stock:0,loose_stock:0}],enforce_stock:false,hypothetical:false,allow_zero_days:false});
const makeWorkspace=(revision,target)=>({id:'plan-test-a',baseline_id:'base-a',current:{workspace_id:'plan-test-a',revision,payload:{optimizer:request(target),planning:null}}});

for(const count of [8])test(`planning restores ${count} targets, time pattern and explicit event from a local recovery record without server writes`,async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 $('sim-toggle').checked=true;$('sim-workspace').value='plan-restart-'+count;$('pl-zone').value='Europe/Berlin';$('pl-period').value='day';$('pl-second-period').value='week';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('level').value='2';
 const w={...makeWorkspace(4,'125.125'),id:'plan-restart-'+count};w.current.workspace_id=w.id;
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 let tail=Promise.resolve();const locks={request(_name,_opts,fn){const run=tail.then(fn);tail=run.catch(()=>{});return run;}};const client=()=>withDraftWriteLock(createDraftBackup(storage),()=>locks);
 const old=client(),ctx={id:w.id,revision:4};
 const fields=Object.fromEntries(['pl-zone','pl-monday','pl-schedules','pl-search-mode','pl-pattern-mode','pl-times','pl-at','pl-kind','pl-product','pl-parts'].map(k=>[k,'']));
 Object.assign(fields,{'pl-zone':'Europe/Berlin','pl-monday':'2026-12-14','pl-search-mode':'extended','pl-pattern-mode':'daily','pl-kind':'coffee','pl-parts':'2'});
 const extra=Array.from({length:count-2},(_,i)=>({...request(String(i+3)),ingredient_id:'test'+i,choices:[{product_id:'synthetic'+i,denominator:2}]}));
 const second={...request('7.125'),ingredient_id:'t3',period:'week',choices:[{product_id:'p3',denominator:2}]};
 await old.save('planning',ctx,{scope:'scope-a',requests:[request('130.125'),second,...extra],events:[{kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:true}],generated:[],fields,checks:{'pl-auto-opt':false,'pl-unlock':false},hours:[],daily:[[8],[8],[8],[8],[8],[8],[8]],plan_id:null,revision:0});
 let writes=0,pauseRead=false,finishRead,search;const api=async(url,body)=>{if(body!==undefined){if(url.endsWith('/evaluate'))return {conflicts:[]};if(url.endsWith('/multi-variants')){search=structuredClone(body);return {variants:[]};}writes++;throw Error('Unexpected mutation');}if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'}];if(url==='medications/catalog')return [product('p4','t4'),product('p3','t3'),...extra.map(r=>product(r.choices[0].product_id,r.ingredient_id))];if(url.endsWith('/plan-restart-'+count)){if(pauseRead)await new Promise(resolve=>{finishRead=resolve;});return structuredClone(w);}throw Error(url);};
 try{
  const load=planningUI(api,client());await load();assert.equal($('pl-target').value,'125.125');assert.match($('pl-backup-status').textContent,/Basisrevision 4/);assert.equal(old.read('planning',ctx.id).data.requests[0].target,'130.125');
  await $('pl-backup-load').onclick();assert.equal($('pl-target').value,'130.125');assert.equal($('pl-second-target').value,'7.125');for(const [i,r] of extra.entries()){assert.equal($(`pl-extra-${i+3}-ingredient`).value,r.ingredient_id);assert.equal($(`pl-extra-${i+3}-target`).value,r.target);}assert.equal($('pl-pattern-mode').value,'daily');assert.equal($('pl-monday').value,'2026-12-14');assert.equal($('pl-events').children.length,1);assert.match($('pl-events').children[0].textContent,/coffee/);assert.match($('pl-backup-status').textContent,/wiederhergestellt/);assert.equal(old.read('planning',ctx.id).data.daily[0][0],8);assert.equal(writes,0);await $('pl-joint').onclick();assert.equal(search.optimizers.length,count);assert.deepEqual(search.optimizers.map(r=>r.target),['130.125','7.125',...extra.map(r=>r.target)]);
  await $('pl-new').onclick();for(let i=3;i<=8;i++)assert.equal($(`pl-extra-${i}-ingredient`).value,'');assert.equal(old.read('planning',ctx.id),null);assert.equal(writes,0);
  w.current.payload.planning={scope_id:'scope-a',search:{...search,events:[],schedules:[],automatic_day_hours:[[8],[8],[8],[8],[8],[8],[8]]},result:{variants:[]},selected:null};await $('pl-work-load').onclick();for(const [i,r] of extra.entries())assert.equal($(`pl-extra-${i+3}-target`).value,r.target);await $('pl-new').onclick();
  pauseRead=true;const pending=$('pl-work-load').onclick();await old.save('planning',ctx,{newer:true});finishRead();await pending;assert.deepEqual(old.read('planning',ctx.id).data,{newer:true});assert.match($('pl-backup-status').textContent,/zwischenzeitlich geändert/);assert.equal(writes,0);
 }finally{scenarioDrafts.clear('planning');globalThis.document=oldDoc;}
});
