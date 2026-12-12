// UI projection of the single persisted medication state. No inferred dose/times.
export function revisionDecision(token, dirty, incoming, wid){
 if(incoming?.id!==wid)return 'ignore';
 const rev=incoming.current?.revision;
 if(!Number.isInteger(rev)||rev<0)return 'ignore';
 if(token?.id===wid&&rev<token.revision)return 'ignore';
 if(dirty)return token?.id===wid&&rev===token.revision?'keep':'conflict';
 return 'restore';
}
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
