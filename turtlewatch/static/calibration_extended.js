import {observeModelDependencies,fetchModelWorkspace,modelContextCurrent} from './model_dependencies.js';
// Presentation-only views for AP108; all numerical research calculations run on the server.
import {sharedCursor,cursorNotice} from './cursor.js';

export function sampleIndex(times,hour){
 let lo=0,hi=times.length-1;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(times[mid]<=hour)lo=mid;else hi=mid-1;}
 return lo;
}
const $=id=>document.getElementById(id);
const number=v=>Number(v).toLocaleString('de-DE',{maximumFractionDigits:5});
function svgElement(svg,tag,attributes,label){
 const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attributes))e.setAttribute(k,String(v));
 if(label!==undefined)e.textContent=label;svg.append(e);return e;
}
function chart(svg,view){
 const {times,values,labels,observed,trainCount,lower,upper,endpoint}=view;
 const end=times.at(-1),scaleX=t=>15+310*t/end;
 svg.replaceChildren();svg.setAttribute('viewBox',`0 0 340 ${labels.length*108+16}`);
 const cursors=[],markers=[],scales=[];
 labels.forEach((name,k)=>{
  const top=k*108,max=Math.max(1e-12,...values.map(v=>v[k]),...(observed||[]).map(v=>v[k]),...(upper||[]).map(v=>v[k]),endpoint?.[k]||0)*1.1;
  const y=v=>top+90-65*v/max;scales.push(y);
  svgElement(svg,'text',{x:5,y:top+12,'font-size':11,fill:'currentColor'},`${name} · 0–${max.toPrecision(4)}`);
  svgElement(svg,'path',{d:`M15 ${top+20}V${top+90}H325`,stroke:'currentColor',fill:'none','stroke-opacity':.4});
  if(lower&&upper){const polygon=[...upper.map((p,j)=>`${scaleX(times[j])},${y(p[k])}`),...lower.map((p,j)=>`${scaleX(times[j])},${y(p[k])}`).reverse()].join(' ');svgElement(svg,'polygon',{points:polygon,fill:'#3977c4',opacity:.14});}
  svgElement(svg,'polyline',{points:values.map((p,j)=>`${scaleX(times[j])},${y(p[k])}`).join(' '),stroke:'#3977c4',fill:'none','stroke-width':1.5});
  if(observed){observed.forEach((p,j)=>svgElement(svg,'circle',{cx:scaleX(times[j]),cy:y(p[k]),r:3,fill:j<trainCount?'#64748b':'#d97706'}));const split=scaleX((times[trainCount-1]+times[trainCount])/2);svgElement(svg,'line',{x1:split,x2:split,y1:top+20,y2:top+90,stroke:'#888','stroke-dasharray':'3 3'});}
  if(endpoint)svgElement(svg,'circle',{cx:scaleX(end),cy:y(endpoint[k]),r:4,stroke:'#d97706',fill:'none','stroke-width':1.5});
  cursors.push(svgElement(svg,'line',{x1:15,x2:15,y1:top+20,y2:top+90,stroke:'currentColor','stroke-dasharray':'3 2'}));
  markers.push(svgElement(svg,'circle',{cx:15,cy:y(values[0][k]),r:3,fill:'#3977c4',stroke:'white'}));
 });
 svgElement(svg,'text',{x:15,y:labels.length*108+5,fill:'currentColor','font-size':9},'0 h');svgElement(svg,'text',{x:325,y:labels.length*108+5,'text-anchor':'end',fill:'currentColor','font-size':9},`${end} h`);
 return hour=>{const h=Math.max(0,Math.min(end,hour)),i=sampleIndex(times,h);cursors.forEach((c,k)=>{c.setAttribute('x1',scaleX(h));c.setAttribute('x2',scaleX(h));markers[k].setAttribute('cx',scaleX(times[i]));markers[k].setAttribute('cy',scales[k](values[i][k]));});return i;};
}
function drawGrid(d){
 const svg=$('cal-grid');svg.replaceChildren();const g=d.domain_search,axis=g.grid_axis,step=22,originX=45,originY=12;
 for(const row of g.grid){const ix=axis.indexOf(row.r4),iy=axis.indexOf(row.r3),delta=Math.max(0,row.chi_square-d.chi_square),accepted=delta<=g.joint_lr_threshold;
  const box=svgElement(svg,'rect',{x:originX+ix*step,y:originY+(axis.length-1-iy)*step,width:step,height:step,fill:'#3977c4','fill-opacity':.06+.8*Math.exp(-delta/15),stroke:accepted?'#d97706':'#888','stroke-width':accepted?1.5:.25});
  svgElement(box,'title',{},`r4=${row.r4.toFixed(2)}, r3=${row.r3.toFixed(2)}, Δχ²=${delta.toFixed(3)}`);
 }
 const cx=originX+step/2+(d.estimated[0]-.5)/.05*step,cy=originY+step/2+(1-d.estimated[1])/.05*step;
 svgElement(svg,'circle',{cx,cy,r:4.5,stroke:'#111',fill:'white','stroke-width':1.4});
 svgElement(svg,'text',{x:originX,y:267,fill:'currentColor','font-size':10},'0,5');svgElement(svg,'text',{x:originX+10*step,y:267,fill:'currentColor','font-size':10},'1,0');svgElement(svg,'text',{x:170,y:282,'text-anchor':'middle',fill:'currentColor','font-size':10},'T4-Sekretionsfaktor');
 svgElement(svg,'text',{x:28,y:originY+11,fill:'currentColor','font-size':10,'text-anchor':'end'},'1,0');svgElement(svg,'text',{x:28,y:originY+10*step+11,fill:'currentColor','font-size':10,'text-anchor':'end'},'0,5');svgElement(svg,'text',{x:10,y:145,transform:'rotate(-90 10 145)',fill:'currentColor','font-size':10},'T3-Faktor');
}
function describeAudit(a){
 return `${a.products.map(p=>`${p.product_id}: ${p.chemical_form}, ${p.nominal_ug} µg nominal, ${number(p.calculated_free_ug_per_tablet)} µg chemisch, Quelle gerundet ${p.equivalent_ug} µg`).join('\n')}\nWochensumme: ${number(a.nominal_weekly_ug)} µg Salz; ${number(a.chemical_free_weekly_ug)} µg chemisches Hormonäquivalent; ${number(a.molar_weekly_umol)} µmol.\n${a.limitations.join('\n')}`;
}

