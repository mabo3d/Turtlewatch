import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftBackup} from '../turtlewatch/static/draft_backup.js';
import {simulatorUI} from '../turtlewatch/static/simulator.js';
import {scenarioContextGuard,scenarioDrafts,scenarioRevisions} from '../turtlewatch/static/scenario_sync.js';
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

test('simulator explicitly imports only a compatible nominal request and rejects stored planning, locked and newer contexts',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const req={synthetic:true,ingredient_id:'t4',target:'125.125',period:'day',choices:[{product_id:'p4',denominator:2,whole_stock:3,loose_stock:1}],enforce_stock:true,hypothetical:false,allow_zero_days:false,max_parts_per_day:5,weights:[1,2,3,4,5,6]};
 const id='sim-transfer-a',ctx={id,revision:2},w=mk(id,2,req);w.current.payload.planning={scope_id:'scope-a',search:{optimizers:[req]},result:{variants:[]},selected:null};
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},backup=createDraftBackup(storage);let solves=[],writes=0;
 const api=async(url,body)=>{if(url==='optimizer/solve'){solves.push(structuredClone(body));return {variants:[],assumptions:'TEST'};}if(body!==undefined){writes++;throw Error('Unexpected mutation');}if(url==='health/records')return [{id:'base',label:'Test'}];if(url==='simulator/workspaces')return [w];if(url==='medications/catalog')return [{id:'p4',ingredient_id:'t4',ingredient:'T4',name:'TEST P4',unit:'µg',split_denominator:2,source:{status:'manufacturer_supported'}}];if(url==='simulator/network')return {reason:'Test',edges:[]};if(url.endsWith('/revisions'))return [];if(url.endsWith('/'+id))return structuredClone(w);throw Error(url);};
 try{
  const load=simulatorUI(api,()=>{},backup);await load();$('sim-toggle').checked=true;await $('sim-toggle').onchange();$('sim-workspace').value=id;await $('sim-workspace').onchange();
  const source={...req,target:'130.125'};scenarioDrafts.publish('planning',ctx,{requests:[source],events:7,scope_compatible:true});assert.equal($('sim-import-planning').disabled,true);$('sim-import-planning').onclick();assert.match($('sim-message').textContent,/gemeinsame Planung/);assert.equal(solves.length,0);
  const next=mk(id,3,req);doc.dispatchEvent(new CustomEvent('tw-planning-revision',{detail:{wid:id,revision:next.current}}));const ctx2={id,revision:3};scenarioDrafts.publish('planning',ctx2,{requests:[source],medication_locked:true});assert.equal($('sim-import-planning').disabled,true);$('sim-import-planning').onclick();assert.match($('sim-message').textContent,/gesperrt/);
  scenarioDrafts.publish('planning',ctx2,{requests:[source],events:7,scope_compatible:true});assert.equal($('sim-import-planning').disabled,false);assert.match($('sim-import-details').textContent,/125\.125 µg\/Tag → 130\.125 µg\/Tag/);
  await $('sim-import-planning').onclick();assert.equal($('sim-period').value,'day');assert.equal($('sim-dose').value,'130.125');assert.equal(solves.length,1);assert.deepEqual(solves[0],source);assert.deepEqual(backup.read('simulator',id).data.opt,source);assert.deepEqual(scenarioDrafts.read('planning',id).projection.requests,[source]);assert.equal(w.current.payload.optimizer.target,'125.125');assert.equal(writes,0);
  scenarioRevisions.accept(id,4);await $('sim-import-planning').onclick();assert.match($('sim-message').textContent,/Revisionsstand/);assert.equal(solves.length,1);assert.equal($('sim-dose').value,'130.125');
 }finally{scenarioDrafts.clear('simulator');scenarioDrafts.clear('planning');globalThis.document=oldDoc;}
});
