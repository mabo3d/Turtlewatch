import {mergeSimulatorDraft,equalDraft,historicalBase} from './draft_merge.js';
import {draftBackup as defaultDraftBackup,backupStatus} from './draft_backup.js';
import {medicationProjection,scenarioRevisions,scenarioContextGuard,scenarioDrafts,draftNotice,prepareDraftTransfer,draftTransferComparison} from './scenario_sync.js';
import {options} from './controls.js';
// Weekly quantity is canonical; a period switch never mutates the canonical value.
export function quantityView(weekly,period){return period==='day'?Number(weekly)/7:Number(weekly);}
export function canonicalWeekly(value,period){if(String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<0)throw Error('Ungültige Sollmenge');return Math.round(Number(value)*(period==='day'?7:1)*1000)/1000;}
export function simulatorUI(api,navigate,draftBackup=defaultDraftBackup){
 const $=id=>document.getElementById(id),el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 let active=false, workspace=null, catalog=[], labs=[], opt=null, lock=false, seq=0, loadSeq=0, period='week', weekly=0, dirty=false, busy=false, result=null;
 const status=t=>$('sim-message').textContent=t;
 const base='simulator/workspaces';
 scenarioContextGuard.register('Simulator',()=>({dirty,busy}));
 function backupInfo(){backupStatus($('sim-backup-status'),()=>{const r=workspace&&draftBackup.read('simulator',workspace.id);return r?`Lokale Testsicherung · Basisrevision ${r.context.revision} · ausdrücklich wiederherstellen oder verwerfen.`:'';});}
 function publishDraft(){$('sim-rebase-conflicts').replaceChildren();if(dirty&&workspace){backupStatus($('sim-backup-status'),()=>{draftBackup.save('simulator',{id:workspace.id,revision:workspace.current.revision},{labs,opt,lock,period});return 'Testentwurf lokal zwischengesichert (nicht als Revision gespeichert).';});scenarioDrafts.publish('simulator',{id:workspace.id,revision:workspace.current.revision},{requests:opt?[opt]:[],labs:labs.length,medication_locked:lock,medication_changed:JSON.stringify(opt)!==JSON.stringify(workspace.current.payload.optimizer)});}else {scenarioDrafts.clear('simulator');if(workspace)backupInfo();else $('sim-backup-status').textContent='';}}
 function planningTransferRequest(preview=false){
  if(!active||!workspace||workspace.current.payload.planning)throw Error('Gespeicherte gemeinsame Planung nicht durch Mengenmodus ersetzen.');
  const context={id:workspace.id,revision:workspace.current.revision};
  const r=prepareDraftTransfer({entry:scenarioDrafts.read('planning',context.id),context,latestRevision:scenarioRevisions.revision(context.id),dirty,busy:!preview&&(busy||!!scenarioContextGuard.reason('toggle')),transitioning:!preview&&scenarioContextGuard.transitioning(),locked:lock,backup:draftBackup.read('simulator',context.id),catalog});
  const amount=canonicalWeekly(r.target,r.period);if(amount>99999.999)throw Error('Technische Suchgrenze');
  return {r,amount};
 }
 function renderPlanningDraft(){
  const entry=workspace&&active?scenarioDrafts.read('planning',workspace.id):null,out=$('sim-live-planning'),button=$('sim-import-planning'),details=$('sim-import-details');
  out.textContent=draftNotice(entry,scenarioRevisions.revision(workspace?.id));out.hidden=button.hidden=details.hidden=!entry;button.disabled=true;details.textContent='';
  if(entry)try{const {r}=planningTransferRequest(true),changes=draftTransferComparison(r,opt);details.textContent=(changes.length?changes.join(' | '):'Keine nominale Änderung.')+' · Nur Wirkstoffvorgabe; keine Zeiten, Ereignisse oder Laborwerte.';button.disabled=!changes.length;}catch(e){details.textContent=e.message;}
 }
 scenarioDrafts.subscribe(renderPlanningDraft);
 $('sim-import-planning').onclick=()=>{try{
  const {r,amount}=planningTransferRequest();if(!draftTransferComparison(r,opt).length)throw Error('Keine nominale Änderung.');
  opt=r;weekly=amount;period=r.period;$('sim-period').value=period;result=null;renderMed();return recalc();
 }catch(e){status(e.message);}};
 function beginContext(operation){
  const transaction=scenarioContextGuard.begin(operation);if(transaction.error){status(transaction.error);return null;}
  $('planning').inert=true;$('sim-toggle').disabled=true;$('sim-edit').inert=true;$('sim-workspace').disabled=$('sim-create').disabled=true;
  return ()=>{transaction.release();$('planning').inert=false;$('sim-toggle').disabled=false;$('sim-edit').inert=false;render();};
 }
 function contextLocked(){return busy||scenarioContextGuard.transitioning();}
 function contextChanged(){document.dispatchEvent(new CustomEvent('tw-scenario-context'));}
 function modeChanged(){document.dispatchEvent(new CustomEvent('tw-scenario-mode'));}
 function draft(){return {synthetic:true,expected_revision:workspace.current.revision,labs,optimizer:opt,medication_locked:lock};}
 function renderResult(){const out=$('sim-result');out.replaceChildren();if(!active||!result)return;out.append(el('p',result.assumptions));for(const v of result.variants){const d=el('details');d.open=true;d.append(el('summary',`Woche ${v.weekly} µg · Abweichung ${v.deviation} µg`));const t=el('table');v.days.forEach((day,i)=>{const tr=el('tr');tr.append(el('th',['Mo','Di','Mi','Do','Fr','Sa','So'][i]),el('td',day.nominal+' µg'),el('td',day.parts.map((p,j)=>result.products[j]+': '+p).join(' / ')));t.append(tr);});d.append(t,el('pre',JSON.stringify(v.inventory,null,2)));out.append(d);}if(!result.variants.length)out.append(el('p','Keine Lösung unter den Vorgaben.'));}
 async function recalc(){dirty=true;publishDraft();const g=++seq;result=null;renderResult();if(!opt){status('Keine Sollmenge gewählt.');return;}status('Mathematische Berechnung …');try{const r=await api('optimizer/solve',opt);if(g!==seq||!active)return;result=r;renderResult();status('Entwurf – noch nicht gespeichert.');}catch(e){if(g===seq)status(e.message);}}
 function setTarget(v){try{const candidate=canonicalWeekly(v,period);if(candidate>99999.999)throw Error('Technische Suchgrenze');weekly=candidate;opt.target=String(weekly);opt.period='week';syncTarget();recalc();}catch(e){status(e.message);syncTarget();}}
 function syncTarget(){const v=quantityView(weekly,period);$('sim-dose').value=String(v);$('sim-range').max=String(Math.max(1000,v));$('sim-range').value=String(v);$('sim-quantity').textContent=`Woche: ${weekly} µg · Tagesmittel: ${quantityView(weekly,'day').toLocaleString('de-DE',{maximumFractionDigits:6})} µg`;}
 function readProducts(){if(!opt)return;opt.choices=[...$('sim-products').querySelectorAll('fieldset')].filter(f=>f.querySelector('.sim-use').checked).map(f=>({product_id:f.dataset.id,denominator:Number(f.querySelector('select').value),whole_stock:Number(f.querySelector('.sim-whole').value),loose_stock:Number(f.querySelector('.sim-loose').value)}));recalc();}
 function productFields(){const out=$('sim-products');out.replaceChildren();if(!opt)return;for(const p of catalog.filter(p=>p.ingredient_id===opt.ingredient_id)){const f=el('fieldset');f.dataset.id=p.id;f.append(el('legend',p.name));const c=opt.choices.find(c=>c.product_id===p.id);const use=el('input');use.type='checkbox';use.className='sim-use';use.checked=!!c;use.setAttribute('aria-label','Präparat verwenden '+p.name);const sel=el('select');sel.setAttribute('aria-label','Teilbarkeit '+p.name);options(sel,[1,2,4].filter(k=>opt.hypothetical||p.split_denominator%k===0).map(k=>({value:String(k),label:`1/${k}${p.split_denominator%k?' hypothetisch':''}`})),String(c?.denominator||p.split_denominator));f.append(use,sel);for(const [cls,label,value] of [['sim-whole','Ganze Testtabletten',c?.whole_stock??0],['sim-loose','Lose Testteile',c?.loose_stock??0]]){const l=el('label',label),n=el('input');n.type='number';n.min=0;n.max=1000;n.step=1;n.value=value;n.className=cls;l.append(n);f.append(l);n.onchange=readProducts;}use.onchange=sel.onchange=readProducts;f.disabled=lock;out.append(f);}}
 function newOpt(id){const p=catalog.find(p=>p.ingredient_id===id);if(!p)return;opt={synthetic:true,ingredient_id:id,choices:[{product_id:p.id,denominator:p.split_denominator,whole_stock:0,loose_stock:0}],target:String(weekly),period:'week',hypothetical:false,allow_zero_days:false,enforce_stock:false,max_parts_per_day:4,weights:[1,1,1,1,1,1]};renderMed();recalc();}
 function renderMed(){const projection=workspace?medicationProjection(workspace.current.payload):{mode:'baseline',requests:[]};const panel=$('sim-planning-summary');panel.replaceChildren();if(projection.mode==='planning'){panel.append(el('p','Gespeicherte gemeinsame Einnahmeplanung – Änderungen im Planungseditor.'));for(const req of projection.requests)panel.append(el('p',`${req.ingredient_id.toUpperCase()} · ${req.target} µg/${req.period==='day'?'Tag':'Woche'} · ${req.choices.map(c=>c.product_id+' 1/'+c.denominator).join(', ')}`));const b=el('button','Gemeinsame Einnahmeplanung öffnen');b.onclick=()=>navigate('planning');panel.append(b);}options($('sim-ingredient'),[{value:'',label:'Keine fiktive Medikamentenänderung'},...new Map(catalog.map(p=>[p.ingredient_id,{value:p.ingredient_id,label:p.ingredient}])).values()],opt?.ingredient_id||'');$('sim-med-fields').hidden=!opt;$('sim-med-lock').checked=lock;$('sim-ingredient').disabled=lock;$('sim-med-fields').disabled=lock;$('sim-hyp').checked=opt?.hypothetical||false;$('sim-zero').checked=opt?.allow_zero_days||false;$('sim-stock').checked=opt?.enforce_stock||false;syncTarget();productFields();renderResult();}
 function render(){renderPlanningDraft();const shown=active&&workspace;$('sim-edit').hidden=!shown;$('sim-create').disabled=!active||contextLocked();$('sim-workspace').disabled=contextLocked();$('sim-original').replaceChildren();$('sim-forecast').textContent='TSH / fT4 / fT3: nicht berechenbar – kein freigegebenes Modell.';if(!workspace)return;const snap=workspace.snapshot;$('sim-original').append(el('p','Geschützter Ausgangsstand: '+snap.captured_at),el('p',`Geplante Originalmedikation: ${snap.plans.length} Plan/Pläne; Bestand in Halbtabletten-Einheiten: ${JSON.stringify(snap.stock_half_units)}`));for(const l of snap.labs){const d=l.payload;$('sim-original').append(el('p',`${d.analyte} · ${d.quantity.value} ${d.quantity.unit} · ${l.effective_at} · ${l.review}`));}for(const p of snap.plans){const d=el('details');d.append(el('summary','Originalplan '+p.id),el('pre',JSON.stringify(p.payload,null,2)));$('sim-original').append(d);}if(!shown)return;$('sim-revision').textContent='Gespeicherte Revision '+workspace.current.revision+(workspace.current.payload.planning?` · AP-11: ${workspace.current.payload.planning.result.variants.length} Varianten, ${workspace.current.payload.planning.selected===null?'keine ausgewählt':'Auswahl '+(workspace.current.payload.planning.selected+1)} (aktiver Medikamentenentwurf)`:'');const root=$('sim-labs');root.replaceChildren();for(const l of snap.labs){const d=l.payload,orig=d.quantity,e=labs.find(x=>x.event_id===l.id);const row=el('fieldset');row.append(el('legend',d.analyte+' · '+l.effective_at),el('p',`Original: ${orig.value} ${orig.unit}`));const n=el('input');n.type='number';n.step='any';n.value=e?.value.value??orig.value;n.setAttribute('aria-label','Fiktiver Wert '+d.analyte);const ck=el('input');ck.type='checkbox';ck.checked=e?.locked||false;const label=el('label','Sperren ');label.append(ck);const reset=el('button','Originalwert');const update=()=>{labs=labs.filter(x=>x.event_id!==l.id);labs.push({event_id:l.id,value:{value:n.value,unit:orig.unit},locked:ck.checked});dirty=true;publishDraft();status('Entwurf – noch nicht gespeichert.');};n.disabled=reset.disabled=ck.checked;n.onchange=update;ck.onchange=()=>{n.disabled=reset.disabled=ck.checked;update();};reset.onclick=()=>{n.value=orig.value;update();};row.append(n,label,reset);root.append(row);}renderMed();}
 function adopt(w){if(w.current.workspace_id!==w.id||!scenarioRevisions.accept(w.id,w.current.revision))return false;workspace=w;const p=w.current.payload;labs=structuredClone(p.labs);opt=structuredClone(p.optimizer);lock=p.medication_locked;weekly=opt?canonicalWeekly(opt.target,opt.period):0;result=p.result;dirty=false;publishDraft();render();return true;}
 async function history(){if(!workspace)return;const {id,current:{revision}}=workspace;const h=await api(`${base}/${id}/revisions`);if(workspace?.id!==id||workspace.current.revision!==revision)return;options($('sim-history'),h.map(r=>({value:String(r.revision),label:`Revision ${r.revision} · ${r.created_at}`})));}
 async function load(){const g=++loadSeq;try{const [rs,ws,cs,net]=await Promise.all([api('health/records'),api(base),api('medications/catalog'),api('simulator/network')]);if(g!==loadSeq)return;catalog=cs;options($('sim-baseline'),rs.map(r=>({value:r.id,label:r.label})));const known=workspace&&!ws.some(w=>w.id===workspace.id)?[...ws,workspace]:ws;options($('sim-workspace'),[{value:'',label:'Szenario auswählen'},...known.map(w=>({value:w.id,label:w.label}))],workspace?.id||'');options($('sim-compare'),[{value:'',label:'Vergleich auswählen'},...ws.map(w=>({value:w.id,label:w.label}))]);const network=$('sim-network');network.replaceChildren(el('p',net.reason));for(const edge of net.edges){const d=el('details'),s=el('summary',`${edge.from} → ${edge.to}: ${edge.relation}`);d.append(s,el('p',`${edge.evidence.summary} · Quelle ${edge.evidence.source_id}, Revision ${edge.evidence.source_revision} · nicht freigegeben`));network.append(d);}render();}catch(e){status(e.message);}}
 async function save(){if(!active||!workspace||contextLocked())return false;if(scenarioRevisions.revision(workspace.id)>workspace.current.revision){status('Neuere Revision vorhanden – lokalen Entwurf prüfen oder gespeicherten Stand neu laden.');return false;}busy=true;seq++;$('sim-edit').inert=true;$('sim-workspace').disabled=$('sim-create').disabled=true;try{const r=await api(`${base}/${workspace.id}/save`,draft());backupStatus($('sim-backup-status'),()=>{draftBackup.discardOwned('simulator',workspace.id);});if(!adopt({...workspace,current:r})){status('Revision gespeichert, aber neuerer Stand vorhanden – neu laden.');return false;}document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:workspace.id,revision:r,baseline_id:workspace.baseline_id}}));status('Revision gespeichert.');await history();render();return true;}catch(e){status(e.message);return false;}finally{busy=false;$('sim-edit').inert=scenarioContextGuard.transitioning();$('sim-workspace').disabled=scenarioContextGuard.transitioning();$('sim-create').disabled=!active||scenarioContextGuard.transitioning();}}
 $('sim-toggle').onchange=async()=>{
  const requested=$('sim-toggle').checked;
  if(busy){$('sim-toggle').checked=active;return;}
  const finish=beginContext('toggle');if(!finish){$('sim-toggle').checked=active;return;}
  try{
   if(!requested){active=false;seq++;render();status('Simulator AUS – Entwurf erhalten; keine neue Revision.');}
   else{active=true;navigate('sandbox');render();status('Simulator AN – ausschließlich Testdaten.');if(dirty&&opt)recalc();}
   modeChanged();
  }finally{finish();}
 };
 $('sim-create').onclick=async()=>{
  if(!active||busy)return;const finish=beginContext('create');if(!finish)return;
  try{const w=await api(base,{synthetic:true,baseline_id:$('sim-baseline').value,label:'TEST-'+crypto.randomUUID().slice(0,8)});
   if(!adopt(w))throw Error('Veraltete Szenarioantwort – erneut laden.');const option=el('option',w.label);option.value=w.id;$('sim-workspace').append(option);$('sim-workspace').value=w.id;contextChanged();document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:w.id,revision:w.current,baseline_id:w.baseline_id}}));await load();await history();
  }catch(e){status(e.message);}finally{finish();}
 };
 $('sim-workspace').onchange=async()=>{
  const id=$('sim-workspace').value,previous=workspace?.id||'';$('sim-workspace').value=previous;
  if(id===previous||busy)return;const finish=beginContext('switch');if(!finish)return;
  try{seq++;
   if(id){const w=await api(`${base}/${id}`);if(w.id!==id||!adopt(w))throw Error('Veraltete Szenarioantwort – erneut laden.');$('sim-workspace').value=id;contextChanged();document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:id,revision:w.current,baseline_id:w.baseline_id}}));await history();}
   else{workspace=null;labs=[];opt=null;lock=false;weekly=0;result=null;dirty=false;publishDraft();$('sim-workspace').value='';render();contextChanged();}
  }catch(e){status(e.message);}finally{finish();}
 };
 $('sim-save').onclick=save;$('sim-restore').onclick=async()=>{if(!active||busy||!workspace||dirty){status('Entwurf zuerst speichern.');return;}const finish=beginContext('restore');if(!finish)return;const id=workspace.id;busy=true;seq++;$('sim-edit').inert=true;$('sim-workspace').disabled=$('sim-create').disabled=true;try{const r=await api(`${base}/${id}/restore`,{synthetic:true,expected_revision:workspace.current.revision,revision:Number($('sim-history').value)});if(workspace?.id!==id||!active||!adopt({...workspace,current:r})){status('Neuere Revision oder abweichender Kontext – neu laden.');return;}document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:id,revision:r,baseline_id:workspace.baseline_id}}));await history();status('Als neue Revision wiederhergestellt.');}catch(e){status(e.message);}finally{busy=false;finish();}};
 document.addEventListener('tw-planning-revision',e=>{const {wid,revision:r}=e.detail;if(!scenarioRevisions.accept(wid,r.revision))return;if(workspace?.id===wid&&workspace.current.revision<r.revision){if(dirty||busy){renderPlanningDraft();status('Konkurrierende Szenarioänderung – Entwurf erhalten; Speichern erfordert erneuten Abgleich.');return;}adopt({...workspace,current:r});history().catch(e=>status(e.message));}});
 // Explicit user action: discard only the current local simulator draft, never
 // mutate the persisted scenario. The revision fence also applies to reloads.
 $('sim-reload').onclick=async()=>{if(!active||busy||!workspace)return;const id=workspace.id;busy=true;seq++;$('sim-edit').inert=true;$('sim-workspace').disabled=$('sim-create').disabled=true;try{const w=await api(`${base}/${id}`);if($('sim-workspace').value!==id||!active)return;if(!adopt(w)){status('Veraltete Antwort – erneut laden.');return;}document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:id,revision:w.current,baseline_id:w.baseline_id,refresh:true}}));await history();backupStatus($('sim-backup-status'),()=>{draftBackup.discard('simulator',id);return 'Lokale Sicherung verworfen.';});status('Gespeicherte Revision geladen; lokaler Simulatorentwurf verworfen.');}catch(e){status(e.message);}finally{busy=false;$('sim-edit').inert=false;render();}};
 $('sim-compare').onchange=async()=>{const out=$('sim-comparison');out.replaceChildren();if(!workspace||!$('sim-compare').value)return;try{const other=await api(`${base}/${$('sim-compare').value}`);for(const w of [workspace,other])out.append(el('h3',w.label),el('p','Ausgangsakte: '+w.baseline_id+' · Revision '+w.current.revision),el('pre',JSON.stringify({labs:w.current.payload.labs,medication:medicationProjection(w.current.payload),weekly:w.current.payload.result?.variants?.[0]?.weekly??null},null,2)));}catch(e){status(e.message);}};
 function validateRecovery(d,w){if(!Array.isArray(d.labs)||typeof d.lock!=='boolean'||!['day','week'].includes(d.period)||d.labs.some(l=>!w.snapshot.labs.some(x=>x.id===l.event_id&&x.payload.quantity.unit===l.value?.unit)))throw Error('Entwurf passt nicht zum Ausgangsstand.');if(d.opt&&(!Array.isArray(d.opt.choices)||d.opt.synthetic!==true||!catalog.some(p=>p.ingredient_id===d.opt.ingredient_id)||d.opt.choices.some(c=>!catalog.some(p=>p.id===c.product_id&&p.ingredient_id===d.opt.ingredient_id&&[1,2,4].includes(c.denominator)&&(d.opt.hypothetical||p.split_denominator%c.denominator===0)))))throw Error('Präparate nicht verfügbar.');const amount=d.opt?canonicalWeekly(d.opt.target,d.opt.period):0;return amount;}
 function applyRecovery(d,amount){labs=d.labs;opt=d.opt;lock=d.lock;period=d.period;weekly=amount;$('sim-period').value=period;result=null;dirty=true;render();return recalc();}
 $('sim-backup-load').onclick=()=>{if(!active||!workspace||contextLocked()||dirty)return;backupStatus($('sim-backup-status'),()=>{if(scenarioRevisions.revision(workspace.id)!==workspace.current.revision)throw Error('Neuere Revision vorhanden.');const d=draftBackup.restore('simulator',{id:workspace.id,revision:workspace.current.revision});if(!d)return 'Keine lokale Sicherung.';applyRecovery(d,validateRecovery(d,workspace));return 'Lokaler Testentwurf wiederhergestellt – nicht gespeichert.';});};
 const mergePanel=$('sim-rebase-conflicts');
 function conflictValue(value){return value===undefined?'Nicht vorhanden':JSON.stringify(value);}
 function renderMergeConflicts(merged,expected){
  mergePanel.replaceChildren(el('p','Widersprüche – nichts übernommen. Ausgewählte Auflösungen gelten nur für genau diese drei Teststände.'));
  const choices=[];
  for(const conflict of merged.conflicts){
   const field=el('fieldset'),choice=el('select');field.append(el('legend',conflict.path),el('p','Basis: '+conflictValue(conflict.base)),el('p','Lokal: '+conflictValue(conflict.local)),el('p','Gespeichert: '+conflictValue(conflict.current)));
   choice.setAttribute('aria-label','Auflösung '+conflict.path);
   options(choice,[{value:'',label:'Bitte ausdrücklich auswählen'},{value:'current',label:'Gespeicherten Wert behalten'},...(conflict.localAllowed?[{value:'local',label:'Lokalen Wert übernehmen'}]:[])] ,'');
   if(!conflict.localAllowed)field.append(el('p','Lokale Übernahme wegen Sperre oder inkompatibler Planungsform nicht zulässig.'));
   field.append(choice);mergePanel.append(field);choices.push([conflict.path,choice]);
  }
  const apply=el('button','Ausgewählte Konfliktauflösungen in Testentwurf übernehmen');apply.onclick=()=>{
   if(choices.some(([,c])=>!c.value)){status('Alle Widersprüche ausdrücklich auflösen.');return;}
   return rebase(Object.fromEntries(choices.map(([path,c])=>[path,c.value])),expected);
  };mergePanel.append(apply);
 }
 async function rebase(resolutions={},expected=null){
  if(!active||!workspace||contextLocked())return;
  const id=workspace.id,initialRevision=workspace.current.revision;let record;
  try{record=draftBackup.read('simulator',id);if(!record)throw Error('Keine lokale Sicherung.');if(dirty&&!equalDraft(record.data,{labs,opt,lock,period}))throw Error('Aktueller Entwurf ist nicht vollständig lokal gesichert.');}catch(e){status(e.message);return;}
  const finish=beginContext('rebase');if(!finish)return;
  busy=true;seq++;mergePanel.replaceChildren();
  try{
   const [w,revisions]=await Promise.all([api(`${base}/${id}`),api(`${base}/${id}/revisions`)]);
   if(!active||$('sim-workspace').value!==id||workspace?.id!==id||workspace.current.revision!==initialRevision)throw Error('Szenariokontext geändert.');
   const known=scenarioRevisions.revision(id),original=historicalBase(w,revisions,record.context,known);
   // A conflict must not leave the dependent model views on an obsolete committed revision.
   if(known!==w.current.revision){scenarioRevisions.accept(id,w.current.revision);document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:id,revision:w.current,baseline_id:w.baseline_id}}));}
   const inspected=structuredClone({record,original,current:w.current});
   if(expected&&!equalDraft(inspected,expected))throw Error('Vergleichsstände geändert – neue Konfliktprüfung erforderlich.');
   validateRecovery(record.data,w);
   const merged=mergeSimulatorDraft(original,record.data,w.current.payload,resolutions);
   if(merged.conflicts.length){renderMergeConflicts(merged,inspected);status('Konflikte – Sicherung unverändert.');return;}
   const amount=validateRecovery(merged.data,w);
   draftBackup.rebase('simulator',record,{id,revision:w.current.revision},merged.data);
   if(!adopt(w))throw Error('Neuere Revision vorhanden; lokale Sicherung erhalten.');
   const calculation=applyRecovery(merged.data,amount);
   document.dispatchEvent(new CustomEvent('tw-simulator-revision',{detail:{wid:id,revision:w.current,baseline_id:w.baseline_id,refresh:true}}));
   await calculation;await history();
   $('sim-backup-status').textContent='Testentwurf auf Revision '+w.current.revision+' abgeglichen – nicht gespeichert. Übernommen: '+([...merged.changes,...merged.resolved].join(', ')||'keine lokalen Abweichungen');
  }catch(e){status(e.message);}finally{busy=false;finish();}
 }
 $('sim-backup-rebase').onclick=()=>rebase();
 $('sim-backup-discard').onclick=()=>{if(!workspace||contextLocked()||dirty)return;backupStatus($('sim-backup-status'),()=>{draftBackup.discard('simulator',workspace.id);return 'Lokale Sicherung verworfen; Server unverändert.';});renderPlanningDraft();};
 $('sim-period').onchange=()=>{period=$('sim-period').value;syncTarget();if(dirty)publishDraft();};$('sim-dose').onchange=()=>setTarget($('sim-dose').value);$('sim-range').oninput=()=>setTarget($('sim-range').value);$('sim-ingredient').onchange=()=>{if(!$('sim-ingredient').value){opt=null;renderMed();recalc();}else newOpt($('sim-ingredient').value);};$('sim-med-lock').onchange=()=>{lock=$('sim-med-lock').checked;dirty=true;publishDraft();renderMed();status('Sperrstatus im Entwurf geändert.');};$('sim-hyp').onchange=()=>{opt.hypothetical=$('sim-hyp').checked; if(!opt.hypothetical)opt.choices=opt.choices.filter(c=>catalog.find(p=>p.id===c.product_id).split_denominator%c.denominator===0);productFields();readProducts();};$('sim-zero').onchange=()=>{opt.allow_zero_days=$('sim-zero').checked;recalc();};$('sim-stock').onchange=()=>{opt.enforce_stock=$('sim-stock').checked;recalc();};
 return load;
}