export function calibrationUI(api){
 async function context(){const w=await fetchModelWorkspace(api);return {workspace_id:w.id,revision:w.current.revision};}
 const current=c=>modelContextCurrent({id:c.workspace_id,revision:c.revision});
 const panels=[
 {id:'cal',model:'thyrosim-unscaled-calibration/2',route:'calibration-runs',request:()=>({}),view:d=>({times:d.hours,values:d.estimate,labels:d.analytes,observed:d.observed,trainCount:d.train_count,lower:d.uncertainty?.prediction_lower,upper:d.uncertainty?.prediction_upper}),summary:d=>{
  drawGrid(d);const ci=d.uncertainty?.parameter_intervals?.map(x=>x.map(number).join('–')).join(' / ')||'Unterdrückt';
  return `Künstliche Vorgabe: ${d.truth.map(number).join(' / ')}; Schätzung: ${d.estimated.map(number).join(' / ')}. Lokale nominale 95-%-Parameterintervalle: ${ci}.\nRang ${d.local_rank}; Kondition ${number(d.condition)}; Singulärwerte ${d.singular_values.map(number).join(' / ')}; χ²=${number(d.chi_square)}, Freiheitsgrade ${d.dof}; approximativer p-Wert ${number(d.approx_gof_p_value)}. ${d.misfit_warning?'Warnung: Residuen relativ zur angenommenen künstlichen Fehlerstreuung auffällig. ':''}Holdout-Log-RMSE ${number(d.holdout_rmse_log)}.\n5 Startpunkte, 121 Rasterpunkte, ${d.domain_search.grid_joint_region.length} Rasterpunkte innerhalb der nominalen gemeinsamen LR-Grenze. Keine globale Identifizierbarkeitsgarantie.`;
 },restore:()=>{},clear:()=> $('cal-grid').replaceChildren()},
 {id:'ref',model:'pthyrosim-notebook-coordinate-research/1',route:'notebook-reference-runs',request:()=>({case:$('ref-case').value,rtf:Number($('ref-rtf').value)}),view:d=>({times:d.points.map(p=>p.hour),values:d.points.map(p=>p.values),labels:d.analytes.map((n,i)=>`${n} (${d.units[i]})`),endpoint:d.stored_notebook_endpoint}),summary:d=>`${d.matches_rounding?'Übereinstimmung innerhalb der Notebook-Rundung.':'Abweichung zur gespeicherten Notebook-Rundung – nicht als validiert werten.'}\nReferenz / berechnet: ${d.analytes.map((n,i)=>`${n}: ${number(d.stored_notebook_endpoint[i])} / ${number(d.computed_endpoint[i])} ${d.units[i]}`).join('; ')}.\nPlasmavolumen ${number(d.profile.scaled_plasma_l)} L; TSH-Verteilungsvolumen ${number(d.profile.tsh_volume_l)} L; Skalierungsfaktor ${number(d.profile.ratio)}. Maximale Bilanzabweichung ${d.max_balance_error_umol.toExponential(3)} µmol. Gewebekoordinaten mathematisch umgedeutet; keine klinische Validierung.`,restore:d=>{$('ref-case').value=d.assumptions.case;$('ref-rtf').value=String(d.rtf);},controls:['ref-case','ref-rtf']},
 {id:'chem',model:'thyrosim-unscaled-plan-research/1',route:'equivalence-systemic-runs',pathInPost:true,request:()=>({variant:Number($('chem-variant').value),confirm_chemical_assumptions:$('chem-confirm').checked}),view:d=>({times:d.points.map(p=>p.hour),values:d.points.map(p=>[p.tsh_model_output_mIU_L,p.free_t4_model_pmol_L,p.free_t3_model_pmol_L]),labels:['TSH Modell (mIU/L)','fT4 Modell (pmol/L)','fT3 Modell (pmol/L)']}),summary:d=>`${describeAudit(d.chemical_audit)}\nNumerische molare Bilanzabweichung ${d.diagnostics.max_balance_error_umol.toExponential(3)} µmol. Feste unskalierte Referenzphysiologie, keine persönlichen Prognosen.`,restore:d=>{$('chem-variant').value=String(d.assumptions.variant);$('chem-confirm').checked=false;},controls:['chem-variant'],clear:()=>{$('chem-audit-info').textContent='';$('chem-confirm').checked=false;}}
 ];
 for(const spec of panels){
  const id=spec.id;let data=null,view=null,seek=null,generation=0,busy=false;
  function clear(controls=true){generation++;data=null;view=null;seek=null;sharedCursor.refresh();$(`${id}-chart`).replaceChildren();$(`${id}-info`).textContent='';$(`${id}-detail`).textContent='';if(controls){$(`${id}-runs`).replaceChildren();spec.clear?.();}}
  function update(h){if(!data)return;const hour=Math.max(0,Math.min(view.times.at(-1),h)),i=seek(hour);$(`${id}-time`).value=hour;$(`${id}-info`).textContent=`Modellzeit ${number(hour)} h · Ausgabepunkt ${number(view.times[i])} h · ${view.labels.map((n,k)=>`${n}: ${number(view.values[i][k])}`).join(' · ')} · keine persönliche Prognose` ;}
  function adopt(d){data=d;view=spec.view(d);seek=chart($(`${id}-chart`),view);$(`${id}-time`).max=view.times.at(-1);$(`${id}-detail`).textContent=spec.summary(d);update(sharedCursor.position(id));sharedCursor.refresh();}
  sharedCursor.register(id,{end:()=>view?.times.at(-1),status:cursorNotice(id),pause:()=>{},seek:update});
  function setBusy(v){busy=v;for(const suffix of ['run','list','load'])$(`${id}-${suffix}`).disabled=v;}
  async function list(c,g,selected){const rows=await api(`research/${spec.route}/${c.workspace_id}/${c.revision}`);if(g!==generation)return;if(!current(c))throw Error('Szenariostand geändert – neu laden');$(`${id}-runs`).replaceChildren(...rows.map(r=>{const o=document.createElement('option');o.value=r.id;o.textContent=r.created_at+' · '+r.id.slice(0,8);return o;}));if(selected)$(`${id}-runs`).value=selected;}
  $(`${id}-run`).onclick=async()=>{if(busy)return;const options=spec.request();if(id==='chem'&&!options.confirm_chemical_assumptions){$('chem-info').textContent='Chemische Modellannahmen ausdrücklich bestätigen.';return;}clear(false);const g=generation;setBusy(true);try{const c=await context();if(g!==generation)return;const url=`research/${spec.route}`+(spec.pathInPost?`/${c.workspace_id}/${c.revision}`:'');const body=spec.pathInPost?{synthetic:true,...options}:{synthetic:true,...c,...options};const r=await api(url,body);if(g!==generation)return;if(!current(c)||r.result.model!==spec.model||r.result.assumptions.workspace_id!==c.workspace_id||r.result.assumptions.revision!==c.revision)throw Error('Abweichender Modellkontext');adopt(r.result);await list(c,g,r.id);}catch(e){if(g===generation)$(`${id}-info`).textContent=e.message;}finally{setBusy(false);}};
  $(`${id}-list`).onclick=async()=>{if(busy)return;const g=generation;setBusy(true);try{const c=await context();if(g===generation)await list(c,g);}catch(e){if(g===generation)$(`${id}-info`).textContent=e.message;}finally{setBusy(false);}};
  $(`${id}-load`).onclick=async()=>{if(busy)return;const selected=$(`${id}-runs`).value;if(!selected)return;clear(false);const g=generation;setBusy(true);try{const c=await context();const r=await api(`research/learning-runs/${selected}`),d=r.payload.result;if(g!==generation)return;if(!current(c)||d.model!==spec.model||d.assumptions.workspace_id!==c.workspace_id||d.assumptions.revision!==c.revision)throw Error('Abweichender Kontext');spec.restore(d);adopt(d);}catch(e){if(g===generation)$(`${id}-info`).textContent=e.message;}finally{setBusy(false);}};
  $(`${id}-time`).oninput=()=>{if(!data)return;const h=Number($(`${id}-time`).value);sharedCursor.pause(id);update(h);sharedCursor.seek(id,h);};
  for(const control of spec.controls||[])$(control).addEventListener('change',()=>clear(false));
  observeModelDependencies(change=>{clear();if(change.kind==='revision')$(`${id}-info`).textContent=`Testrevision ${change.revision} · ${id==='chem'?'Chemische Annahmen neu prüfen und bestätigen.':'Unabhängiger Referenzfall; manueller Forschungslauf.'}`;});
 }
 let auditGeneration=0;
 function invalidateAudit(){auditGeneration++;$('chem-audit-info').textContent='';$('chem-confirm').checked=false;}
 $('chem-variant').addEventListener('change',invalidateAudit);
 observeModelDependencies(invalidateAudit);
 $('chem-audit').onclick=async()=>{const g=++auditGeneration,variant=Number($('chem-variant').value);try{const c=await context();if(g!==auditGeneration)return;const a=await api(`research/equivalence-audit/${c.workspace_id}/${c.revision}`,{synthetic:true,variant});if(g===auditGeneration){if(!current(c)||a.context?.workspace_id!==c.workspace_id||a.context?.revision!==c.revision||a.context?.variant!==variant)throw Error('Abweichender Modellkontext');$('chem-audit-info').textContent=describeAudit(a);}}catch(e){if(g===auditGeneration)$('chem-audit-info').textContent=e.message;}};
}
