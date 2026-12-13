import {scheduleInput} from './planning_calendar.js';
import {options} from './controls.js';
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
// Explicit event IDs are stable across edits. Legacy anonymous rows are
// never guessed from time or dose; selected/generated variants remain atomic.
export function indexPlanningEventIds(rows,requireIds=false){
 if(!Array.isArray(rows))throw Error('Ereignisliste fehlt.');
 const m=new Map();for(const e of rows){
  if(!e||typeof e!=='object')throw Error('Ereignis ungültig.');
  if(e.event_id==null&&!requireIds)continue;
  if(typeof e.event_id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(e.event_id)||m.has(e.event_id))throw Error('Eindeutige Ereignisidentitäten erforderlich.');
  m.set(e.event_id,e);
 }return m;
}
function indexEvents(rows){
 const m=indexPlanningEventIds(rows,true),fields=new Set(['event_id','kind','at','product_id','half_units','locked']);
 for(const e of m.values())if(Object.keys(e).some(k=>!fields.has(k))||typeof e.kind!=='string'||typeof e.at!=='string'||typeof e.locked!=='boolean'||(e.kind==='medication'?(typeof e.product_id!=='string'||!Number.isInteger(e.half_units)||e.half_units<1||e.half_units>200):(e.product_id!=null||e.half_units!=null)))throw Error('Ereignisdaten nicht eindeutig abgleichbar.');
 return m;
}
function canonicalEvent(e){return e&&{event_id:e.event_id,kind:e.kind,at:e.at,product_id:e.product_id??null,half_units:e.half_units??null,locked:e.locked};}
export function mergeIdentifiedEvents(base,local,current,resolutions={}){
 const b=indexEvents(base),l=indexEvents(local),c=indexEvents(current),{merge,conflicts,changes,resolved}=merger(resolutions),events=[];
 for(const id of new Set([...c.keys(),...b.keys(),...l.keys()])){
  const old=canonicalEvent(b.get(id)),mine=canonicalEvent(l.get(id)),now=canonicalEvent(c.get(id));
  // Entire medication event is atomic; do not combine independent dose/time edits.
  const protectedEvent=!!(old?.locked||now?.locked);
  const row=merge('Ereignis '+id,old,mine,now,protectedEvent&&!equalDraft(mine,now));
  if(row!==undefined)events.push(row);
 }
 return {conflicts,changes,resolved,data:conflicts.length?null:events};
}
// Legacy rows are an opaque, ordered group. Only carry them forward when
// all three snapshots contain exactly the same group; never infer identity
// from timestamps, substance or dose. Identified rows can still be merged.
export function mergePlanningEvents(base,local,current,resolutions={}){
 const split=rows=>{indexPlanningEventIds(rows);return {legacy:rows.filter(e=>e.event_id==null),identified:rows.filter(e=>e.event_id!=null)};};
 const b=split(base),l=split(local),c=split(current);
 if(!equalDraft(b.legacy,l.legacy)||!equalDraft(b.legacy,c.legacy))throw Error('Historische Ereignisse ohne Identität wurden geändert – keine automatische Zuordnung.');
 const result=mergeIdentifiedEvents(b.identified,l.identified,c.identified,resolutions);
 if(!result.data)return result;
 const remaining=new Map(result.data.map(e=>[e.event_id,e])),events=[];
 for(const row of current){
  if(row.event_id==null)events.push(copy(row));
  else if(remaining.has(row.event_id)){events.push(remaining.get(row.event_id));remaining.delete(row.event_id);}
 }
 events.push(...remaining.values());
 return {...result,data:events};
}
export function rebasePlanningDraft(base,local,current,resolutions={}){
 const projection=p=>({optimizer:p.planning?null:(p.optimizer??null),planning:p.planning??null,locked:p.medication_locked});
 const b=projection(base),c=projection(current),conflicts=[];
 if(typeof b.locked!=='boolean'||typeof c.locked!=='boolean')throw Error('Sperrstatus fehlt.');
 if(!equalDraft(b.optimizer,c.optimizer))conflicts.push('Medikamentenvorgabe');
 if(b.locked!==c.locked||c.locked===true)conflicts.push('Medikamentensperre');
 if(equalDraft(b.planning,c.planning))return {conflicts,data:conflicts.length?null:copy(local)};
 if(conflicts.length||!b.planning||!c.planning||local.plan_id!==null||b.planning.scope_id!==c.planning.scope_id||local.scope!==c.planning.scope_id||!equalDraft(Object.keys(b.planning).sort(),Object.keys(c.planning).sort()))return {conflicts:[...conflicts,'Einnahmeplanung / Varianten'],data:null};
 const {events:be,optimizers:bo,timezone:bt,monday:bd,search_mode:bmMode,schedules:bSchedules,automatic_hours:bHours,automatic_day_hours:bDaily,...bs}=b.planning.search;
 const {events:ce,optimizers:co,timezone:ct,monday:cd,search_mode:cmMode,schedules:cSchedules,automatic_hours:cHours,automatic_day_hours:cDaily,...cs}=c.planning.search;
 if(!equalDraft(bs,cs)||!Array.isArray(bo)||!Array.isArray(co)||!Array.isArray(local.requests)||local.fields?.['pl-zone']!==ct||bt!==ct)return {conflicts:['Zeitzone / Planungsbasis'],data:null};
 const time=(monday,mode,schedules,hours,daily)=>({monday,search_mode:mode??'standard',schedules:schedules??[],automatic_hours:hours??[],automatic_day_hours:daily??[]});
 const bTime=time(bd,bmMode,bSchedules,bHours,bDaily),cTime=time(cd,cmMode,cSchedules,cHours,cDaily);
 try{
  // Selected variants are derived data, not merge inputs. Explicitly acknowledge
  // invalidation before dropping generated rows; locked rows must never disappear.
  const generated=local.generated??[];
  if(!Array.isArray(generated)||new Set(generated).size!==generated.length||generated.some(i=>!Number.isInteger(i)||i<0||i>=local.events.length))throw Error('Generierte Ereignisse nicht eindeutig zuordenbar.');
  const derived=generated.map(i=>local.events[i]);
  const selectedRows=p=>{
   if(p.selected===null)return [];
   const rows=p.result?.variants?.[p.selected]?.events;
   if(!Number.isInteger(p.selected)||!Array.isArray(rows)||rows.some(e=>!Number.isInteger(e.index)||e.index<0))throw Error('Gespeicherte Variante nicht eindeutig zuordenbar.');
   return rows.filter(e=>e.index>=p.search.events.length);
  };
  const oldDerived=selectedRows(b.planning),newDerived=selectedRows(c.planning);
  if([...derived,...oldDerived,...newDerived].some(e=>e.locked!==false))throw Error('Gesperrtes oder unklar gesperrtes Variantenelement – kein automatischer Abgleich.');
  const invalidate=generated.length>0||b.planning.selected!==null||c.planning.selected!==null;
  const variantPath='Berechnete Varianten verwerfen und neu berechnen';
  const variantDetails=invalidate&&resolutions[variantPath]!=='current'?[{path:variantPath,base:b.planning.selected,local:generated.length,current:c.planning.selected,localAllowed:false,currentLabel:'Nur Eingaben abgleichen; berechnete Varianten verwerfen'}]:[];
  const em=mergePlanningEvents(be,local.events.filter((_,i)=>!generated.includes(i)),ce,resolutions);
  const index=rows=>{const m=new Map();for(const r of rows){if(!r?.ingredient_id||m.has(r.ingredient_id))throw Error('Wirkstoffidentität fehlt.');m.set(r.ingredient_id,r);}return m;};
  const bm=index(bo),lm=index(local.requests),cm=index(co),mm=merger(resolutions),requests=[];
  for(const id of new Set([...cm.keys(),...bm.keys(),...lm.keys()])){const r=mm.merge('Wirkstoff '+id,bm.get(id),lm.get(id),cm.get(id));if(r!==undefined)requests.push(r);}
  const data=copy(local);
  // Preserve inactive local controls unless the active time-pattern group must
  // actually be replaced. The entire group is atomic (Monday/mode/candidates).
  if(!equalDraft(bTime,cTime)){
   const f=local.fields,mode=f['pl-pattern-mode'],search=f['pl-search-mode'];
   if(!['explicit','automatic','daily'].includes(mode)||!['standard','extended'].includes(search)||typeof f['pl-monday']!=='string')throw Error('Zeitmuster nicht eindeutig abgleichbar.');
   const parsed=scheduleInput(mode,local.hours,f['pl-schedules'],local.daily,search);
   const lTime=time(f['pl-monday'],search,parsed.schedules,parsed.automatic_hours,parsed.automatic_day_hours);
   const chosen=mm.merge('Wochenzeitmuster',bTime,lTime,cTime);
   if(!equalDraft(chosen,lTime)){
    const mode=chosen.automatic_day_hours.length?'daily':chosen.automatic_hours.length?'automatic':'explicit';
    Object.assign(data.fields,{'pl-monday':chosen.monday,'pl-search-mode':chosen.search_mode,'pl-pattern-mode':mode});
    if(mode==='explicit')data.fields['pl-schedules']=chosen.schedules.map(a=>a.join(' ')).join('\n');
    if(mode==='automatic')data.hours=chosen.automatic_hours;
    if(mode==='daily')data.daily=chosen.automatic_day_hours;
   }
  }
  const details=[...variantDetails,...em.conflicts,...mm.conflicts],issues=details.map(x=>x.path);
  if(issues.length)return {conflicts:issues,details,data:null};
  if(requests.length<1||requests.length>2||em.data?.length>200)return {conflicts:['Planungsgrenzen'],data:null};
  return {conflicts:[],changes:[...em.changes,...mm.changes,...(invalidate?[variantPath]:[])],resolved:[...em.resolved,...mm.resolved],data:{...data,events:em.data,requests,generated:[]}};
 }catch(e){return {conflicts:[e.message],data:null};}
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

// Conflict values are displayed as text, never HTML. A choice is tied to the
// exact inspected states by the calling controller, not an authorization.
export function renderDraftConflicts(root,conflicts,onApply,onMissing){
 const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const value=v=>v===undefined?'Nicht vorhanden':JSON.stringify(v);
 root.replaceChildren(el('p','Widersprüche – nichts übernommen. Ausgewählte Auflösungen gelten nur für genau diese drei Teststände.'));
 const choices=[];
 for(const c of conflicts){
  const field=el('fieldset'),choice=el('select');field.append(el('legend',c.path),el('p','Basis: '+value(c.base)),el('p','Lokal: '+value(c.local)),el('p','Gespeichert: '+value(c.current)));
  choice.setAttribute('aria-label','Auflösung '+c.path);
  options(choice,[{value:'',label:'Bitte ausdrücklich auswählen'},{value:'current',label:c.currentLabel??'Gespeicherten Wert behalten'},...(c.localAllowed?[{value:'local',label:'Lokalen Wert übernehmen'}]:[])],'');
  if(!c.localAllowed)field.append(el('p','Lokale Übernahme wegen Sperre oder inkompatibler Planungsform nicht zulässig.'));
  field.append(choice);root.append(field);choices.push([c.path,choice]);
 }
 const apply=el('button','Ausgewählte Konfliktauflösungen in Testentwurf übernehmen');apply.type='button';apply.onclick=()=>choices.some(([,c])=>!c.value)?onMissing():onApply(Object.fromEntries(choices.map(([path,c])=>[path,c.value])));root.append(apply);
}
