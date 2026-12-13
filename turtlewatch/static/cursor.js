// Presentation-only time bus. Dated and undated model runs never masquerade as synchronized.
const HOUR_MS=3600000;
export function createCursor(onPosition=()=>{}){
 let enabled=true,hour=0,absolute=null;const clients=new Map(),anchors=new Map();
 function pauseAll(){for(const c of clients.values())c.pause();}
 function positionFor(id){if(!enabled)return 0;const anchor=anchors.get(id);return absolute===null?(anchor===undefined?hour:0):(anchor===undefined?0:Math.max(0,(absolute-anchor)/HOUR_MS));}
 function statusFor(id){
  const client=clients.get(id),end=client?.end?.();
  if(!Number.isFinite(end)||end<0)return {state:'unavailable'};
  if(!enabled)return {state:'independent'};
  const anchor=anchors.get(id);
  if((absolute===null)!==(anchor===undefined))return {state:'different-clock'};
  const requested=absolute===null?hour:(absolute-anchor)/HOUR_MS;
  const shown=Math.max(0,Math.min(end,requested));
  return {state:requested<0?'before':requested>end?'after':'in-range',requested,shown,end};
 }
 function notify(){onPosition(hour,enabled,absolute);for(const [id,c] of clients)c.status?.(statusFor(id));}
 function reset(){pauseAll();hour=0;absolute=null;if(enabled)for(const c of clients.values())c.seek(0);notify();}
 return {
  register(id,client){if(clients.has(id))throw Error('Doppelter Zeitcursor-Teilnehmer');clients.set(id,client);client.status?.(statusFor(id));},
  setAnchor(id,start){if(!clients.has(id))throw Error('Unbekannter Zeitcursor-Teilnehmer');if(start===null){anchors.delete(id);return;}if(typeof start!=='string'||!/(Z|[+-]\d{2}:\d{2})$/.test(start)||!Number.isFinite(Date.parse(start)))throw Error('Zeitanker mit UTC-Offset erforderlich');anchors.set(id,Date.parse(start));},
  status:statusFor,
  refresh:notify,
  enabled:()=>enabled,
  position:(id)=>id===undefined?(enabled?hour:0):positionFor(id),
  absolute:()=>enabled&&absolute!==null?new Date(absolute).toISOString():null,
  setEnabled(value){enabled=Boolean(value);reset();},
  claim(id){if(enabled)for(const [key,c] of clients)if(key!==id)c.pause();},
  pause(id){if(enabled)pauseAll();else clients.get(id)?.pause();},
  seek(id,value){if(!enabled||!Number.isFinite(value)||value<0)return;const anchor=anchors.get(id);const next=anchor===undefined?null:anchor+value*HOUR_MS;if(next!==null&&!Number.isFinite(new Date(next).getTime()))return;hour=value;absolute=next;for(const [key,c] of clients){if(key===id)continue;const other=anchors.get(key);if((anchor===undefined)!==(other===undefined))continue;c.seek(positionFor(key));}notify();},
  reset
 };
}
export const sharedCursor=createCursor((hour,enabled,absolute)=>{const out=globalThis.document?.getElementById('shared-clock-value');if(out)out.textContent=!enabled?'Unabhängige Zeitachsen':absolute!==null?`Gemeinsame Kalenderzeit: ${new Date(absolute).toISOString()} · nur Modelle mit Zeitanker`:`Gemeinsame relative Modellzeit: ${hour.toFixed(2)} h · nur Modelle ohne Zeitanker`;});

// A separate notice preserves the existing model controls and identifies boundary values.
export function cursorNotice(id){
 const input=globalThis.document?.getElementById(`${id}-time`);
 if(!input)return ()=>{};
 const out=document.createElement('p');out.className='cursor-notice';out.id=`${id}-cursor-notice`;
 out.hidden=true;input.insertAdjacentElement('afterend',out);
 return ({state,requested,shown})=>{
  const messages={before:()=>`Gemeinsame Zeit ${requested.toFixed(2)} h liegt vor Modellbeginn. Angezeigter Randwert: ${shown.toFixed(2)} h; keine Berechnung für den gewählten Zeitpunkt.`,after:()=>`Gemeinsame Zeit ${requested.toFixed(2)} h liegt nach Modellende. Angezeigter Randwert: ${shown.toFixed(2)} h; keine Berechnung für den gewählten Zeitpunkt.`, 'different-clock':()=> 'Nicht synchronisiert: Kalenderzeit und relative Modellzeit sind nicht vergleichbar.'};
  const message=messages[state]?.()??'';out.hidden=!message;if(out.textContent!==message)out.textContent=message;
 };
}
