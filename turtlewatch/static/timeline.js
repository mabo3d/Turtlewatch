import {sharedCursor,cursorNotice} from "./cursor.js";
import {observeModelDependencies,fetchModelWorkspace,modelContextCurrent,createLatestTaskQueue} from "./model_dependencies.js";
export function advance(t,elapsed,speed,direction,end){return Math.max(0,Math.min(end,t+elapsed*speed*direction));}
export function pointAt(points,t){let i=0;while(i+1<points.length&&points[i+1].hour<=t)i++;return points[i];}
export function timelineUI(api){
 const $=id=>document.getElementById(id);let data=null,t=0,running=false,last=null,frame=null,seq=0;
 function stop(){running=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;last=null;}
 function render(){if(!data)return;const p=pointAt(data.points,t);$('tl-time').value=t;$('tl-values').textContent=`Modellzeit ${t.toFixed(2)} h · Rasterpunkt ${p.hour.toFixed(2)} h · Zustand ${p.state.toFixed(4)} · verzögerte Antwort ${p.response.toFixed(4)} · Impuls ${p.input.toFixed(2)} (dimensionslos)`;const svg=$('tl-chart');svg.replaceChildren();const max=Math.max(1,...data.points.map(p=>Math.max(p.state,p.response)));const add=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);};for(const [key,color] of [['state','#287a68'],['response','#4979bb']])add('polyline',{points:data.points.map(p=>`${10+320*p.hour/data.assumptions.duration},${140-125*p[key]/max}`).join(' '),fill:'none',stroke:color,'stroke-width':2});add('line',{x1:10+320*p.hour/data.assumptions.duration,x2:10+320*p.hour/data.assumptions.duration,y1:5,y2:145,stroke:'currentColor'});$('tl-network').textContent=`Lernnetz: Impuls ${p.input.toFixed(2)} → Zustand ${p.state.toFixed(4)} → Antwort ${p.response.toFixed(4)}. Kein medizinisches Wirkungsnetz.`;}
 function tick(now){if(!running)return;if(last!==null)t=advance(t,(now-last)/1000,Number($('tl-speed').value),Number($('tl-direction').value),data.assumptions.duration);last=now;render();sharedCursor.seek("tl",t);if((Number($('tl-direction').value)===-1&&t===0)||(Number($('tl-direction').value)===1&&t===data.assumptions.duration)){stop();return;}frame=requestAnimationFrame(tick);}
 sharedCursor.register("tl",{end:()=>data?.assumptions.duration,status:cursorNotice("tl"),pause:stop,seek:hour=>{if(data){t=Math.min(data.assumptions.duration,hour);render();}}});
 async function compute(){stop();data=null;sharedCursor.refresh();$('tl-values').textContent='Berechnung …';$('tl-chart').replaceChildren();$('tl-network').textContent='';const g=++seq;try{const duration=Number($('tl-duration').value),period=Number($('tl-interval').value);if(!Number.isFinite(period)||period<=0||duration/period>999)throw Error('Ungültiges Impulsintervall');const pulses=[];for(let h=0;h<=duration;h+=period)pulses.push({hour:h,amount:Number($('tl-amount').value)});const result=await api('timeline/learn',{synthetic:true,duration,step:Number($('tl-step').value),half_life:Number($('tl-half').value),effect_tau:Number($('tl-tau').value),delay:Number($('tl-delay').value),pulses});if(g!==seq||!$('sim-toggle').checked)return;data=result;t=Math.min(duration,sharedCursor.position('tl'));$('tl-time').max=duration;render();sharedCursor.refresh();}catch(e){if(g===seq)$('tl-values').textContent=e.message;}}
 $('tl-play').onclick=()=>{if(!data||running||!$('sim-toggle').checked)return;const dir=Number($('tl-direction').value);if(dir===1&&t===data.assumptions.duration)t=0;if(dir===-1&&t===0)t=data.assumptions.duration;running=true;last=null;sharedCursor.claim("tl");render();sharedCursor.seek("tl",t);frame=requestAnimationFrame(tick);};$('tl-pause').onclick=()=>sharedCursor.pause('tl');$('tl-stop').onclick=()=>{sharedCursor.pause('tl');t=0;render();sharedCursor.seek('tl',t);};$('tl-time').oninput=()=>{sharedCursor.pause('tl');t=Number($('tl-time').value);render();sharedCursor.seek('tl',t);};$('tl-calc').onclick=compute;for(const id of ['duration','interval','amount','step','half','tau','delay'])$('tl-'+id).onchange=compute;
 // Independent dimensionless learning curves are not medication projections.
 document.addEventListener('tw-scenario-mode',()=>{if(!$('sim-toggle').checked){stop();seq++;data=null;sharedCursor.refresh();$('tl-values').textContent='';$('tl-chart').replaceChildren();$('tl-network').textContent='';}});
 document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',stop));
 const eventsQueue=createLatestTaskQueue();let followId=null,hasEventRequest=false;
 function clearEvents(){eventsQueue.cancel();hasEventRequest=false;$('tl-event-data').textContent='';}
 function loadEvents(){
  clearEvents();hasEventRequest=true;const out=$('tl-event-data');out.textContent='Gespeicherte Testereignisse werden geladen …';
  return eventsQueue.submit(async current=>{
   try{const w=await fetchModelWorkspace(api);if(!current())return;const c={id:w.id,revision:w.current.revision};
    const r=await api(`timeline/workspaces/${encodeURIComponent(c.id)}/${c.revision}/events`);if(!current())return;
    if(!modelContextCurrent(c)||r.workspace_id!==c.id||r.revision!==c.revision||r.clinical_ready!==false||r.forecast!==null)throw Error('Abweichender Ereigniskontext – neu laden');
    out.textContent=JSON.stringify(r,null,2);
   }catch(e){if(current())out.textContent=e.message;}
  });
 }
 $('tl-events').onclick=loadEvents;
 $('tl-auto-events').onchange=()=>{
  if(!$('tl-auto-events').checked){followId=null;eventsQueue.cancel();if(hasEventRequest&&$('tl-event-data').textContent.startsWith('Gespeicherte Testereignisse werden'))clearEvents();return;}
  if(!$('sim-toggle').checked||!$('sim-workspace').value){$('tl-auto-events').checked=false;$('tl-event-data').textContent='Simulator einschalten und Testszenario auswählen.';return;}
  followId=$('sim-workspace').value;return loadEvents();
 };
 observeModelDependencies(change=>{
  if(change.kind!=='revision'){followId=null;$('tl-auto-events').checked=false;clearEvents();return;}
  if(followId===change.id&&$('tl-auto-events').checked){loadEvents();return;}
  if(hasEventRequest){clearEvents();$('tl-event-data').textContent='Gespeicherte Revision geändert – Ereignisse neu laden.';}
 });
 return stop;
}
