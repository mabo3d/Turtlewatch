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
export function renderCalendar(root,events,conflicts=[]){
 root.replaceChildren();const bad=new Set(conflicts.flatMap(c=>c.events));
 for(const {day,items} of calendarRows(events)){
  const section=document.createElement('section'),title=document.createElement('h4');title.textContent=day;section.append(title);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 360 ${32+items.length*22}`);svg.setAttribute('width','100%');svg.setAttribute('aria-label',`Tageszeitachse ${day}`);
  function add(tag,attrs,label){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(label)n.textContent=label;svg.append(n);return n;}
  for(let h=0;h<=24;h+=6){const x=18+324*h/24;add('line',{x1:x,x2:x,y1:16,y2:24+items.length*22,stroke:'currentColor','stroke-opacity':'.25'});add('text',{x,y:12,'text-anchor':'middle',fill:'currentColor','font-size':10},String(h));}
  items.forEach((e,i)=>{const x=18+324*e.minute/1440,y=28+i*22;const mark=add('circle',{cx:x,cy:y,r:5,fill:bad.has(e.index)?'#c2410c':'#287a68'});const tip=document.createElementNS(svg.namespaceURI,'title');tip.textContent=`${e.at} ${e.kind} ${e.product_id||''}`;mark.append(tip);add('text',{x:x>180?x-8:x+8,y:y+4,'text-anchor':x>180?'end':'start',fill:'currentColor','font-size':10},`${e.at.slice(11,16)} ${e.kind}${bad.has(e.index)?' !':''}`);});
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
export function scheduleInput(mode, hours, text){
 if(mode==='automatic'){const values=[...new Set(hours)].sort((a,b)=>a-b);if(values.length>8||values.some(h=>!Number.isInteger(h)||h<0||h>23))throw Error('Maximal acht gültige Stunden');return {schedules:[],automatic_hours:values};}
 return {schedules:text.trim().split(/\n/).filter(Boolean).map(s=>s.trim().split(/\s+/)),automatic_hours:[]};
}
export function variantSummary(v){return {amounts:v.nominal_totals_ug||{},events:(v.events||[]).filter(e=>e.kind==='medication').length,times:new Set((v.events||[]).filter(e=>e.kind==='medication').map(e=>e.utc)).size,conflicts:(v.conflicts||[]).length,consumption:v.consumption_half_units||{}};}

// Presentation only: keep numerical results and safety classification identical across levels.
export function variantExplanation(v,level=2){
 const s=variantSummary(v), n=s.conflicts;
 const words={1:`${s.times} Einnahmezeitpunkte · ${n} Prüfhinweise`,2:`${s.times} Einnahmezeitpunkte · ${n} Konflikte/Hinweise`,3:`${s.times} distinkte UTC-Einnahmezeitpunkte · ${n} regelbasierte Befunde`};
 return `${(words[level]||words[2])} · keine medizinische Freigabe`;
}
