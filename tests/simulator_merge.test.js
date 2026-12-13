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
const lab=(event_id,value,locked=false)=>({event_id,value:{value,unit:'TEST'},locked});
const payload=labs=>({labs,optimizer:null,medication_locked:false,result:null});
test('simulator rebase controller compares three revisions, refuses stale choices, then merges without writing to the server',async()=>{
 const oldDoc=globalThis.document;globalThis.document=new MockDocument();const doc=globalThis.document,$=id=>doc.getElementById(id);
 const id='sim-merge-test',ctx={id,revision:1};const snapshot={captured_at:'test',plans:[],stock_half_units:{},labs:['a','b','c'].map(k=>({id:k,payload:{analyte:'TEST-'+k,quantity:{value:'0',unit:'TEST'}},effective_at:'TEST',review:'TEST'}))};
 const rev=(revision,labs)=>({workspace_id:id,revision,payload:payload(labs)}),original=rev(1,[lab('a','1'),lab('b','2'),lab('c','3')]);
 let current=rev(2,[lab('a','3'),lab('b','2'),lab('c','4')]),history=[current,original];
 const workspace=()=>({id,label:id,baseline_id:'base',snapshot,current});
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},prior=createDraftBackup(storage);
 const local={labs:[lab('a','2'),lab('b','2.123456789012'),lab('c','3')],opt:null,lock:false,period:'week'};
 prior.save('simulator',ctx,local);let writes=0,revisionEvents=0;
 doc.addEventListener('tw-simulator-revision',()=>revisionEvents++);
 const api=async(url,body)=>{if(body!==undefined){writes++;throw Error('Unexpected mutation');}if(url==='health/records')return [{id:'base',label:'Test'}];if(url==='simulator/workspaces')return [workspace()];if(url==='medications/catalog')return [];if(url==='simulator/network')return {reason:'TEST',edges:[]};if(url.endsWith('/revisions'))return structuredClone(history);if(url.endsWith('/'+id))return structuredClone(workspace());throw Error(url);};
 try{
  const load=simulatorUI(api,()=>{},createDraftBackup(storage));await load();$('sim-toggle').checked=true;await $('sim-toggle').onchange();$('sim-workspace').value=id;await $('sim-workspace').onchange();
  assert.match($('sim-backup-status').textContent,/Basisrevision 1/);
  await $('sim-backup-rebase').onclick();assert.match($('sim-message').textContent,/Konflikte/);assert.deepEqual(prior.read('simulator',id).context,ctx);assert.deepEqual(prior.read('simulator',id).data,local);
  let panel=$('sim-rebase-conflicts'),field=panel.children[1],choice=field.children.find(c=>c.tag==='select');assert.equal(choice.value,'');assert.equal(choice.children.length,3);assert.match(field.children[0].textContent,/Labor a/);
  await panel.children.at(-1).onclick();assert.match($('sim-message').textContent,/ausdrücklich/);
  choice.value='local';current=rev(3,[lab('a','3'),lab('b','2'),lab('c','5')]);history=[current,...history];
  await panel.children.at(-1).onclick();assert.match($('sim-message').textContent,/Vergleichsstände geändert/);assert.deepEqual(prior.read('simulator',id).data,local);
  await $('sim-backup-rebase').onclick();panel=$('sim-rebase-conflicts');field=panel.children[1];choice=field.children.find(c=>c.tag==='select');choice.value='local';await panel.children.at(-1).onclick();
  assert.equal(prior.read('simulator',id).context.revision,3);assert.deepEqual(prior.read('simulator',id).data.labs,[lab('a','2'),lab('b','2.123456789012'),lab('c','5')]);assert.equal(scenarioRevisions.revision(id),3);assert.equal(scenarioDrafts.read('simulator',id).context.revision,3);assert.match($('sim-backup-status').textContent,/nicht gespeichert/);assert.match($('sim-revision').textContent,/Revision 3/);
  assert.equal(scenarioContextGuard.transitioning(),false);assert.equal($('sim-edit').inert,false);assert.equal(writes,0);assert.equal(revisionEvents,3);
 }finally{scenarioDrafts.clear('simulator');globalThis.document=oldDoc;}
});
