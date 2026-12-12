// UI projection of the single persisted medication state. No inferred dose/times.
export function revisionDecision(token, dirty, incoming, wid){
 if(incoming?.id!==wid||(incoming.current?.workspace_id!==undefined&&incoming.current.workspace_id!==wid))return 'ignore';
 const rev=incoming.current?.revision;
 if(!Number.isInteger(rev)||rev<0)return 'ignore';
 if(token?.id===wid&&rev<token.revision)return 'ignore';
 if(token?.id===wid&&rev===token.revision)return 'keep';
 if(dirty)return 'conflict';
 return 'restore';
}
// A response from a slow request must never roll back an already observed
// revision, even when an editor has cleared its local context token.
export function createRevisionFence(){
 const newest=new Map();
 return {
  accept(id,revision){
   if(typeof id!=='string'||!id||!Number.isInteger(revision)||revision<0)return false;
   if(newest.has(id)&&revision<newest.get(id))return false;
   newest.set(id,revision);return true;
  },
  revision:id=>newest.get(id)??null
 };
}
export const scenarioRevisions=createRevisionFence();
export function medicationProjection(payload){
 const p=payload.planning;
 if(p){return {mode:'planning',requests:structuredClone(p.search.optimizers),selected:p.selected,scope_id:p.scope_id};}
 if(payload.optimizer)return {mode:'optimizer',requests:[structuredClone(payload.optimizer)],selected:null,scope_id:null};
 return {mode:'baseline',requests:[],selected:null,scope_id:null};
}
export function compatiblePlanningRequest(req){
 return !req.hypothetical&&!req.allow_zero_days&&Number(req.target)>0&&req.choices.every(c=>[1,2].includes(c.denominator));
}
// Generated rows in an optimizer result have original evaluation indices after
// the explicit input events. Keep user events separate when recomputing amounts.
export function variantEventProjection(variant,baseCount){
 const events=[],generated=[];
 for(const row of variant.events){
  const {kind,at,product_id,half_units,locked}=row;
  const event={kind,at,product_id,half_units,locked};events.push(event);
  if(row.index>=baseCount)generated.push(event);
 }
 return {events,generated:new Set(generated)};
}

// A manually edited generated event becomes explicit, but unrelated generated
// events must never silently become new user inputs. Locks protect timing and
// removal in the draft; an explicit unlock is a separate user action.
export function editDraftEvent(events,generated,index,action,value){
 const event=events[index];if(!event)throw Error('Ereignis nicht verfügbar');
 if(!['move','remove','unlock'].includes(action))throw Error('Unbekannte Änderung');
 if(action!=='unlock'&&event.locked)throw Error('Ereignis gesperrt');
 if(action==='move'&&(typeof value!=='string'||value.slice(0,10)!==event.at.slice(0,10)))throw Error('Lokalen Einnahmetag beibehalten');
 const next=events.slice(), nextGenerated=new Set(generated);nextGenerated.delete(event);
 if(action==='remove')next.splice(index,1);
 else next[index]={...event,...(action==='unlock'?{locked:false}:{at:value})};
 return {events:next,generated:nextGenerated};
}
export function timeVariantProjection(variant,previous,generated){
 const events=[],nextGenerated=new Set();
 for(const row of variant.events){
  const {kind,at,product_id,half_units,locked}=row;
  const e={kind,at,product_id,half_units,locked};events.push(e);
  if(generated.has(previous[row.index]))nextGenerated.add(e);
 }
 return {events,generated:nextGenerated};
}
