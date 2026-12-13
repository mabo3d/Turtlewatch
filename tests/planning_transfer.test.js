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
const product=(id,ingredient_id)=>({id,ingredient_id,ingredient:ingredient_id.toUpperCase(),name:id,strength:'50',unit:'µg',split_denominator:2,source:{status:'manufacturer_supported'}});
const request=(target)=>({synthetic:true,ingredient_id:'t4',target,period:'day',choices:[{product_id:'p4',denominator:2,whole_stock:0,loose_stock:0}],enforce_stock:false,hypothetical:false,allow_zero_days:false});
const makeWorkspace=(revision,target)=>({id:'plan-test-a',baseline_id:'base-a',current:{workspace_id:'plan-test-a',revision,payload:{optimizer:request(target),planning:null}}});


test('planning transfer into second ingredient preserves first ingredient, time pattern, locked explicit event and source draft',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 $('sim-toggle').checked=true;$('sim-workspace').value='plan-transfer-a';$('pl-zone').value='Europe/Berlin';$('pl-period').value='day';$('pl-second-period').value='week';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('level').value='2';
 const w={...makeWorkspace(4,'125.125'),id:'plan-transfer-a'};w.current.workspace_id=w.id;
 const second={...request('7.125'),ingredient_id:'t3',period:'week',choices:[{product_id:'p3',denominator:2,whole_stock:1,loose_stock:0}]};
 const coffee={kind:'coffee',at:'2026-12-14T08:00:00+01:00',locked:true};
 w.current.payload.planning={scope_id:'scope-a',search:{events:[coffee],timezone:'Europe/Berlin',search_mode:'standard',monday:'2026-12-14',schedules:[[6,6,6,6,6,6,6]],optimizers:[request('125.125'),second]},result:{variants:[]},selected:null};
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},backup=createDraftBackup(storage),ctx={id:w.id,revision:4};
 let writes=0,checks=0;const api=async(url,body)=>{if(body!==undefined){if(url.endsWith('/evaluate')){checks++;return {conflicts:[]};}writes++;throw Error('Unexpected mutation');}if(url==='health/simulations')return [{id:'scope-a',label:'A',baseline_id:'base-a'}];if(url==='medications/catalog')return [product('p4','t4'),product('p3','t3')];if(url.endsWith('/plan-transfer-a'))return structuredClone(w);throw Error(url);};
 try{
  const load=planningUI(api,backup);await load();assert.equal($('pl-target').value,'125.125');assert.equal($('pl-second-target').value,'7.125');assert.equal($('pl-monday').value,'2026-12-14');
  const source={...second,target:'12.125',enforce_stock:true,max_parts_per_day:5,weights:[1,2,3,4,5,6]};
  const publish=()=>scenarioDrafts.publish('simulator',ctx,{requests:[source],labs:1,medication_changed:true});
  backup.save('planning',ctx,{old:'prior draft'});publish();assert.equal($('pl-import-simulator').disabled,true);$('pl-import-simulator').onclick();assert.equal($('pl-second-target').value,'7.125');assert.match($('pl-result').textContent,/Entwurf/);
  $('pl-backup-discard').onclick();assert.equal($('pl-import-simulator').disabled,false);assert.match($('pl-import-details').textContent,/7\.125 µg\/Woche → 12\.125 µg\/Woche/);
  $('pl-import-simulator').onclick();assert.equal($('pl-target').value,'125.125');assert.equal($('pl-second-target').value,'12.125');assert.equal($('pl-second-stock').checked,true);assert.equal($('pl-monday').value,'2026-12-14');assert.equal($('pl-schedules').value,'6 6 6 6 6 6 6');
  const saved=backup.read('planning',ctx.id);assert.equal(saved.context.revision,4);assert.deepEqual(saved.data.events,[coffee]);assert.deepEqual(saved.data.requests[1].weights,[1,2,3,4,5,6]);assert.deepEqual(scenarioDrafts.read('simulator',ctx.id).projection.requests,[source]);assert.equal(w.current.payload.planning.search.optimizers[1].target,'7.125');
  scenarioDrafts.publish('simulator',ctx,{requests:[{...source,target:'13.125'}],labs:0,medication_changed:true});assert.equal($('pl-import-simulator').disabled,true);$('pl-import-simulator').onclick();assert.equal($('pl-second-target').value,'12.125');
  scenarioRevisions.accept(ctx.id,5);$('pl-import-simulator').onclick();assert.match($('pl-result').textContent,/Revisionsstand/);assert.equal($('pl-second-target').value,'12.125');
  await new Promise(resolve=>setTimeout(resolve,200));assert.equal(writes,0);assert.ok(checks>0);
 }finally{scenarioDrafts.clear('planning');scenarioDrafts.clear('simulator');globalThis.document=oldDoc;}
});
