// Presentation-only relative time bus. It never writes model inputs or runs a solver.
export function createCursor(onPosition=()=>{}){
 let enabled=true,hour=0;const clients=new Map();
 function pauseAll(){for(const c of clients.values())c.pause();}
 return {
  register(id,client){if(clients.has(id))throw Error('Doppelter Zeitcursor-Teilnehmer');clients.set(id,client);},
  enabled:()=>enabled,
  position:()=>enabled?hour:0,
  setEnabled(value){pauseAll();enabled=Boolean(value);hour=0;if(enabled)for(const c of clients.values())c.seek(0);onPosition(hour,enabled);},
  claim(id){if(enabled)for(const [key,c] of clients)if(key!==id)c.pause();},
  pause(id){if(enabled)pauseAll();else clients.get(id)?.pause();},
  seek(id,value){if(!enabled||!Number.isFinite(value)||value<0)return;hour=value;for(const [key,c] of clients)if(key!==id)c.seek(hour);onPosition(hour,enabled);},
  reset(){pauseAll();hour=0;if(enabled)for(const c of clients.values())c.seek(0);onPosition(hour,enabled);}
 };
}
export const sharedCursor=createCursor((hour,enabled)=>{const out=globalThis.document?.getElementById('shared-clock-value');if(out)out.textContent=enabled?`Gemeinsame Modellzeit: ${hour.toFixed(2)} h (kürzere Läufe enden an ihrem Endpunkt)`:'Unabhängige Zeitachsen';});
