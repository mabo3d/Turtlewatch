// Three-way merge of synthetic editor inputs only. Never merge derived results,
// planning variants, or medical reviews. Compound inputs are atomic.
const copy=x=>structuredClone(x);
function stable(x){if(Array.isArray(x))return x.map(stable);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])]));return x;}
export const equalDraft=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function merger(resolutions={}){
 const conflicts=[],changes=[],resolved=[];
 function merge(path,b,l,c,blocked=false){
  if(equalDraft(l,b)||equalDraft(l,c))return copy(c);
  if(blocked||!equalDraft(c,b)){
   const resolution=Object.hasOwn(resolutions,path)?resolutions[path]:null;
   if(resolution==='current'){resolved.push(path+' (gespeichert)');return copy(c);}
   if(resolution==='local'&&!blocked){resolved.push(path+' (lokal)');return copy(l);}
   conflicts.push({path,base:copy(b),local:copy(l),current:copy(c),localAllowed:!blocked});return copy(c);
  }
  changes.push(path);return copy(l);
 }
 return {merge,conflicts,changes,resolved};
}
function indexLabs(rows){if(!Array.isArray(rows))throw Error('Laborentwurf fehlt.');const m=new Map();for(const row of rows){if(typeof row?.event_id!=='string'||!row.event_id||m.has(row.event_id)||typeof row.locked!=='boolean'||typeof row.value?.value!=='string'||!/^\-?\d{1,15}(\.\d{1,12})?$/.test(row.value.value)||typeof row.value?.unit!=='string')throw Error('Laborentwurf ungültig.');m.set(row.event_id,row);}return m;}
export function mergeSimulatorDraft(base,local,current,resolutions={}){
 const {merge,conflicts,changes,resolved}=merger(resolutions);
 const b=indexLabs(base.labs),l=indexLabs(local.labs),c=indexLabs(current.labs),labs=[];
 for(const id of new Set([...c.keys(),...b.keys(),...l.keys()])){
  const old=b.get(id),mine=l.get(id),now=c.get(id);
  // Even an unlock combined with a value edit cannot be rebased over a lock.
  const blocked=!!((old?.locked||now?.locked)&&(!mine||!equalDraft(mine.value,now?.value)||!equalDraft(mine.value,old?.value)));
  const row=merge('Labor '+id,old,mine,now,blocked);if(row!==undefined)labs.push(row);
 }
 const med=p=>({opt:p.planning?null:(p.optimizer??null),lock:p.medication_locked});
 const bm=med(base),cm=med(current),lm={opt:local.opt,lock:local.lock};
 if(typeof bm.lock!=='boolean'||typeof cm.lock!=='boolean'||typeof lm.lock!=='boolean'||!['day','week'].includes(local.period)||(lm.opt!==null&&(!lm.opt||typeof lm.opt!=='object'||Array.isArray(lm.opt)||lm.opt.synthetic!==true||typeof lm.opt.target!=='string'||!Array.isArray(lm.opt.choices))))throw Error('Medikamentenentwurf ungültig.');
 const medChanged=!equalDraft(lm,bm);
 const lockedChange=(bm.lock||cm.lock)&&!equalDraft(lm.opt,cm.opt);
 const planConflict=medChanged&&(!!base.planning||!!current.planning);
 // The persisted planning mode is not represented by the single optimizer.
 // Force an explicit discard of local medication changes if either has a plan.
 let m;
 if(planConflict){m=merge('Medikamentenvorgabe und Sperre',{...bm,planning:!!base.planning},{...lm,planning:false},{...cm,planning:!!current.planning},true);}
 else m=merge('Medikamentenvorgabe und Sperre',bm,lm,cm,lockedChange);
 return {conflicts,changes,resolved,data:conflicts.length?null:{labs,opt:m.opt,lock:m.lock,period:local.period}};
}
// Planning drafts are complete UI snapshots, not a canonical server request.
// This safe subset rebases across unrelated revisions only (e.g. lab edits).
// If the medication mode, lock, search or selected result changed, leave the
// entire draft untouched: there is no stable per-event identity yet.
export function rebasePlanningDraft(base,local,current){
 const projection=p=>({optimizer:p.planning?null:(p.optimizer??null),planning:p.planning??null,locked:p.medication_locked});
 const b=projection(base),c=projection(current);
 const conflicts=[];
 if(!equalDraft(b.optimizer,c.optimizer))conflicts.push('Medikamentenvorgabe');
 if(!equalDraft(b.planning,c.planning))conflicts.push('Einnahmeplanung / Varianten');
 if(b.locked!==c.locked||c.locked===true)conflicts.push('Medikamentensperre');
 if(typeof b.locked!=='boolean'||typeof c.locked!=='boolean')throw Error('Sperrstatus fehlt.');
 return {conflicts,data:conflicts.length?null:copy(local)};
}
// Fresh workspace read + historical input record. A racing read is detected
// when history or the revision fence is already ahead; server CAS remains
// authoritative for any subsequently attempted write.
export function historicalBase(w,revisions,context,known){
 if(!w||w.id!==context.id||w.current?.workspace_id!==context.id||!Number.isInteger(w.current.revision)||w.current.revision<0||!w.current.payload||typeof w.current.payload!=='object'||w.current.revision<(known??0)||!Array.isArray(revisions)||revisions.some(r=>r.workspace_id!==context.id||!Number.isInteger(r.revision)||r.revision>w.current.revision))throw Error('Szenariokontext oder Revision geändert – erneut abgleichen.');
 if(w.current.revision<=context.revision)throw Error('Keine neuere Revision; normale Wiederherstellung verwenden.');
 const original=revisions.filter(r=>r.revision===context.revision);
 if(original.length!==1||!original[0].payload)throw Error('Historische Basisrevision fehlt oder ist nicht eindeutig.');
 return original[0].payload;
}
