import {scenarioRevisions} from './scenario_sync.js';

// One revision-event router per document. No model parameters are derived here.
// A context change and an explicit reload are distinct from a duplicate or
// out-of-order notification. Invalidation is synchronous; recomputation is not.
export function createModelDependencies(readActive, latestRevision=()=>null){
 const listeners=new Set();let last=null;
 const notify=change=>{const errors=[];for(const listener of listeners){try{listener(change);}catch(e){errors.push(e);}}if(errors.length)throw new AggregateError(errors,'Fehler bei Modellinvalidierung');};
 return {
  subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
  context(kind){last=null;notify({kind});},
  revision(detail){
   const {wid,revision:r,refresh=false}=detail||{},active=readActive();
   if(!active?.enabled||!wid||active.id!==wid||r?.workspace_id!==wid||!Number.isInteger(r.revision)||r.revision<0)return false;
   const known=latestRevision(wid);
   if((known!==null&&known>r.revision)||(last?.id===wid&&last.revision>r.revision))return false;
   if(!refresh&&last?.id===wid&&last.revision===r.revision)return false;
   last={id:wid,revision:r.revision};notify({kind:'revision',...last,refresh:Boolean(refresh)});return true;
  }
 };
}
const routers=new WeakMap();
function activeScenario(doc=globalThis.document){
 const toggle=doc.getElementById('sim-toggle'),workspace=doc.getElementById('sim-workspace');
 return {enabled:Boolean(toggle?.checked),id:workspace?.value??''};
}
export function observeModelDependencies(listener,doc=globalThis.document){
 let router=routers.get(doc);
 if(!router){
  router=createModelDependencies(()=>activeScenario(doc),id=>scenarioRevisions.revision(id));routers.set(doc,router);
  for(const [event,kind] of [['tw-scenario-context','context'],['tw-scenario-mode','mode']])doc.addEventListener(event,()=>router.context(kind));
  for(const event of ['tw-planning-revision','tw-simulator-revision'])doc.addEventListener(event,e=>router.revision(e.detail));
 }
 return router.subscribe(listener);
}

// A server read must match the revision already observed by the editors.
// Do not silently advance their revision fence from an unrelated model read.
export function modelContextCurrent(context,doc=globalThis.document){
 const active=activeScenario(doc);
 return active.enabled&&active.id===context?.id&&Number.isInteger(context?.revision)&&context.revision>=0&&scenarioRevisions.revision(context.id)===context.revision;
}
export async function fetchModelWorkspace(api,doc=globalThis.document){
 const active=activeScenario(doc);
 if(!active.enabled)throw Error('Simulator einschalten');
 if(!active.id)throw Error('Gespeichertes Testszenario auswählen');
 const context={id:active.id,revision:scenarioRevisions.revision(active.id)};
 if(context.revision===null)throw Error('Szenariorevision zuerst laden');
 const w=await api(`simulator/workspaces/${encodeURIComponent(context.id)}`);
 if(!modelContextCurrent(context,doc)||w?.id!==context.id||w.current?.workspace_id!==context.id||w.current.revision!==context.revision)throw Error('Szenariostand geändert – gespeicherten Stand neu laden');
 return w;
}

// Serial latest-only queue: one running request and at most one waiting task.
// Cancellation invalidates adoption; it does not claim to interrupt a server
// calculation that has already started. Waiting jobs may be replaced freely.
export function createLatestTaskQueue(){
 let generation=0,pending=null,running=false,scheduled=false;
 function discardPending(){if(pending){pending.resolve(false);pending=null;}}
 async function drain(){
  scheduled=false;if(running)return;running=true;
  try{while(pending){
   const job=pending;pending=null;const current=()=>job.generation===generation;
   try{await job.run(current);job.resolve(current());}catch(e){if(current())job.reject(e);else job.resolve(false);}
  }}finally{running=false;}
 }
 return {
  submit(run){
   const g=++generation;discardPending();
   const result=new Promise((resolve,reject)=>{pending={generation:g,run,resolve,reject};});
   if(!running&&!scheduled){scheduled=true;queueMicrotask(drain);}
   return result;
  },
  cancel(){generation++;discardPending();}
 };
}
