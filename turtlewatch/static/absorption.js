import {sharedCursor,cursorNotice} from "./cursor.js";
import {advance,pointAt} from './timeline.js';
import {observeModelDependencies,fetchModelWorkspace,modelContextCurrent,createLatestTaskQueue} from './model_dependencies.js';
export function absorptionUI(api){
 const $=id=>document.getElementById(id);let data=null,t=0,frame=null,last=null,kind=null,followId=null;const requests=createLatestTaskQueue();
 function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;last=null;}
 function clear(){requests.cancel();stop();data=null;kind=null;sharedCursor.setAnchor('pk',null);sharedCursor.refresh();$('pk-chart').replaceChildren();$('pk-values').textContent='';$('pk-status').textContent='';$('pk-variant').disabled=false;}
 function disarm(){followId=null;$('pk-auto').checked=false;}
 function render(){if(!data)return;const drug=$('pk-drug').value,p=pointAt(data.points,t),end=data.points.at(-1).hour,svg=$('pk-chart');$('pk-time').value=t;const v=p[drug];$('pk-values').textContent=`Modellzeit ${t.toFixed(2)} h · Raster ${p.hour.toFixed(2)} h · Tablette ${v.pill.toFixed(3)} · Darm ${v.gut.toFixed(3)} · kumulativ aufgenommen ${v.absorbed.toFixed(3)} · Verlust ${v.loss.toFixed(3)} · Summe ${v.input.toFixed(3)} nominale µg`;svg.replaceChildren();const max=Math.max(1,...data.points.map(p=>p[drug].input));function add(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);}for(const [key,color] of [['pill','#64748b'],['gut','#3977c4'],['absorbed','#0d9488'],['loss','#d97706']])add('polyline',{points:data.points.map(p=>`${10+320*p.hour/end},${140-125*p[drug][key]/max}`).join(' '),fill:'none',stroke:color,'stroke-width':2});add('line',{x1:10+320*p.hour/end,x2:10+320*p.hour/end,y1:5,y2:145,stroke:'currentColor'});}
 function tick(now){if(frame===null)return;if(last!==null)t=advance(t,(now-last)/1000,Number($('pk-speed').value),Number($('pk-dir').value),data.points.at(-1).hour);last=now;render();sharedCursor.seek("pk",t);if((t===0&&$('pk-dir').value==='-1')||(t===data.points.at(-1).hour&&$('pk-dir').value==='1')){stop();return;}frame=requestAnimationFrame(tick);}
 sharedCursor.register("pk",{end:()=>data?.points.at(-1).hour,status:cursorNotice("pk"),pause:stop,seek:hour=>{if(data){t=Math.min(data.points.at(-1).hour,hour);render();}}});
 function compute(plan){
  clear();kind=plan?'plan':'impulse';
  const requestedVariant=Number($('pk-variant').value),drug=$('pk-drug').value;
  $('pk-status').textContent=plan?'Gespeicherte Testrevision wird berechnet …':'Künstlicher Einheitsimpuls wird berechnet …';
  return requests.submit(async current=>{
   try{
    if(!$('sim-toggle').checked)throw Error('Simulator einschalten');
    let r,context=null,variant=null;
    if(plan){
     const w=await fetchModelWorkspace(api);if(!current())return;
     context={id:w.id,revision:w.current.revision};const p=w.current.payload.planning;
     if(p&&p.selected===null)throw Error('Keine gespeicherte Planungsvariante ausgewählt');
     variant=p?p.selected:requestedVariant;
     if(!Number.isInteger(variant)||variant<0)throw Error('Optimierervariante auswählen');
     $('pk-variant').disabled=Boolean(p);
     r=await api(`research/oral-absorption/${encodeURIComponent(context.id)}/${context.revision}`,{synthetic:true,variant});
     if(!current())return;
     if(!modelContextCurrent(context)||r.context?.workspace_id!==context.id||r.context?.revision!==context.revision||r.context?.variant!==variant)throw Error('Abweichender Modellkontext – gespeicherten Stand neu laden');
    }else{
     r=await api('research/oral-absorption',{synthetic:true,duration:24,events:[{hour:0,amount:1,ingredient:drug}]});
     if(!current())return;
    }
    if(!$('sim-toggle').checked)return;
    if(r.synthetic!==true||r.clinical_ready!==false||r.forecast!==null||!r.points?.length)throw Error('Abweichender Forschungsmodellstatus');
    data=r;sharedCursor.setAnchor('pk',r.context?.start_utc??null);t=Math.min(r.points.at(-1).hour,sharedCursor.position('pk'));$('pk-time').max=r.points.at(-1).hour;render();sharedCursor.refresh();
    $('pk-status').textContent=plan?`Gespeicherte Testrevision ${context.revision} · Variante ${variant+1} · ${r.context.start_utc?'UTC-Zeitanker '+r.context.start_utc:'technische Tagesgrenzen'} · keine Entwurfsdaten.`:'Künstlicher Einheitsimpuls (1 nominales µg).';
   }catch(e){if(current()){clear();kind=plan?'plan':'impulse';$('pk-status').textContent=e.message;}}
  });
 }
 $('pk-calc').onclick=()=>{disarm();return compute(false);};$('pk-plan').onclick=()=>compute(true);
 $('pk-auto').onchange=()=>{
  if(!$('pk-auto').checked){disarm();if(!data&&kind==='plan'){clear();$('pk-status').textContent='Automatik beendet – manuelle Berechnung möglich.';}return;}
  if(!$('sim-toggle').checked||!$('sim-workspace').value){disarm();$('pk-status').textContent='Simulator einschalten und Testszenario auswählen.';return;}
  followId=$('sim-workspace').value;return compute(true);
 };
 $('pk-variant').onchange=()=>{if(kind!=='plan')return;if(followId===$('sim-workspace').value&&$('pk-auto').checked)return compute(true);clear();$('pk-status').textContent='Variante geändert – erneut berechnen.';};
 $('pk-drug').onchange=render;$('pk-play').onclick=()=>{if(!data||frame!==null||!$('sim-toggle').checked)return;if(t===data.points.at(-1).hour&&$('pk-dir').value==='1')t=0;if(t===0&&$('pk-dir').value==='-1')t=data.points.at(-1).hour;sharedCursor.claim("pk");render();sharedCursor.seek("pk",t);frame=requestAnimationFrame(tick);};$('pk-pause').onclick=()=>sharedCursor.pause('pk');$('pk-stop').onclick=()=>{sharedCursor.pause('pk');t=0;render();sharedCursor.seek('pk',t);};$('pk-time').oninput=()=>{sharedCursor.pause('pk');t=Number($('pk-time').value);render();sharedCursor.seek('pk',t);};observeModelDependencies(change=>{
  if(change.kind!=='revision'){disarm();clear();return;}
  if(kind==='impulse')return; // independent of the stored medication plan
  if(followId===change.id&&$('pk-auto').checked){compute(true);return;}
  if(kind==='plan'){clear();$('pk-status').textContent='Gespeicherte Revision geändert – erneut berechnen.';}
 });document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',stop));
}
