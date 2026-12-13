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
// getRandomValues is available on local HTTP as well as HTTPS. Never derive
// identity from time, dose or row index (all may change during editing).
export function newPlanningEventId(){
 const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));
 return 'evt-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
// A recurring registry plan is a synthetic source, never a new prescription.
// Re-importing the same immutable occurrence is idempotent. An edited
// occurrence or conflicting identity is not silently overwritten.
export function mergeProjectedMedicationEvents(current,imported,{start,days,catalog}){
 if(!Array.isArray(current)||!Array.isArray(imported)||!Array.isArray(catalog)||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isInteger(days)||days<1)throw Error('Ungültige Testplanereignisse');
 const end=new Date(start+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+days);
 if(!Number.isFinite(end.getTime()))throw Error('Ungültiger Planzeitraum');
 const endDay=end.toISOString().slice(0,10),inRange=day=>day>=start&&day<endDay;
 const origin=/^plan_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_(\d{4})(\d{2})(\d{2})_\d{12}_\d+$/i;
 const result=[...current],known=new Map(),seen=new Set(),ingredientDays=new Set();
 const canonical=e=>[e.kind,e.at,e.product_id??null,e.half_units??null,e.locked??true];
 const ingredient=e=>catalog.find(p=>p.id===e.product_id)?.ingredient_id;
 for(const e of current){if(!e.event_id)continue;if(known.has(e.event_id))throw Error('Doppelte lokale Ereignisidentität');known.set(e.event_id,e);}
 let added=0;
 for(const e of imported){
  const match=typeof e?.event_id==='string'&&origin.exec(e.event_id),day=match&&`${match[1]}-${match[2]}-${match[3]}`;
  if(e?.kind!=='medication'||!match||typeof e.at!=='string'||e.at.slice(0,10)!==day||!inRange(day)||!ingredient(e)||!Number.isInteger(e.half_units)||e.half_units<1||e.half_units>200||e.locked!==true||seen.has(e.event_id))throw Error('Ungültige oder doppelte importierte Ereignisidentität');
  seen.add(e.event_id);ingredientDays.add(`${day}:${ingredient(e)}`);
  if(known.has(e.event_id)){
   if(JSON.stringify(canonical(known.get(e.event_id)))!==JSON.stringify(canonical(e)))throw Error('Importiertes Ereignis wurde bereits lokal geändert – Entwurf bleibt unverändert.');
   continue;
  }
  result.push(structuredClone(e));added++;
 }
 for(const e of current){
  const match=typeof e.event_id==='string'&&origin.exec(e.event_id);
  if(match&&inRange(`${match[1]}-${match[2]}-${match[3]}`)&&!seen.has(e.event_id))throw Error('Frühere importierte Planvorgabe nicht mehr aktiv – zuerst bewusst abgleichen; Entwurf unverändert.');
  if(e.kind==='medication'&&!seen.has(e.event_id)&&ingredientDays.has(`${e.at.slice(0,10)}:${ingredient(e)}`))throw Error('Wirkstoff am selben Tag bereits manuell vorhanden – mögliche Dopplung zuerst prüfen.');
 }
 if(result.length>200)throw Error('Mehr als 200 Planereignisse; Zeitraum oder Entwurf verkleinern.');
 return {events:result,added};
}
// Generated rows in an optimizer result have original evaluation indices after
// the explicit input events. Keep user events separate when recomputing amounts.
export function variantEventProjection(variant,baseCount){
 const events=[],generated=[];
 for(const row of variant.events){
  const {kind,at,product_id,half_units,locked}=row;
  const event={kind,at,product_id,half_units,locked,...(row.event_id?{event_id:row.event_id}:{})};events.push(event);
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
 else next[index]={...event,...(!event.event_id&&generated.has(event)?{event_id:newPlanningEventId()}:{}),...(action==='unlock'?{locked:false}:{at:value})};
 return {events:next,generated:nextGenerated};
}
export function timeVariantProjection(variant,previous,generated){
 const events=[],nextGenerated=new Set();
 for(const row of variant.events){
  const {kind,at,product_id,half_units,locked}=row;
  const e={kind,at,product_id,half_units,locked,...(row.event_id?{event_id:row.event_id}:{})};events.push(e);
  if(generated.has(previous[row.index]))nextGenerated.add(e);
 }
 return {events,generated:nextGenerated};
}

// One shared guard for operations that replace the active scenario context.
// A dirty planning draft belongs to its original context; never silently
// transfer it into a different scenario. Turning simulation off is not a switch.
export function createContextGuard(){
 const editors=new Map();let transition=null;
 function reason(operation){
  if(transition)return 'Szenariowechsel läuft – Vorgang zuerst abschließen.';
  for(const [name,read] of editors){
   const {dirty,busy}=read();
   if(busy)return `${name}: laufende Bearbeitung – Vorgang zuerst abschließen.`;
   if(dirty&&!['toggle','rebase'].includes(operation))return `${name}: ungespeicherter Entwurf – zuerst speichern oder ausdrücklich neu laden.`;
  }
  return null;
 }
 return {
  register(name,read){editors.set(name,read);return ()=>editors.delete(name);},
  reason,
  transitioning:()=>transition!==null,
  begin(operation){
   const error=reason(operation);if(error)return {error};
   const token=Symbol(operation);transition=token;
   return {release(){if(transition===token)transition=null;}};
  }
 };
}
export const scenarioContextGuard=createContextGuard();

// Read-only live projections, not a second persisted medication store.
// Each editor remains the author of its own draft; only the backend can commit.
export function createDraftProjections(){
 const drafts=new Map(),listeners=new Set();
 const notify=()=>{for(const listener of listeners)listener();};
 return {
  publish(editor,context,projection){
   if(!context||typeof context.id!=='string'||!context.id||!Number.isInteger(context.revision)||context.revision<0)throw Error('Eindeutiger Entwurfskontext erforderlich');
   drafts.set(editor,structuredClone({context,projection}));notify();
  },
  clear(editor){if(drafts.delete(editor))notify();},
  read(editor,id){const entry=drafts.get(editor);return entry?.context.id===id?structuredClone(entry):null;},
  subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}
 };
}
export const scenarioDrafts=createDraftProjections();
export function draftNotice(entry,latestRevision){
 if(!entry)return '';
 const {context,projection}=entry;
 const requests=projection.requests.map(r=>`${r.ingredient_id.toUpperCase()} · ${r.target||'Menge offen'}${r.target?' µg/'+(r.period==='day'?'Tag':'Woche'):''} · ${r.choices.map(c=>c.product_id+' 1/'+c.denominator).join(', ')||'Präparat offen'}${r.hypothetical?' · hypothetische Teilbarkeit':''}${r.allow_zero_days?' · rein mathematische Nulltage':''}`);
 const detail=[...requests];
 if(Number.isInteger(projection.events))detail.push(`${projection.events} Entwurfsereignisse`);
 if(Number.isInteger(projection.labs))detail.push(`${projection.labs} Laborwertbearbeitungen`);
 if(projection.medication_locked)detail.push('Medikamenteneingabe gesperrt');
 return `Ungespeicherter Testentwurf · Basisrevision ${context.revision}${latestRevision>context.revision?' (neuerer gespeicherter Stand vorhanden)':''}: ${detail.join(' | ')||'keine Wirkstoffvorgabe'} · Nur Vorschau, keine Übernahme oder medizinische Freigabe.`;
}

