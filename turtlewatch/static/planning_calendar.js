import {levelIndex,wording,severityLabel,interactionLabel} from './language.js';
// Calendar grouping uses the explicit local date validated by the planning API.
export function calendarRows(events){
 const days=new Map();
 for(const [index,e] of events.entries()){
  const match=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(e.at);
  if(!match)continue;
  const [,day,h,m]=match;
  if(!days.has(day))days.set(day,[]);
  days.get(day).push({...e,index,minute:Number(h)*60+Number(m)});
 }
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([day,items])=>({day,items:items.sort((a,b)=>a.minute-b.minute||a.index-b.index)}));
}
export function renderCalendar(root,events,conflicts=null){
 root.replaceChildren();const bad=new Set((conflicts||[]).flatMap(c=>c.events));
 if(events.length){const legend=document.createElement('p');legend.textContent=conflicts===null?'Keine aktuelle Konfliktprüfung angezeigt.':'! = zugeordneter Prüfbefund; ohne ! keine Aussage zur medizinischen Sicherheit.';legend.className='pl-calendar-legend';root.append(legend);}
 for(const {day,items} of calendarRows(events)){
  const section=document.createElement('section'),title=document.createElement('h4');title.textContent=day;section.append(title);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 360 ${32+items.length*22}`);svg.setAttribute('width','100%');svg.setAttribute('aria-label',`Tageszeitachse ${day}`);
  function add(tag,attrs,label){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(label)n.textContent=label;svg.append(n);return n;}
  for(let h=0;h<=24;h+=6){const x=18+324*h/24;add('line',{x1:x,x2:x,y1:16,y2:24+items.length*22,stroke:'currentColor','stroke-opacity':'.25'});add('text',{x,y:12,'text-anchor':'middle',fill:'currentColor','font-size':10},String(h));}
  items.forEach((e,i)=>{const x=18+324*e.minute/1440,y=28+i*22;const mark=add('circle',{cx:x,cy:y,r:5,fill:bad.has(e.index)?'#c2410c':'#718096'});const tip=document.createElementNS(svg.namespaceURI,'title');tip.textContent=`${e.at} ${e.kind} ${e.product_id||''}`;mark.append(tip);add('text',{x:x>180?x-8:x+8,y:y+4,'text-anchor':x>180?'end':'start',fill:'currentColor','font-size':10},`${e.at.slice(11,16)} ${e.kind}${bad.has(e.index)?' !':''}`);});
  section.append(svg);root.append(section);
 }
}

// ISO calendar dates, not the browser's local timezone.
export function weekRows(events,monday){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(monday))return [];
 const start=new Date(monday+'T00:00:00Z');if(!Number.isFinite(+start)||start.getUTCDay()!==1)return [];
 const days=new Map(calendarRows(events).map(r=>[r.day,r.items]));
 return Array.from({length:7},(_,i)=>{const d=new Date(+start+i*86400000).toISOString().slice(0,10);return {day:d,items:days.get(d)||[]};});
}

// Relative model hours are elapsed UTC time, even across a daylight-saving transition.
export function modelCalendarTime(startUtc,hour,zone){
 const ms=Date.parse(startUtc)+hour*3600000;if(!Number.isFinite(ms))return 'Kalenderzeit unbekannt';
 return new Intl.DateTimeFormat('de-DE',{timeZone:zone,dateStyle:'short',timeStyle:'short'}).format(new Date(ms));
}

// Do not infer clinical schedules; the user explicitly selects candidate hours.
export function scheduleInput(mode, hours, text, daily=[], searchMode="standard"){
 const limit=searchMode==='extended'?128:8;
 if(mode==='daily'){
  if(daily.length!==7||daily.some(row=>!row.length||row.length>Math.min(limit,24)||row.some(h=>!Number.isInteger(h)||h<0||h>23)))throw Error('Für jeden Wochentag gültige Stunden auswählen');
  const rows=daily.map(row=>[...new Set(row)].sort((a,b)=>a-b));
  if(rows.reduce((n,row)=>n*row.length,1)>limit)throw Error(`Maximal ${limit} Wochenkombinationen`);
  return {schedules:[],automatic_hours:[],automatic_day_hours:rows};
 }
 if(mode==='automatic'){const values=[...new Set(hours)].sort((a,b)=>a-b);if(values.length>Math.min(limit,24)||values.some(h=>!Number.isInteger(h)||h<0||h>23))throw Error(`Maximal ${Math.min(limit,24)} gültige Stunden`);return {schedules:[],automatic_hours:values};}
 return {schedules:text.trim().split(/\n/).filter(Boolean).map(s=>s.trim().split(/\s+/)),automatic_hours:[]};
}
export function variantSummary(v){return {amounts:v.nominal_totals_ug||{},events:(v.events||[]).filter(e=>e.kind==='medication').length,times:new Set((v.events||[]).filter(e=>e.kind==='medication').map(e=>e.utc)).size,conflicts:(v.conflicts||[]).length,consumption:v.consumption_half_units||{}};}

// Presentation only: keep numerical results and safety classification identical across levels.
export function variantExplanation(v,level=2){
 const s=variantSummary(v), n=s.conflicts;
 return `${wording(level,`${s.times} Einnahmezeitpunkte · ${n} Prüfhinweise`,`${s.times} Einnahmezeitpunkte · ${n} Konflikte/Hinweise`,`${s.times} distinkte UTC-Einnahmezeitpunkte · ${n} regelbasierte Befunde`)} · keine medizinische Freigabe`;
}

// Comparison is a read-only projection of a research result. Never infer
// medical clearance from a score, missing conflict or missing source.
export function comparisonRows(variants,level=2){
 const l=levelIndex(level);
 const labels=(...a)=>a[l];
 const rows=[];
 const add=(label,get)=>rows.push({label,values:variants.map(v=>get(v)??null)});
 add(labels('Anzahl Einnahmen','Medikamentenereignisse','Medikamentenereignisse'),v=>variantSummary(v).events);
 add(labels('Verschiedene Einnahmezeiten','Einnahmezeitpunkte','Distinkte UTC-Zeitpunkte'),v=>variantSummary(v).times);
 add(labels('Prüfhinweise','Konflikte/Hinweise','Regelbasierte Befunde'),v=>variantSummary(v).conflicts);
 add(labels('Ungeklärte Einflüsse','Ungeklärte Konflikte','Zielfunktion: unbekannte Befunde'),v=>v.objectives?.unresolved_count);
 add(labels('Abweichung gesamt (Punkte)','Summe absoluter relativer Sollabweichungen (%)','Zielfunktion: Summe |relative Sollabweichung| (%)'),v=>v.objectives?.sum_absolute_relative_percent);
 add(labels('Weitere Rechenziele','Gewichteter Nebenzielfunktionswert','Sekundärer Optimierungsscore'),v=>v.objectives?.secondary_score);
 const ingredients=[...new Set(variants.flatMap(v=>(v.amount_variants||[]).map(a=>a.ingredient)))].sort();
 for(const ingredient of ingredients){
  const amount=v=>(v.amount_variants||[]).find(a=>a.ingredient===ingredient)?.variant;
  const name=ingredient.toUpperCase();
  add(`${name} – berechnete Wochenmenge (µg)`,v=>amount(v)?.weekly);
  add(`${name} – Abweichung (µg)`,v=>amount(v)?.deviation);
  add(`${name} – Abweichung (%)`,v=>amount(v)?.relative_percent);
  add(`${name} – mittlere Tagesmenge (µg)`,v=>amount(v)?.daily_average);
 }
 const products=[...new Set(variants.flatMap(v=>Object.keys(v.consumption_half_units||{})))].sort();
 for(const product of products){
  const inventory=v=>(v.amount_variants||[]).flatMap(a=>a.variant.inventory||[]).find(a=>a.product_id===product);
  add(`${product} – Verbrauch (Halb-Einheiten)`,v=>Object.hasOwn(v.consumption_half_units||{},product)?v.consumption_half_units[product]:null);
  add(`${product} – geöffnete Tabletten`,v=>inventory(v)?.whole_opened);
  add(`${product} – geteilte Tabletten`,v=>inventory(v)?.split_tablets);
  add(`${product} – Reststücke`,v=>inventory(v)?.loose_remaining);
  add(`${product} – rechnerische Fehlmenge (ganze Tabletten)`,v=>inventory(v)?.whole_shortage);
 }
 return rows;
}

// Only the wording changes with the global language level, never the source or measured threshold.
export function conflictPresentation(c,level=2){
 const parts=[severityLabel(c.severity,level)];
 if(c.interaction_type)parts.push(interactionLabel(c.interaction_type,level));
 parts.push(c.message||c.code||'Prüfbefund');
 if(c.actual_minutes!=null)parts.push('Ist-Abstand '+c.actual_minutes+' min');
 if(c.minimum_minutes!=null)parts.push('Prüfgrenze '+c.minimum_minutes+' min');
 const sources=c.source?['Quelle: '+c.source,c.document_version,c.locator,c.source_revision!=null?'Quellenrevision '+c.source_revision:null,c.fact_id?'Fakt '+c.fact_id:null,c.fact_revision!=null?'Faktrevision '+c.fact_revision:null].filter(Boolean).join(' · '):'Quelle nicht hinterlegt';
 return {finding:parts.join(' · '),source:sources,conditions:c.conditions||null};
}

export function renderVariantComparison(root,variants,level=2){
 root.replaceChildren();if(!variants.length)return;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const h=el('h3','Vergleich hypothetischer Varianten');
 const warning=el('p','Keine medizinische Freigabe. Fehlende Angaben sind nicht bewertet; weniger Hinweise bedeuten nicht medizinische Unbedenklichkeit.');
 const scroller=el('div');scroller.className='pl-comparison-scroll';
 const table=el('table');const head=el('thead'),hr=el('tr');hr.append(el('th','Merkmal'));variants.forEach((v,i)=>hr.append(el('th',`Variante ${i+1}`)));head.append(hr);table.append(head);
 const body=el('tbody');for(const row of comparisonRows(variants,level)){const tr=el('tr'),th=el('th',row.label);th.scope='row';tr.append(th);for(const value of row.values)tr.append(el('td',value===null?'Nicht bewertet':String(value)));body.append(tr);}table.append(body);scroller.append(table);root.append(h,warning,scroller);
 for(const [i,v] of variants.entries()){
  const detail=el('details');detail.append(el('summary',`Variante ${i+1} – Zeitplan und Prüfbelege`),el('p',variantExplanation(v,level)));
  const calendar=el('div');renderCalendar(calendar,v.events||[],Array.isArray(v.conflicts)?v.conflicts.map(c=>({...c,events:c.events.map(index=>(v.events||[]).findIndex(e=>e.index===index)).filter(index=>index>=0)})):null);detail.append(calendar);
  const events=el('ul');for(const e of v.events||[])events.append(el('li',`${e.at} · ${e.kind}${e.product_id?' · '+e.product_id:''}${e.half_units!=null?' · '+e.half_units+' Halb-Einheiten':''}${e.nominal_ug!=null?' · '+e.nominal_ug+' µg nominal':''}${e.locked?' · gesperrt':''}`));detail.append(events);
  if(v.rule_version)detail.append(el('p','Prüfkatalog des Ergebnisses: '+v.rule_version+' · erneute Prüfung mit aktuellem Katalog erforderlich.'));
  for(const c of v.conflicts||[]){const presentation=conflictPresentation(c,level);detail.append(el('p',presentation.finding));if(presentation.conditions)detail.append(el('p',presentation.conditions));const source=el('p',presentation.source);source.className='pl-source';detail.append(source);}
  root.append(detail);
 }
}

// Separate factual assessment dimensions from a synthetic recorded decision.
// Use original event indices, not chronological array positions.
export function reviewFindingEvents(finding,events){
 if(!Array.isArray(events))return 'Ereigniszuordnung historisch nicht dokumentiert.';
 if(!finding.events?.length)return 'Planbezogener Befund.';
 return finding.events.map(i=>{const e=events.find(row=>row.index===i);return e?`${e.at} · ${e.product_id||e.kind}`:`Ereignis ${i}: nicht dokumentiert`;}).join(' / ');
}
export function reviewComparison(review,level=2){
 const c=review?.screening_comparison;
 if(!c)return 'Historischer Bewertungsstand: Vergleich nicht dokumentiert.';
 const l=levelIndex(level);
 const labels={hard:'Verbindlich',evidence:'Quellenbezogen',unknown:'Ungeklärt',preference:'Nachrangig'};
 const counts=values=>Object.entries(labels).map(([k,v])=>`${v}: ${values[k]??0}`).join(' · ');
 return `${['Frühere Prüfung / neue Prüfung','Gespeicherte / aktuelle Regelprüfung','Vergleich der Screening-Revisionen'][l]}: ${c.saved_rule_version} → ${c.current_rule_version} · ${counts(c.saved_counts)} → ${counts(c.current_counts)} · ${c.nominal_totals_changed?'Nominale Mengen verändert':c.nominal_events_changed?'Nominale Einzelereignisse verändert':'Nominale Mengen unverändert'} · keine medizinische Freigabe`;
}
export function reviewExplanation(review,level=2){
 const l=levelIndex(level);
 const warning='Nur künstliche Dokumentation · keine medizinische Freigabe · keine verifizierte ärztliche Bestätigung';
 if(!review)return `${['Noch keine Test-Bewertung','Keine aktuelle Bewertungsrevision','Keine revisionsgebundene Test-Bewertung'][l]} · ${warning}`;
 const decisions={medical_unreviewed:'Medizinisch ungeprüft',not_evaluable:'Nicht ausreichend bewertbar',rejected:'Abgelehnt (Test)',simulated_physician_confirmation:'Fiktive ärztliche Bestätigung (Test)'};
 const math=review.mathematical_status==='candidate_in_limited_search'?['Rechnerischer Kandidat im geprüften Suchraum','Mathematischer Kandidat im begrenzten Suchraum','Kandidat im begrenzten diskreten Suchraum'][l]:review.mathematical_status==='screened_only'?['Rechnerisch geprüft, nicht optimiert','Ereignisprüfung ohne Optimierungsnachweis','Regelprüfung ohne Optimierungsnachweis'][l]:'Rechnerischer Konflikt oder ungeklärter Rechenstatus';
 const science=['Nur teilweise geprüft','Wissenschaftliche Konfliktprüfung unvollständig','Partielle evidenzbasierte Regelprüfung'][l];
 return `${decisions[review.decision]||'Nicht ausreichend bewertbar'} · ${math} · ${science} · Revision ${review.subject_revision}${review.variant==null?' · Einzelplan':' · Variante '+(Number(review.variant)+1)} · ${review.source_ref} · ${review.documented_on} · ${review.reason} · ${warning}`;
}

// Older saved results may not contain the new counters. Do not infer zero.
export function searchSummary(r){
 const count=r.variants.length;
 const base=`${count} Varianten`;
 const fields=[r.combined_candidates,r.combined_checked,r.combined_pruned];
 if(!fields.every(x=>Number.isSafeInteger(x)&&x>=0)||fields[1]+fields[2]!==fields[0]){
  return Number.isSafeInteger(r.searched)?`${base} · ${r.searched} Kandidatenprüfungen (historischer Stand)`:`${base} · Suchumfang nicht dokumentiert`;
 }
 const tail=Number.isSafeInteger(r.combined_tail_pruned)&&r.combined_tail_pruned>=0&&r.combined_tail_pruned<=fields[2]?` (davon ${r.combined_tail_pruned} im verbleibenden Suchraum)`:'';
 return `${base} · ${fields[0]} Kombinationen · ${fields[1]} vollständig geprüft · ${fields[2]} rangbasiert ausgeschlossen${tail} · Begrenzter Suchraum, keine medizinische Freigabe`;
}

// A preview is an informational screening, never a medical approval.
export function reviewPreflightLines(result,level=2){
 const l=levelIndex(level);
 const labels={no_medication:['Kein Medikament eingetragen','Kein Medikamentenereignis','Fehlendes Medikationsereignis'],nominal_totals_changed:['Wirkstoffmengen haben sich verändert','Nominale Wirkstoffsummen verändert','Abweichende nominale Wirkstoffsummen'],nominal_events_changed:['Einzelne Wirkstoffmengen verändert','Nominale Medikationsereignisse verändert','Abweichende nominale Einzelereignisse']};
 const lines=[`${['Frühere / neue Prüfung','Gespeicherte / aktuelle Regelprüfung','Screening-Revisionen'][l]}: ${result.saved_rule_version} → ${result.current_rule_version}`];
 for(const b of result.blockers){
  const stage={saved:'Frühere Prüfung',current:'Aktuelle Prüfung',comparison:'Vergleich'}[b.stage]||'Prüfung';
  if(b.code==='screening_conflict'){const info=conflictPresentation(b.finding,level);lines.push([stage,info.finding,reviewFindingEvents(b.finding,b.stage==='saved'?result.saved_events:result.current_events),info.source,info.conditions].filter(Boolean).join(' · '));}
  else lines.push(`${stage}: ${labels[b.code]?.[l]||'Unbekannte Sperrbedingung'}`);
 }
 lines.push(result.simulated_confirmation_allowed?'Keine Sperre für fiktive Testdokumentation in dieser Prüfung gefunden.':'Fiktive Bestätigung gesperrt; ungeprüfte oder abgelehnte Testbewertung weiterhin dokumentierbar.');
 lines.push('Für Speicherung erforderlich: TEST-Quellenbeleg, Dokumentdatum und Begründung.');
 lines.push('Keine medizinische Freigabe, keine verifizierte ärztliche Bestätigung, keine Prognosefreigabe.');
 return lines;
}

// An explicit completed screening with no findings differs from no screening.
export function renderScreening(root,result,level=2){
 root.replaceChildren();if(!result)return;
 const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;root.append(el);};
 add('h3',wording(level,'Prüfhinweise zum Testplan','Konfliktprüfung des Testplans','Regelbasierte Screening-Befunde des Testplans'));
 if(result.rule_version)add('p','Prüfkatalog: '+result.rule_version);
 if(!Array.isArray(result.conflicts))add('p','Prüfbefunde nicht dokumentiert.');
 else if(!result.conflicts.length)add('p','Keine Befunde in dieser Prüfung dokumentiert – keine Aussage zur medizinischen Sicherheit.');
 else for(const c of result.conflicts){const info=conflictPresentation(c,level);add('p',[info.finding,reviewFindingEvents(c,result.events),info.source,info.conditions].filter(Boolean).join(' · '));}
 add('p','Keine medizinische Freigabe.');
}
