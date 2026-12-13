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

test('language switch rerenders already evaluated findings and variant summaries without any plan write or recalculation',async()=>{
 const {commitLanguage}=await import('../turtlewatch/static/language.js');
 const previous=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 $('sim-toggle').checked=false;$('pl-zone').value='Europe/Berlin';$('pl-period').value='day';$('pl-second-period').value='week';$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';$('level').value='2';commitLanguage(2);
 let calls=[];let pending=null;const finding={severity:'unknown',interaction_type:'lab_analytical',message:'TEST-Befund',events:[0],source:'https://example.test/TEST',source_revision:3};
 const result={rule_version:'TEST-5',events:[{index:0,at:'2026-12-14T08:00:00+01:00',utc:'2026-12-14T07:00:00Z',kind:'medication',product_id:'p4',half_units:2,locked:true}],conflicts:[finding],consumption_half_units:{p4:2}};
 const api=async(url,body)=>{calls.push([url,body]);if(url==='health/simulations')return [{id:'scope-lang',label:'TEST'}];if(url==='medications/catalog')return [product('p4','t4')];if(url.endsWith('/evaluate'))return pending?await pending:structuredClone(result);if(url.endsWith('/multi-variants'))return {variants:[structuredClone(result)],searched:1};throw Error(url);};
 const allText=n=>[n.textContent,...n.children.flatMap(allText)].join('\n');
 try{
  const load=planningUI(api);await load();$('pl-kind').value='medication';$('pl-at').value=result.events[0].at;$('pl-product').value='p4';$('pl-parts').value='2';$('pl-add').onclick();
  await $('pl-check').onclick();assert.match(allText($('pl-findings')),/Laboranalytische Interferenz/);
  $('pl-target').value='50';$('pl-monday').value='2026-12-14';$('pl-schedules').value='08:00';await $('pl-joint').onclick();
  assert.match(allText($('pl-alternatives')),/Konflikte\/Hinweise/);
  const button=$('pl-alternatives').children[0].children[0],handler=button.onclick,count=calls.length;
  $('level').value='1'; // uncommitted settings input must not alter the projection
  doc.dispatchEvent(new CustomEvent('tw-language-level'));assert.match(allText($('pl-alternatives')),/Konflikte\/Hinweise/);
  commitLanguage(3);doc.dispatchEvent(new CustomEvent('tw-language-level',{detail:3}));
  assert.match(allText($('pl-findings')),/kein physiologischer Faktor/);assert.match(allText($('pl-findings')),/Quellenrevision 3/);
  assert.match(allText($('pl-alternatives')),/distinkte UTC-Einnahmezeitpunkte/);assert.equal($('pl-alternatives').children[0].children[0],button);assert.equal(button.onclick,handler);
  assert.equal($('pl-target').value,'50');assert.equal(calls.length,count);
  let resolve;pending=new Promise(r=>resolve=r);const checking=$('pl-check').onclick();doc.dispatchEvent(new CustomEvent('tw-scenario-mode'));resolve(result);await checking;
  assert.equal($('pl-findings').children.length,0,'stale result must not reappear after context invalidation');
  assert.ok(calls.every(([url])=>!url.endsWith('/save')&&!url.endsWith('/review')));
 }finally{commitLanguage(2);scenarioDrafts.clear('planning');globalThis.document=previous;}
});