// Explicit copying of a single nominal request, not merging of clinical plans.
// A clean receiving editor and exact shared base revision are mandatory.
function normalizedTransferRequest(r,catalog){
 if(!r||r.synthetic!==true||!['day','week'].includes(r.period)||typeof r.target!=='string'||!/^\d{1,5}(\.\d{1,3})?$/.test(r.target)||Number(r.target)<=0||!Array.isArray(r.choices)||!r.choices.length||r.choices.length>3||new Set(r.choices.map(c=>c?.product_id)).size!==r.choices.length||r.hypothetical||r.allow_zero_days)throw Error('Wirkstoffvorgabe nicht mit dem bestätigten Testkatalog vereinbar.');
 const flags=['hypothetical','allow_zero_days','enforce_stock'];
 if(flags.some(k=>r[k]!==undefined&&typeof r[k]!=='boolean')||Object.keys(r).some(k=>!['synthetic','ingredient_id','choices','target','period',...flags,'max_parts_per_day','weights'].includes(k)))throw Error('Unbekannte oder ungültige Optimierervorgaben.');
 const choices=r.choices.map(c=>{
  const p=c&&catalog.find(p=>p.id===c.product_id&&p.ingredient_id===r.ingredient_id&&p.unit==='µg');
  const whole_stock=c?.whole_stock===undefined?0:c.whole_stock,loose_stock=c?.loose_stock===undefined?0:c.loose_stock;
  if(!p||![1,2].includes(c.denominator)||p.split_denominator%c.denominator!==0||(c.denominator===2&&p.source?.status!=='manufacturer_supported')||![whole_stock,loose_stock].every(x=>Number.isInteger(x)&&x>=0&&x<=1000)||(c.denominator===1&&loose_stock!==0)||Object.keys(c).some(k=>!['product_id','denominator','whole_stock','loose_stock'].includes(k)))throw Error('Präparat, Teilbarkeit oder Testbestand nicht übertragbar.');
  return {product_id:c.product_id,denominator:c.denominator,whole_stock,loose_stock};
 });
 const weights=r.weights===undefined?[1,1,1,1,1,1]:r.weights,max_parts_per_day=r.max_parts_per_day===undefined?4:r.max_parts_per_day;
 if(!Array.isArray(weights)||weights.length!==6||!weights.every(x=>Number.isInteger(x)&&x>=0&&x<=10)||!Number.isInteger(max_parts_per_day)||max_parts_per_day<1||max_parts_per_day>6)throw Error('Optimierungsgrenzen nicht übertragbar.');
 return structuredClone({synthetic:true,ingredient_id:r.ingredient_id,choices,target:r.target,period:r.period,hypothetical:false,allow_zero_days:false,enforce_stock:r.enforce_stock??false,max_parts_per_day,weights});
}
export function prepareDraftTransfer({entry,context,latestRevision,dirty,busy,transitioning,locked,backup,catalog}){
 if(!entry||!context||typeof context.id!=='string'||!context.id||!Number.isInteger(context.revision)||context.revision<0||entry.context?.id!==context.id||entry.context?.revision!==context.revision||latestRevision!==context.revision)throw Error('Entwürfe haben keinen gemeinsamen aktuellen Revisionsstand.');
 if(dirty||busy||transitioning||backup)throw Error('Empfangenden Entwurf zuerst speichern, wiederherstellen oder ausdrücklich verwerfen; laufende Vorgänge abschließen.');
 if(locked||entry.projection?.medication_locked)throw Error('Medikamenteneingabe gesperrt.');
 if(entry.projection?.scope_compatible===false)throw Error('Testbereich gehört nicht zum gemeinsamen Szenario.');
 if(entry.projection?.medication_changed===false)throw Error('Quellentwurf enthält keine geänderte Wirkstoffvorgabe.');
 const requests=entry.projection?.requests;
 if(!Array.isArray(requests)||requests.length!==1)throw Error('Nur einzelne Wirkstoffvorgaben übertragbar – Mehrwirkstoffentwurf bleibt erhalten.');
 return normalizedTransferRequest(requests[0],catalog);
}
// Show exact nominal values and non-dose settings, without inferring any clinical equivalence.
export function draftTransferComparison(source,target){
 const describe=r=>r?[
  r.ingredient_id.toUpperCase(),`${r.target||'offen'} µg/${r.period==='day'?'Tag':'Woche'}`,
  (r.choices||[]).map(c=>`${c.product_id}: 1/${c.denominator} (${c.whole_stock??0} ganze, ${c.loose_stock??0} lose Testteile)`).join(', ')||'keine Präparate',
  `Bestand ${r.enforce_stock?'verbindlich':'nicht verbindlich'}`,`max. Teile/Tag ${r.max_parts_per_day??4}`,`Gewichte ${(r.weights??[1,1,1,1,1,1]).join('/')}`,`hypothetische Teilung ${r.hypothetical?'ja':'nein'}, mathematische Nulltage ${r.allow_zero_days?'ja':'nein'}`
 ]:['keine Wirkstoffvorgabe','–','–','–','–','–','–'];
 const a=describe(target),b=describe(source),names=['Wirkstoff','Sollmenge','Präparate/Teile','Vorratsbedingung','Teilgrenze','Optimierungsziele','Rechenannahmen'];
 return names.flatMap((name,i)=>a[i]===b[i]?[]:[`${name}: ${a[i]} → ${b[i]}`]);
}
