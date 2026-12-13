import {rebasePlanningDraft,equalDraft,historicalBase,renderDraftConflicts,indexPlanningEventIds} from './draft_merge.js';
import {currentLanguage,variantLine} from './language.js';
import {observeModelDependencies,modelContextCurrent} from './model_dependencies.js';
import {draftBackup as defaultDraftBackup,backupStatus,afterMutation} from './draft_backup.js';
import {revisionDecision,scenarioRevisions,scenarioContextGuard,scenarioDrafts,draftNotice,medicationProjection,compatiblePlanningRequest,variantEventProjection,editDraftEvent,timeVariantProjection,prepareDraftTransfer,draftTransferComparison,newPlanningEventId,mergeProjectedMedicationEvents} from './scenario_sync.js';
import {renderCalendar,weekRows,modelCalendarTime,scheduleInput,variantSummary,variantExplanation,renderVariantComparison,reviewExplanation,reviewComparison,reviewFindingEvents,reviewPreflightLines,conflictPresentation,searchSummary,renderScreening} from './planning_calendar.js';
import {options} from './controls.js';
import {sharedCursor,cursorNotice} from './cursor.js';
import {advance,pointAt} from './timeline.js';
// Never silently truncate a server-side plan to the editor's supported slots.
export function validatePlanningEditorRequests(requests,catalog){
 if(!Array.isArray(requests)||requests.length<1||requests.length>8)throw Error('Diese Wirkstoffanzahl kann der Editor noch nicht verlustfrei laden – gespeicherte Revision bleibt unverändert.');
 if(new Set(requests.map(r=>r.ingredient_id)).size!==requests.length||requests.some(r=>!catalog.some(p=>p.ingredient_id===r.ingredient_id)||!Array.isArray(r.choices)||r.choices.some(c=>!catalog.some(p=>p.id===c.product_id&&p.ingredient_id===r.ingredient_id&&[1,2].includes(c.denominator)&&p.split_denominator%c.denominator===0))))throw Error('Gespeicherte Wirkstoffvorgaben sind nicht vollständig im aktuellen Testkatalog abbildbar.');
}
export function planningUI(api,draftBackup=defaultDraftBackup){
 const $=id=>document.getElementById(id);let restoring=false;let workspaceBaseline=null,workspaceMedicationLocked=false;let scopesCache=[],previewGenerated=new Set();let events=[],revision=0,plan_id=null,busy=false,catalog=[],model=null,t=0,frame=null,last=null,loaded=false,checkSeq=0,modelSeq=0,checkTimer=null,optSeq=0,optTimer=null,workspaceToken=null,optimizerSettings={},activeSelection=null,planningDirty=false,displayedVariants=[],activeReview=null,standaloneReviewTarget=null,reviewHistory=null,reviewPreview=null,screening=null,variantTextNodes=[];
 scenarioContextGuard.register('Einnahmeplanung',()=>({dirty:planningDirty,busy}));
 const backupFields=['pl-zone','pl-monday','pl-schedules','pl-search-mode','pl-pattern-mode','pl-times','pl-at','pl-kind','pl-product','pl-parts'];
 const backupChecks=['pl-auto-opt','pl-unlock'];
 function backupInfo(){backupStatus($('pl-backup-status'),()=>{const r=workspaceToken&&draftBackup.read('planning',workspaceToken.id);const notice=r?`Lokale Testsicherung · Basisrevision ${r.context.revision} · ausdrücklich wiederherstellen oder verwerfen.`:'';return workspaceToken&&draftBackup.canWrite?.()===false?(notice?notice+' · ':'')+'Keine sichere lokale Schreibmöglichkeit (Web Locks erforderlich). Serverrevision ausdrücklich speichern.':notice;});}
 function planningDraftData(){return {scope:$('pl-scope').value,events,generated:events.flatMap((e,i)=>previewGenerated.has(e)?[i]:[]),requests:prefixes.filter(prefix=>ingredient(prefix)).map(optimizer),fields:Object.fromEntries(backupFields.map(id=>[id,$(id).value])),checks:Object.fromEntries(backupChecks.map(id=>[id,$(id).checked])),hours:[...$('pl-hours').querySelectorAll('input:checked')].map(c=>Number(c.value)),daily:dailyHours(),plan_id,revision};}
 function publishDraft(skipBackup=false){
  if(restoring)return;
  if(!planningDirty||!workspaceToken){scenarioDrafts.clear('planning');if(workspaceToken)backupInfo();return;}
  const requests=prefixes.filter(prefix=>ingredient(prefix)).map(optimizer);
  scenarioDrafts.publish('planning',workspaceToken,{requests,events:events.length,scope_compatible:scopesCache.some(s=>s.id===$('pl-scope').value&&s.baseline_id===workspaceBaseline),medication_locked:workspaceMedicationLocked});
  if(!skipBackup)backupStatus($('pl-backup-status'),()=>afterMutation(draftBackup.save('planning',workspaceToken,planningDraftData()),()=>'Testentwurf lokal zwischengesichert (nicht als Revision gespeichert).'));
 }
 function setPlanningDirty(value){planningDirty=value;publishDraft();}
 function simulatorTransferRequest(preview=false){
  if(!loaded||!$('sim-toggle').checked||!workspaceToken||workspaceToken.id!==$('sim-workspace').value)throw Error('Aktuellen globalen Testkontext laden.');
  const r=prepareDraftTransfer({entry:scenarioDrafts.read('simulator',workspaceToken.id),context:workspaceToken,latestRevision:scenarioRevisions.revision(workspaceToken.id),dirty:planningDirty,busy:!preview&&(busy||!!scenarioContextGuard.reason('toggle')),transitioning:!preview&&scenarioContextGuard.transitioning(),locked:workspaceMedicationLocked,backup:draftBackup.read('planning',workspaceToken.id),catalog});
  if(!scopesCache.some(s=>s.id===$('pl-scope').value&&s.baseline_id===workspaceBaseline))throw Error('Passenden Testbereich auswählen.');
  if([...previewGenerated].some(e=>e.locked))throw Error('Gesperrte generierte Ereignisse zuerst prüfen.');
  const match=prefixes.find(prefix=>ingredient(prefix)===r.ingredient_id);
  const extra=prefixes.slice(1).some(ingredient)?prefixes.slice(1).find(p=>!ingredient(p)):null;
  if(!match&&prefixes.slice(1).some(ingredient)&&!extra)throw Error('Keine freie Wirkstoffposition – bestehende Mehrwirkstoffplanung erhalten.');
  return {r,match,prefix:match||extra||'pl-opt'};
 }
 function renderSimulatorDraft(){
  const wid=$('sim-workspace').value,entry=$('sim-toggle').checked?scenarioDrafts.read('simulator',wid):null,out=$('pl-live-simulator'),button=$('pl-import-simulator'),details=$('pl-import-details');
  out.textContent=draftNotice(entry,scenarioRevisions.revision(wid));out.hidden=button.hidden=details.hidden=!entry;button.disabled=true;details.textContent='';
  if(entry)try{const {r,prefix}=simulatorTransferRequest(true),changes=draftTransferComparison(r,ingredient(prefix)?optimizer(prefix):null);details.textContent=(changes.length?changes.join(' | '):'Keine nominale Änderung.')+' · Zeitmuster, explizite Ereignisse und weitere Wirkstoffvorgaben bleiben erhalten.';button.disabled=!changes.length;}catch(e){details.textContent=e.message;}
 }
 scenarioDrafts.subscribe(renderSimulatorDraft);
 draftBackup.watch('planning',()=>workspaceToken?.id,()=>{
  $('pl-rebase-conflicts').replaceChildren();
  if(planningDirty)$('pl-backup-status').textContent='Lokale Sicherung in anderem Tab geändert – eigene Eingaben bleiben erhalten; Sicherung vor weiterer Bearbeitung prüfen.';
  else backupInfo();
  renderSimulatorDraft();
 });
 const base=()=>`planning/simulations/${encodeURIComponent($('pl-scope').value)}`;
 function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;last=null;}
 function clearModel(preserveConfirmation=false){stop();modelSeq++;model=null;sharedCursor.setAnchor('planning',null);sharedCursor.refresh();$('pl-playback').hidden=true;$('pl-model-values').textContent='';$('pl-model-chart').replaceChildren();$('pl-model-status').textContent='';if(preserveConfirmation!==true){$('pl-confirm').checked=false;$('pl-preview-auto').checked=false;}}
 function modelView(){if(!model)return;const p=pointAt(model.points,t);$('pl-time').value=t;$('pl-model-values').textContent=`Modellzeit ${t.toFixed(2)} h · ${modelCalendarTime(model.planning_context.start_utc,t,model.planning_context.plan.timezone)} · TSH ${p.tsh_model_output_mIU_L.toFixed(3)} · fT4 ${p.free_t4_model_pmol_L.toFixed(3)} · fT3 ${p.free_t3_model_pmol_L.toFixed(3)} (Forschungsgrößen, keine Prognose)`;chart(p);}
 function chart(p){const svg=$('pl-model-chart'),end=model.points.at(-1).hour;svg.replaceChildren();function add(tag,attrs,label){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(label)n.textContent=label;svg.append(n);}for(const [i,[key,label,color]] of [['tsh_model_output_mIU_L','TSH Modell mIU/L','#9561b3'],['free_t4_model_pmol_L','fT4 Modell pmol/L','#287a68'],['free_t3_model_pmol_L','fT3 Modell pmol/L','#4979bb']].entries()){const top=i*90,max=Math.max(...model.points.map(q=>q[key]))*1.1||1;add('text',{x:5,y:top+12,fill:'currentColor','font-size':11},`${label} · 0–${max.toPrecision(3)}`);add('path',{d:`M5 ${top+20}V${top+80}H335`,stroke:'currentColor',fill:'none'});add('polyline',{points:model.points.map(q=>`${5+330*q.hour/end},${top+80-60*q[key]/max}`).join(' '),fill:'none',stroke:color,'stroke-width':1.5});add('line',{x1:5+330*p.hour/end,x2:5+330*p.hour/end,y1:top+20,y2:top+80,stroke:'currentColor'});}}
 function syncMode(){ $('pl-model-controls').hidden=!$('sim-toggle').checked;showWorkspace();renderSimulatorDraft();}
 document.addEventListener('tw-scenario-mode',syncMode);
 function clearScreening(){const hadScreening=screening!==null;screening=null;renderScreening($('pl-findings'),null);if(hadScreening)renderCalendar($('pl-calendar'),events);}
 function showScreening(r){screening=r;renderScreening($('pl-findings'),screening,currentLanguage());}
 function autoCheck(){const g=++checkSeq;clearTimeout(checkTimer);clearScreening();$('pl-auto-status').textContent='';if(!events.length||!$('pl-scope').value)return;$('pl-auto-status').textContent='Konflikte werden geprüft …';const payload=structuredClone(body()),url=base();checkTimer=setTimeout(async()=>{try{const r=await api(url+'/evaluate',payload);if(g!==checkSeq||url!==base())return;showScreening(r);renderCalendar($('pl-calendar'),events,r.conflicts);$('pl-auto-status').textContent=`${r.conflicts.length} Hinweise/Konflikte · keine medizinische Freigabe`; }catch(e){if(g===checkSeq)$('pl-auto-status').textContent=e.message;}},150);}
 function tick(now){if(!model||frame===null)return;if(last!==null)t=advance(t,(now-last)/1000,Number($('pl-speed').value),1,model.points.at(-1).hour);last=now;modelView();sharedCursor.seek('planning',t);if(t>=model.points.at(-1).hour){stop();return;}frame=requestAnimationFrame(tick);}
 sharedCursor.register('planning',{end:()=>model?.points.at(-1).hour,status:cursorNotice("pl"),pause:stop,seek:hour=>{if(model){t=Math.min(hour,model.points.at(-1).hour);modelView();}}});
 $('pl-play').onclick=()=>{if(!model||!$('sim-toggle').checked||frame!==null)return;sharedCursor.claim('planning');if(t>=model.points.at(-1).hour)t=0;frame=requestAnimationFrame(tick);};
 $('pl-pause').onclick=()=>sharedCursor.pause('planning');$('pl-stop').onclick=()=>{sharedCursor.pause('planning');t=0;modelView();sharedCursor.seek('planning',0);};
 $('pl-time').oninput=()=>{sharedCursor.pause('planning');t=Number($('pl-time').value);modelView();sharedCursor.seek('planning',t);};
 document.addEventListener('tw-scenario-context',()=>{checkSeq++;clearTimeout(checkTimer);clearScreening();$('pl-auto-status').textContent='';invalidateSearch();workspaceToken=null;workspaceBaseline=null;workspaceMedicationLocked=false;scenarioDrafts.clear('planning');$('pl-backup-status').textContent='';showWorkspace();renderSimulatorDraft();});
 // Revision events and committed context changes invalidate dependent results and chemical consent.
 observeModelDependencies(()=>{clearModel();checkSeq++;clearTimeout(checkTimer);clearScreening();$('pl-auto-status').textContent='';});
 document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',stop));
 function week(){const root=$('pl-week');root.replaceChildren();for(const d of weekRows(events,$('pl-monday').value)){const row=document.createElement('section'),h=document.createElement('h4');h.textContent=d.day;row.append(h);for(const e of d.items){const p=document.createElement('p');p.textContent=`${e.at.slice(11,16)} · ${e.kind} ${e.product_id||''} ${e.half_units? '●'.repeat(Math.floor(e.half_units/2))+(e.half_units%2?' ◐':''):''}`;row.append(p);if(!e.locked){const field=document.createElement('input');field.value=e.at;field.setAttribute('aria-label','Lokaler Zeitpunkt '+e.index);field.onchange=()=>{if(field.value.slice(0,10)!==e.at.slice(0,10)){field.value=e.at;return;}try{changeEvent(e.index,'move',field.value);}catch(err){field.value=e.at;$('pl-result').textContent=err.message;}};row.append(field);}}if(!d.items.length)row.append(document.createTextNode('Keine Ereignisse erfasst'));root.append(row);}}
 const prefixes=['pl-opt','pl-second',...Array.from({length:6},(_,i)=>'pl-extra-'+(i+3))];
 const fieldsPrefix=prefix=>prefix==='pl-opt'?'pl':prefix;
 const ingredient=id=>$(id+'-ingredient').value;
 function products(prefix='pl-opt',selected=null){const root=$(prefix+'-products');root.replaceChildren();for(const p of catalog.filter(p=>p.ingredient_id===ingredient(prefix))){const l=document.createElement('label'),c=document.createElement('input'),s=document.createElement('select');c.type='checkbox';c.dataset.product=p.id;c.checked=selected===null||selected.some(x=>x.product_id===p.id);s.dataset.product=p.id;options(s,[{value:'1',label:'● ganz'},...(p.split_denominator%2===0?[{value:'2',label:'◐ halb (Server prüft Quelle)'}]:[])],String(selected?.find(x=>x.product_id===p.id)?.denominator||1));l.append(c,document.createTextNode(`${p.name} ${p.strength} ${p.unit} `),s);root.append(l);}}
 function refreshGroupOptions(selected=prefixes.map(ingredient), rebuild=false){
  const next=prefixes.findIndex((_,i)=>i>0&&!selected[i]);
  for(const [i,prefix] of prefixes.entries()){
   const previous=ingredient(prefix),wanted=selected[i]||'';
   const choices=[...(i?[{value:'',label:'Kein weiterer Wirkstoff'}]:[]),...new Map(catalog.filter(p=>!selected.some((id,j)=>j!==i&&id===p.ingredient_id)).map(p=>[p.ingredient_id,{value:p.ingredient_id,label:p.ingredient}])).values()];
   options($(prefix+'-ingredient'),choices,wanted);
   if(i){$(prefix+'-fields').hidden=!ingredient(prefix);$(prefix+'-group').hidden=!ingredient(prefix)&&(choices.length===1||i!==next);}
   if(rebuild||previous!==ingredient(prefix))products(prefix);
  }
 }
 function secondOptions(selected=$('pl-second-ingredient').value){refreshGroupOptions([ingredient('pl-opt'),selected],true);}
 function restoreGroups(requests){
  refreshGroupOptions(requests.map(r=>r.ingredient_id),true);
  for(const [i,prefix] of prefixes.entries()){
   const f=fieldsPrefix(prefix),req=requests[i];
   $(f+'-target').value=req?.target||'';
   if(!req){delete optimizerSettings[prefix];continue;}
   optimizerSettings[prefix]=req;products(prefix,req.choices);$(f+'-period').value=req.period;$(f+'-stock').checked=req.enforce_stock;
  }
 }
 function optimizer(prefix){const f=fieldsPrefix(prefix),choices=[...$(prefix+'-products').querySelectorAll('input:checked')].map(c=>({...optimizerSettings[prefix]?.choices?.find(x=>x.product_id===c.dataset.product),product_id:c.dataset.product,denominator:Number([...$(prefix+'-products').querySelectorAll('select')].find(s=>s.dataset.product===c.dataset.product).value)}));return {...optimizerSettings[prefix],synthetic:true,ingredient_id:ingredient(prefix),choices,target:$(f+'-target').value,period:$(f+'-period').value,enforce_stock:$(f+'-stock').checked};}
 function patterns(){return scheduleInput($('pl-pattern-mode').value,[...$('pl-hours').querySelectorAll('input:checked')].map(c=>Number(c.value)),$('pl-schedules').value,dailyHours(),$('pl-search-mode').value);}
 function searchBody(){const requests=prefixes.filter(prefix=>ingredient(prefix)).map(optimizer);validatePlanningEditorRequests(requests,catalog);return {...body(),events:events.filter(e=>!previewGenerated.has(e)),monday:$('pl-monday').value,search_mode:$('pl-search-mode').value,...patterns(),optimizers:requests};}
 for(let h=0;h<24;h++){const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=h;label.append(c,document.createTextNode(String(h).padStart(2,'0')+':00 '));$('pl-hours').append(label);}
 const dayRows=[];for(const day of ['Mo','Di','Mi','Do','Fr','Sa','So']){const field=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=day;field.append(legend);for(let h=0;h<24;h++){const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=h;label.append(c,document.createTextNode(String(h).padStart(2,'0')+':00 '));field.append(label);}$('pl-daily-hours').append(field);dayRows.push(field);}
 function dailyHours(){return dayRows.map(row=>[...row.querySelectorAll('input:checked')].map(c=>Number(c.value)));}
 function restoreDaily(rows=[]){dayRows.forEach((row,i)=>{for(const c of row.querySelectorAll('input'))c.checked=(rows[i]||[]).includes(Number(c.value));});}
 function patternMode(){const mode=$('pl-pattern-mode').value;$('pl-hour-box').hidden=mode!=='automatic';$('pl-daily-box').hidden=mode!=='daily';$('pl-schedules').disabled=mode!=='explicit';}
 $('pl-pattern-mode').onchange=()=>{patternMode();clearModel();autoSearch();};
 $('pl-hours').onchange=()=>{clearModel();autoSearch();};$('pl-daily-hours').onchange=()=>{clearModel();autoSearch();};patternMode();
 function showComparison(variants){displayedVariants=variants;renderVariantComparison($('pl-comparison'),displayedVariants,currentLanguage());}
 document.addEventListener('tw-language-level',()=>{renderVariantComparison($('pl-comparison'),displayedVariants,currentLanguage());for(const [node,v] of variantTextNodes)node.textContent=variantLine(variantSummary(v),variantExplanation(v,currentLanguage()));renderScreening($('pl-findings'),screening,currentLanguage());showReview();});
 function invalidateSearch(){variantTextNodes=[];clearReview();showComparison([]);activeSelection=null;optSeq++;clearTimeout(optTimer);$('pl-alternatives').replaceChildren();$('pl-search-status').textContent='';}
 function autoSearch(){planningDirty=true;if(previewGenerated.size){events=events.filter(e=>!previewGenerated.has(e));previewGenerated.clear();render();}publishDraft();invalidateSearch();$('pl-result').textContent='Entwurf geändert – vorheriges Suchergebnis ungültig.';if($('pl-search-mode').value==='extended'){$('pl-search-status').textContent='Erweiterte Suche manuell starten.';return;}if(!$('pl-auto-opt').checked||!$('pl-scope').value||!$('pl-monday').value||!($('pl-pattern-mode').value==='automatic'?$('pl-hours').querySelector('input:checked'):$('pl-pattern-mode').value==='daily'?dailyHours().every(row=>row.length):$('pl-schedules').value.trim()))return;let payload;try{payload=structuredClone(searchBody());}catch(e){$('pl-search-status').textContent=e.message;return;}if(payload.optimizers.some(o=>!o.choices.length||!Number.isFinite(Number(o.target))||Number(o.target)<=0))return;const g=optSeq,url=base();$('pl-search-status').textContent='Suche wird aktualisiert …';optTimer=setTimeout(async()=>{try{const r=await api(url+'/multi-variants',payload);if(g!==optSeq)return;variants(r,null,payload.events.length);$('pl-result').textContent=JSON.stringify(r,null,2);$('pl-search-status').textContent=searchSummary(r); }catch(e){if(g===optSeq)$('pl-search-status').textContent=e.message;}},350);}
 function adoptVariant(v,baseCount){const projection=variantEventProjection(v,baseCount);events=projection.events;previewGenerated=projection.generated;render();}
 document.addEventListener('tw-simulator-revision',e=>{const {wid,revision:r}=e.detail;const w={id:wid,current:r,baseline_id:e.detail.baseline_id};if(r.workspace_id!==wid||!scenarioRevisions.accept(wid,r.revision))return;const decision=revisionDecision(workspaceToken,planningDirty,w,$('sim-workspace').value);if(decision==='ignore'||decision==='keep')return;invalidateSearch();showWorkspace();if(decision==='conflict'){$('pl-result').textContent='Szenario geändert – lokaler Entwurf bleibt erhalten. Gespeicherten Stand ausdrücklich neu laden.';return;}if(loaded&&$('sim-toggle').checked){try{restoreWorkspace(w);}catch(err){workspaceToken=null;showWorkspace();$('pl-result').textContent=err.message;}}});
 function showWorkspace(){renderSimulatorDraft();const wid=$('sim-workspace').value, latest=scenarioRevisions.revision(wid);$('pl-work-revision').textContent=workspaceToken?.id===wid?`Lokaler Revisionsstand ${workspaceToken.revision}${latest>workspaceToken.revision?' · Neuerer gespeicherter Stand '+latest+' – neu laden':''}`:'Kein globaler Revisionsstand geladen.';}
 function observeWorkspaceRead(w,wid,refresh=false){
  if(!$('sim-toggle').checked||$('sim-workspace').value!==wid||w.id!==wid||w.current?.workspace_id!==wid)return false;
  const known=scenarioRevisions.revision(wid);if(!scenarioRevisions.accept(wid,w.current.revision))return false;
  if(known!==w.current.revision||refresh)document.dispatchEvent(new CustomEvent('tw-planning-revision',{detail:{wid,revision:w.current,refresh}}));
  return true;
 }
 async function refreshWorkspace(){const wid=$('sim-workspace').value;if(wid&&$('sim-toggle').checked){const w=await api(`simulator/workspaces/${wid}`);if(!observeWorkspaceRead(w,wid))return;const decision=revisionDecision(workspaceToken,planningDirty,w,wid);if(decision==='restore'){restoreWorkspace(w);}else if(decision==='conflict'){$('pl-result').textContent='Lokaler Entwurf erhalten – gespeicherten Stand ausdrücklich neu laden.';}}showWorkspace();}
 function adoptRevision(wid,r){if(r.workspace_id!==wid||!scenarioRevisions.accept(wid,r.revision)){$('pl-result').textContent='Gespeichert, aber neuere Revision bereits bekannt – Stand neu laden.';return false;}document.dispatchEvent(new CustomEvent('tw-planning-revision',{detail:{wid,revision:r}}));if(!$('sim-toggle').checked||$('sim-workspace').value!==wid)return false;workspaceToken={id:wid,revision:r.revision};showWorkspace();return true;}
 function variants(r,stored=null,baseCount=events.filter(e=>!previewGenerated.has(e)).length){variantTextNodes=[];$('pl-search-status').textContent=searchSummary(r);showComparison(r.variants);const root=$('pl-alternatives');root.replaceChildren();for(const [i,v] of r.variants.entries()){const row=document.createElement('div'),b=document.createElement('button');const amounts=(v.amount_variants||[]).map(a=>`${a.ingredient}: ${a.variant.weekly} µg/Woche`).join(' · ');b.textContent=`Testvariante ${i+1}${amounts?' · '+amounts:''} übernehmen`;b.onclick=()=>adoptVariant(v,baseCount);row.append(b);const summary=variantSummary(v),info=document.createElement('p');info.textContent=variantLine(summary,variantExplanation(v,currentLanguage()));variantTextNodes.push([info,v]);row.append(info);if(stored){const save=document.createElement('button');save.textContent=stored.selected===i?'Gespeicherte Auswahl':'Im Szenario auswählen';save.disabled=stored.selected===i;save.onclick=()=>run(async()=>{if(!$('sim-toggle').checked||$('sim-workspace').value!==stored.id)throw Error('Globales Szenario gewechselt');const r=await api(`planning/workspaces/${stored.id}/select-variant`,{synthetic:true,expected_revision:stored.revision,variant:i});if(!adoptRevision(stored.id,r))return;adoptVariant(v,baseCount);activeSelection={id:stored.id,revision:r.revision,variant:i};setPlanningDirty(false);activeReview=r.payload.planning_review||null;showReview();variants(r.payload.planning.result,{id:stored.id,revision:r.revision,selected:i});});row.append(save);}root.append(row);}}
 for(const prefix of prefixes)$(prefix+'-ingredient').onchange=()=>{
  const selected=prefixes.map(ingredient);
  if(new Set(selected.filter(Boolean)).size!==selected.filter(Boolean).length){
   $(prefix+'-ingredient').value=optimizerSettings[prefix]?.ingredient_id||'';
   $('pl-result').textContent='Wirkstoff bereits ausgewählt.';return;
  }
  optimizerSettings[prefix]={};if(prefix!=='pl-opt')$(fieldsPrefix(prefix)+'-target').value='';products(prefix);refreshGroupOptions(selected);
 };$('pl-monday').onchange=week;
 $('pl-joint').onclick=()=>run(async()=>{invalidateSearch();const g=optSeq,r=await api(base()+'/multi-variants',searchBody());if(g!==optSeq)return;$('pl-result').textContent=JSON.stringify(r,null,2);variants(r);});
 $('pl-work-save').onclick=()=>run(async()=>{invalidateSearch();if(!$('sim-toggle').checked)throw Error('Simulator einschalten');const wid=$('sim-workspace').value;if(!workspaceToken||workspaceToken.id!==wid||workspaceToken.revision!==scenarioRevisions.revision(wid))throw Error('Globales Szenario neu laden');const r=await api(`planning/workspaces/${wid}/save-search`,{synthetic:true,scope_id:$('pl-scope').value,expected_revision:workspaceToken.revision,search:searchBody()});if(!adoptRevision(wid,r))return;await backupStatus($('pl-backup-status'),()=>draftBackup.discardOwned('planning',wid));restoreWorkspace({id:wid,current:r});});
 function restoreWorkspace(w){restoring=true;try{restoreWorkspaceInner(w);}finally{restoring=false;publishDraft();renderSimulatorDraft();}}
 function restoreWorkspaceInner(w){const wid=w.id;if(wid!==$('sim-workspace').value||w.current.workspace_id!==wid||!scenarioRevisions.accept(wid,w.current.revision))return;const p=w.current.payload.planning;if(p)validatePlanningEditorRequests(p.search.optimizers,catalog);if(p&&![...$('pl-scope').options].some(o=>o.value===p.scope_id))throw Error('Testbereich nicht verfügbar');workspaceToken={id:wid,revision:w.current.revision};workspaceMedicationLocked=w.current.payload.medication_locked===true;workspaceBaseline=w.baseline_id??workspaceBaseline;showWorkspace();if(!p){reset();const projection=medicationProjection(w.current.payload);const req=projection.requests[0];$('pl-target').value='';$('pl-second-target').value='';secondOptions('');$('pl-monday').value='';$('pl-schedules').value='';for(const c of $('pl-hours').querySelectorAll('input'))c.checked=false;$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';restoreDaily();patternMode();if(w.baseline_id){const matching=scopesCache.filter(x=>x.baseline_id===w.baseline_id);$('pl-scope').value=matching.some(x=>x.id===$('pl-scope').value)?$('pl-scope').value:matching.length===1?matching[0].id:'';}if(req&&compatiblePlanningRequest(req)){refreshGroupOptions([req.ingredient_id],true);optimizerSettings['pl-opt']=req;products('pl-opt',req.choices);$('pl-target').value=req.target;$('pl-period').value=req.period;$('pl-stock').checked=req.enforce_stock;$('pl-result').textContent='Gespeicherte Sollmenge übernommen. Testbereich und Zeitmuster prüfen bzw. ausdrücklich festlegen.';}else{$('pl-result').textContent=req?'Mathematischer Entwurf nicht mit Planungs-Sicherheitsbedingungen vereinbar.':'Keine gespeicherte Einnahmeplanung in dieser Revision.';}lastScope=$('pl-scope').value;week();setPlanningDirty(false);return;}if(![...$('pl-scope').options].some(o=>o.value===p.scope_id))throw Error('Testbereich nicht verfügbar');$('pl-scope').value=p.scope_id;lastScope=p.scope_id;reset();events=p.search.events;$('pl-zone').value=p.search.timezone;$('pl-search-mode').value=p.search.search_mode||'standard';$('pl-monday').value=p.search.monday;$('pl-schedules').value=p.search.schedules.map(a=>a.join(' ')).join('\n');restoreDaily(p.search.automatic_day_hours||[]);$('pl-pattern-mode').value=p.search.automatic_day_hours?.length?'daily':p.search.automatic_hours?.length?'automatic':'explicit';for(const c of $('pl-hours').querySelectorAll('input'))c.checked=(p.search.automatic_hours||[]).includes(Number(c.value));patternMode();restoreGroups(p.search.optimizers);if(p.selected!==null){adoptVariant(p.result.variants[p.selected],p.search.events.length);activeSelection={id:wid,revision:w.current.revision,variant:p.selected};}else render();variants(p.result,{id:wid,revision:w.current.revision,selected:p.selected});$('pl-result').textContent=JSON.stringify(p.result,null,2);setPlanningDirty(false);activeReview=w.current.payload.planning_review||null;showReview();}
 function clearReview(){reviewPreview=null;$('pl-review-preview-results').replaceChildren();activeReview=null;standaloneReviewTarget=null;reviewHistory=null;$('pl-review-panel').hidden=true;$('pl-review-status').textContent='';$('pl-review-history-results').replaceChildren();for(const id of ['pl-review-source','pl-review-date','pl-review-reason'])$(id).value='';$('pl-review-decision').value='medical_unreviewed';}
 function reviewTarget(){
  if(standaloneReviewTarget&&standaloneReviewTarget.scope===$('pl-scope').value&&standaloneReviewTarget.plan_id===plan_id&&standaloneReviewTarget.revision===revision)return standaloneReviewTarget;
  if(activeSelection&&!planningDirty&&$('sim-toggle').checked&&activeSelection.id===$('sim-workspace').value&&activeSelection.revision===scenarioRevisions.revision(activeSelection.id))return {kind:'workspace',id:activeSelection.id,revision:activeSelection.revision};
  return null;
 }
 function reviewUrl(target){return target.kind==='workspace'?`planning/workspaces/${encodeURIComponent(target.id)}`:`planning/simulations/${encodeURIComponent(target.scope)}/plans/${encodeURIComponent(target.plan_id)}`;}
 function sameReviewTarget(a,b){return !!(a&&b&&a.kind===b.kind&&a.revision===b.revision&&reviewUrl(a)===reviewUrl(b));}
 function showReview(){
  const ready=reviewTarget();$('pl-review-panel').hidden=!ready;if(!ready)return;
  const level=currentLanguage();$('pl-review-status').textContent=`${ready.kind==='workspace'?'Szenario':'Einzelplan'} · geladener Speicherstand ${ready.revision} · ${reviewExplanation(activeReview,level)}`;
  const root=$('pl-review-history-results');root.replaceChildren();
  const previewRoot=$('pl-review-preview-results');previewRoot.replaceChildren();
  if(reviewPreview&&sameReviewTarget(ready,reviewPreview.target)){for(const line of reviewPreflightLines(reviewPreview.result,level)){const el=document.createElement('p');el.textContent=line;previewRoot.append(el);}}
  const text=(tag,value,parent)=>{const p=document.createElement(tag);p.textContent=value;parent.append(p);};
  function details(row,label){const d=document.createElement('details');text('summary',label,d);text('p',reviewComparison(row,level),d);
   function findings(title,items,events){text('h4',title,d);if(!Array.isArray(items)){text('p','Nicht dokumentiert.',d);return;}if(!items.length)text('p','Keine Befunde in dieser Prüfung dokumentiert – keine Aussage zur medizinischen Sicherheit.',d);for(const c of items){const info=conflictPresentation(c,level);text('p',[info.finding,reviewFindingEvents(c,events),info.source,info.conditions].filter(Boolean).join(' · '),d);}}
   findings('Frühere gespeicherte Prüfung',row.screening_comparison?.saved_conflicts,row.screening_comparison?.saved_events);findings('Regelprüfung zum Bewertungszeitpunkt',row.conflicts,row.screening_comparison?.current_events);root.append(d);
  }
  if(activeReview)details(activeReview,'Aktuelle gespeicherte Test-Bewertung: Prüfbelege');
  if(reviewHistory!==null&&reviewHistory.length===0)text('p','Noch keine Test-Bewertungen in der geladenen Historie.',root);
  for(const row of reviewHistory||[])details(row,`Gespeichert in Revision ${row.revision}: ${reviewExplanation(row,level)}`);
 }

 function setStandaloneReview(scope,result){standaloneReviewTarget={kind:'plan',scope,plan_id:result.plan_id,revision:result.revision};activeReview=result.result?.planning_review||null;reviewHistory=null;showReview();}
 $('pl-review-preview').onclick=()=>run(async()=>{const target=reviewTarget();if(!target)throw Error('Aktueller gespeicherter Testplan erforderlich');reviewPreview=null;showReview();const result=await api(reviewUrl(target)+'/review-preview',{synthetic:true,expected_revision:target.revision});if(!sameReviewTarget(target,reviewTarget())||result.subject_revision!==target.revision)return;if(result.stored!==false||result.clinical_ready!==false||result.physician_verified!==false||result.forecast_ready!==false)throw Error('Abweichender Teststatus');reviewPreview={target,result};showReview();});
 $('pl-review-save').onclick=()=>run(async()=>{const target=reviewTarget();if(!target)throw Error('Gespeicherten Testplan auswählen und aktuellen Stand laden');const r=await api(reviewUrl(target)+'/review',{synthetic:true,expected_revision:target.revision,decision:$('pl-review-decision').value,source_ref:$('pl-review-source').value,documented_on:$('pl-review-date').value,reason:$('pl-review-reason').value});if(target.kind==='workspace'){if(!adoptRevision(target.id,r))return;restoreWorkspace({id:target.id,current:r});}else{if(!sameReviewTarget(target,reviewTarget())||r.plan_id!==target.plan_id)return;revision=r.revision;clearReview();setStandaloneReview(target.scope,r);}$('pl-result').textContent='Test-Bewertung gespeichert. Medizinische Freigabe bleibt gesperrt.';});
 $('pl-review-history').onclick=()=>run(async()=>{const target=reviewTarget();if(!target)throw Error('Aktueller gespeicherter Testplan erforderlich');const rows=await api(reviewUrl(target)+'/reviews');if(!sameReviewTarget(target,reviewTarget()))return;reviewHistory=rows;showReview();});
 $('pl-work-load').onclick=()=>run(async()=>{const wid=$('sim-workspace').value;if(!$('sim-toggle').checked||!wid)throw Error('Globales Szenario auswählen und Simulator einschalten');const discard=draftBackup.prepareDiscard('planning',wid);const w=await api(`simulator/workspaces/${wid}`);if(!$('sim-toggle').checked||$('sim-workspace').value!==wid)return;if(!observeWorkspaceRead(w,wid,true))throw Error('Veraltete Antwort – erneut laden');restoreWorkspace(w);await backupStatus($('pl-backup-status'),()=>afterMutation(discard(),()=> 'Lokale Sicherung verworfen.'));});

 function changeEvent(i,action,value){const next=editDraftEvent(events,previewGenerated,i,action,value);events=next.events;previewGenerated=next.generated;render();autoSearch();}
 function render(){planningDirty=true;clearModel();invalidateSearch();week();renderCalendar($('pl-calendar'),events);const root=$('pl-events');root.replaceChildren();events.forEach((e,i)=>{const li=document.createElement('li');li.textContent=`${e.at} · ${e.kind} ${e.product_id||''} ${e.half_units?e.half_units/2+' Tabletten':''} `;const b=document.createElement('button');b.textContent=e.locked?'Gesperrt – entsperren':'Entfernen';if(e.locked)b.title='Bei bereits gespeicherten Ereignissen Entsperrung separat speichern, dann ändern.';b.onclick=()=>{try{changeEvent(i,e.locked?'unlock':'remove');}catch(err){$('pl-result').textContent=err.message;}};li.append(b);root.append(li);});$('pl-result').textContent='Entwurf geändert – Ergebnisse werden neu geprüft.';autoCheck();publishDraft();}
 const body=()=>({synthetic:true,timezone:$('pl-zone').value,events,plan_id,revision});
 async function run(fn){if(busy)return;if(scenarioContextGuard.transitioning()){$('pl-result').textContent='Szenariowechsel läuft – anschließend erneut öffnen.';return;}busy=true;const controls=[...$('planning').querySelectorAll('button,input,select,textarea')].map(e=>[e,e.disabled]);controls.forEach(([e])=>e.disabled=true);try{await fn();}catch(e){$('pl-result').textContent=e.message;}finally{busy=false;controls.forEach(([e,was])=>e.disabled=was);patternMode();renderSimulatorDraft();}}
 $('pl-kind').onchange=()=>{$('pl-product-box').hidden=$('pl-kind').value!=='medication';};
 $('pl-add').onclick=()=>{const kind=$('pl-kind').value;const e={event_id:newPlanningEventId(),kind,at:$('pl-at').value,locked:!$('pl-unlock').checked};if(kind==='medication'){e.product_id=$('pl-product').value;e.half_units=Number($('pl-parts').value);}events.push(e);render();autoSearch();};
 $('pl-import-medication-plans').onclick=()=>run(async()=>{
  const scope=$('pl-scope').value,start=$('pl-monday').value,timezone=$('pl-zone').value,token=workspaceToken,initial=structuredClone(events);
  if(!scope||!start)throw Error('Testbereich und Wochenbeginn auswählen.');
  if(workspaceMedicationLocked)throw Error('Medikation im Szenario gesperrt.');
  if(token&&scenarioRevisions.revision(token.id)!==token.revision)throw Error('Neuere Szenariorevision – zuerst abgleichen.');
  if(previewGenerated.size)throw Error('Berechnete Variante zuerst bewusst verwerfen; bestehende Ereignisse werden nicht überschrieben.');
  const r=await api(base()+'/project-medication-plans',{synthetic:true,start,days:7,timezone});
  if(scope!==$('pl-scope').value||start!==$('pl-monday').value||timezone!==$('pl-zone').value||token!==workspaceToken||!equalDraft(initial,events)||(token&&scenarioRevisions.revision(token.id)!==token.revision)||workspaceMedicationLocked||previewGenerated.size)throw Error('Planung während Import geändert – Entwurf unverändert.');
  if(r.stored!==false||r.synthetic!==true||r.clinical_ready!==false||r.forecast_ready!==false||r.scope_id!==scope||r.start!==start||r.days!==7||r.timezone!==timezone)throw Error('Abweichender Testplan-Kontext.');
  const merged=mergeProjectedMedicationEvents(events,r.events,{start,days:7,catalog});
  if(merged.added){events=merged.events;render();autoSearch();}else autoCheck();
  $('pl-result').textContent=`${merged.added} Testplanereignisse übernommen; bisherige Ereignisse und Serverrevision unverändert. Konflikte werden erneut geprüft.`;
 });
 $('pl-check').onclick=()=>run(async()=>{const g=++checkSeq,url=base();clearTimeout(checkTimer);clearScreening();$('pl-auto-status').textContent='';const r=await api(url+'/evaluate',body());if(g!==checkSeq||url!==base())return;showScreening(r);renderCalendar($('pl-calendar'),events,r.conflicts);$('pl-result').textContent=JSON.stringify(r,null,2);});
 $('pl-save').onclick=()=>run(async()=>{const scope=$('pl-scope').value,g=optSeq;const result=await api(base()+'/save',body());if(scope!==$('pl-scope').value||g!==optSeq)return;plan_id=result.plan_id;revision=result.revision;if(!workspaceToken&&!$('pl-target').value&&!prefixes.slice(1).some(p=>ingredient(p)&&$(p+'-target').value)&&!$('pl-monday').value&&!$('pl-schedules').value)setPlanningDirty(false);clearReview();setStandaloneReview(scope,result);$('pl-result').textContent=JSON.stringify(result,null,2);});
 $('pl-history').onclick=()=>run(async()=>{const scope=$('pl-scope').value,rows=await api(base()+'/history');if(scope!==$('pl-scope').value)return;const root=$('pl-versions');root.replaceChildren();for(const r of rows){const b=document.createElement('button');b.textContent=`Revision ${r.revision} · ${r.created_at}`;b.onclick=()=>{if(scope!==$('pl-scope').value)return;previewGenerated.clear();events=r.payload.events; $('pl-zone').value=r.payload.timezone;plan_id=r.plan_id;revision=Math.max(...rows.filter(x=>x.plan_id===plan_id).map(x=>x.revision));render();if(r.revision===revision)setStandaloneReview(scope,r);else if(r.result?.planning_review)$('pl-result').textContent='Historische Test-Bewertung (nicht auf aktuellen Entwurf übertragen): '+reviewExplanation(r.result.planning_review,currentLanguage());};root.append(b);}});
 $('pl-search').onclick=()=>run(async()=>{const index=events.findIndex(e=>!e.locked&&e.kind==='medication');if(index<0)throw Error('Kein entsperrtes Medikament');const times=$('pl-times').value.split(/\n/).map(x=>x.trim()).filter(Boolean);const r=await api(base()+'/time-variants',{...body(),choices:[{index,times}]});variantTextNodes=[];showComparison(r.variants);$('pl-result').textContent=JSON.stringify(r,null,2);const root=$('pl-alternatives');root.replaceChildren();r.variants.forEach((v,i)=>{const b=document.createElement('button');b.textContent=`Testvariante ${i+1} übernehmen`;b.onclick=()=>{const projection=timeVariantProjection(v,events,previewGenerated);events=projection.events;previewGenerated=projection.generated;render();root.replaceChildren();};root.append(b);});});
 const previewEligible=()=>!planningDirty&&activeSelection&&modelContextCurrent(activeSelection);
 function calculateModel(preview=false){return run(async()=>{
  if(!$('sim-toggle').checked)throw Error('Globalen Simulator einschalten');
  if(!$('pl-confirm').checked)throw Error('Chemische Annahmen bestätigen');
  if(preview&&!previewEligible())throw Error('Aktuelle gespeicherte Testvariante auswählen');
  const selection=activeSelection?{...activeSelection}:null;
  if(selection&&!modelContextCurrent(selection))throw Error('Szenariorevision neu laden');
  clearModel(true);const g=modelSeq;
  const req={synthetic:true,confirm_chemical_assumptions:true,duration:Number($('pl-duration').value)};
  $('pl-model-status').textContent=preview?'Forschungsvorschau wird berechnet (ohne Speicherung) …':'Forschungslauf wird berechnet und gespeichert …';
  try{
   const suffix=preview?'model-preview':'model-run';
   const r=selection?await api(`planning/workspaces/${selection.id}/${selection.revision}/${suffix}`,req):await api(base()+'/model-run',{...body(),...req});
   if(g!==modelSeq||!$('sim-toggle').checked)return;
   const d=r.result,c=d?.planning_context;
   if(!d||d.clinical_ready!==false||d.forecast!==null||c?.plan?.duration!==req.duration||(preview&&r.stored!==false))throw Error('Abweichender Forschungsmodellstatus');
   if(selection&&(!modelContextCurrent(selection)||c.workspace_id!==selection.id||c.revision!==selection.revision||c.variant!==selection.variant))throw Error('Abweichender Modellkontext – neu laden');
   model=d;sharedCursor.setAnchor('planning',model.planning_context.start_utc);t=Math.min(sharedCursor.position('planning'),model.points.at(-1).hour);$('pl-time').max=model.points.at(-1).hour;$('pl-playback').hidden=false;modelView();sharedCursor.refresh();
   $('pl-model-status').textContent=`${preview?'Ungespeicherte Forschungsvorschau':'Forschungslauf gespeichert'} · ${selection?'Testrevision '+selection.revision:'Künstlicher Einzelplan'} · ${req.duration} h · keine medizinische Freigabe.`;
   $('pl-result').textContent=JSON.stringify({...(preview?{stored:false}:{id:r.id}),diagnostics:d.diagnostics,limitations:d.limitations},null,2);
  }catch(e){if(g===modelSeq){clearModel();$('pl-model-status').textContent=e.message;}}
 });}
 $('pl-model').onclick=()=>calculateModel(false);$('pl-preview').onclick=()=>calculateModel(true);
 $('pl-confirm').onchange=()=>{if(!$('pl-confirm').checked)clearModel();};
 $('pl-preview-auto').onchange=()=>{
  if(!$('pl-preview-auto').checked)return;
  if(!previewEligible()||!$('pl-confirm').checked){$('pl-preview-auto').checked=false;$('pl-model-status').textContent='Aktuelle gespeicherte Testvariante und chemische Bestätigung erforderlich.';return;}
  return calculateModel(true);
 };

 function reset(){ previewGenerated.clear();optimizerSettings={};$('pl-alternatives').replaceChildren();events=[];revision=0;plan_id=null;$('pl-versions').replaceChildren();render();}
 for(const id of ['pl-search-mode','pl-zone','pl-target','pl-period','pl-monday','pl-schedules','pl-stock','pl-opt-ingredient','pl-opt-products','pl-second-ingredient','pl-second-products','pl-second-target','pl-second-period','pl-second-stock','pl-auto-opt',...prefixes.slice(2).flatMap(p=>['ingredient','products','target','period','stock'].map(k=>p+'-'+k))])$(id).addEventListener('change',()=>{clearModel();autoSearch();});
 for(const id of ['pl-target','pl-second-target',...prefixes.slice(2).map(p=>p+'-target')])$(id).addEventListener('input',()=>{clearModel();autoSearch();});
 $('pl-times').addEventListener('change',()=>{clearModel();invalidateSearch();setPlanningDirty(true);});
 for(const id of ['pl-at','pl-kind','pl-product','pl-parts','pl-unlock'])$(id).addEventListener('change',()=>{if(planningDirty)publishDraft();});
 $('pl-zone').addEventListener('change',autoCheck);$('pl-duration').addEventListener('change',()=>{
  if($('pl-preview-auto').checked&&$('pl-confirm').checked&&previewEligible()){calculateModel(true);return;}
  clearModel();
 });let lastScope='';
 $('pl-scope').onchange=()=>{if(planningDirty){$('pl-scope').value=lastScope;$('pl-result').textContent='Ungespeicherter Entwurf – zuerst speichern oder ausdrücklich neu laden.';return;}lastScope=$('pl-scope').value;restoring=true;try{reset();setPlanningDirty(false);}finally{restoring=false;publishDraft();}};
 $('pl-new').onclick=()=>{if(busy||scenarioContextGuard.transitioning())return;const token=workspaceToken;restoring=true;try{reset();$('pl-target').value='';$('pl-second-target').value='';$('pl-monday').value='';$('pl-schedules').value='';secondOptions('');for(const c of $('pl-hours').querySelectorAll('input'))c.checked=false;restoreDaily();$('pl-pattern-mode').value='explicit';$('pl-search-mode').value='standard';patternMode();week();setPlanningDirty(false);showWorkspace();$('pl-result').textContent='Editor zurückgesetzt; gespeicherte Revision unverändert.';}finally{restoring=false;scenarioDrafts.clear('planning');}const result=token?backupStatus($('pl-backup-status'),()=>afterMutation(draftBackup.discard('planning',token.id),()=>'Lokale Sicherung verworfen.')):true;return afterMutation(result,renderSimulatorDraft);};
 $('pl-import-simulator').onclick=()=>{try{
  const {r,match,prefix}=simulatorTransferRequest(),f=fieldsPrefix(prefix);
  if(!draftTransferComparison(r,ingredient(prefix)?optimizer(prefix):null).length)throw Error('Keine nominale Änderung.');
  if(!match){const selected=prefixes.map(ingredient);selected[prefixes.indexOf(prefix)]=r.ingredient_id;refreshGroupOptions(selected);}
  optimizerSettings[prefix]=r;products(prefix,r.choices);$(f+'-target').value=r.target;$(f+'-period').value=r.period;$(f+'-stock').checked=r.enforce_stock;
  clearModel();autoSearch();autoCheck();$('pl-result').textContent='Wirkstoffvorgabe als lokaler Testentwurf übernommen. Zeitmuster und explizite Ereignisse bleiben erhalten; keine gespeicherte Revision.';
 }catch(e){$('pl-result').textContent=e.message;}};
 function validateRecovery(d,baseline){
  indexPlanningEventIds(d.events);
  if(!scopesCache.some(s=>s.id===d.scope&&s.baseline_id===baseline)||!Array.isArray(d.events)||!Array.isArray(d.generated)||d.generated.some(i=>!Number.isInteger(i)||i<0||i>=d.events.length)||!Array.isArray(d.requests)||d.requests.length<1||d.requests.length>8||new Set(d.requests.map(r=>r.ingredient_id)).size!==d.requests.length||d.requests.some(r=>r.synthetic!==true||!['week','day'].includes(r.period)||typeof r.target!=='string'||!catalog.some(p=>p.ingredient_id===r.ingredient_id)||!Array.isArray(r.choices)||r.choices.some(c=>!catalog.some(p=>p.id===c.product_id&&p.ingredient_id===r.ingredient_id&&[1,2].includes(c.denominator)&&p.split_denominator%c.denominator===0)))||d.events.some(e=>typeof e.at!=='string'||typeof e.kind!=='string'||(e.kind==='medication'&&(!catalog.some(p=>p.id===e.product_id)||!Number.isInteger(e.half_units)||e.half_units<1||e.half_units>200)))||!d.fields||backupFields.some(id=>typeof d.fields[id]!=='string')||!d.checks||backupChecks.some(id=>typeof d.checks[id]!=='boolean')||!Array.isArray(d.hours)||d.hours.some(h=>!Number.isInteger(h)||h<0||h>23)||!Array.isArray(d.daily)||d.daily.length!==7||d.daily.some(r=>!Array.isArray(r)||r.some(h=>!Number.isInteger(h)||h<0||h>23))||!Number.isInteger(d.revision)||d.revision<0||(d.plan_id!==null&&typeof d.plan_id!=='string'))throw Error('Lokaler Entwurf nicht mit aktuellem Testkatalog vereinbar.');
 }
 function applyRecovery(d){
  restoring=true;try{reset();$('pl-scope').value=d.scope;lastScope=d.scope;for(const id of backupFields)$(id).value=d.fields[id];for(const id of backupChecks)$(id).checked=d.checks[id];$('pl-kind').onchange();restoreGroups(d.requests);for(const c of $('pl-hours').querySelectorAll('input'))c.checked=d.hours.includes(Number(c.value));restoreDaily(d.daily);patternMode();events=d.events;previewGenerated=new Set(d.generated.map(i=>events[i]));plan_id=d.plan_id;revision=d.revision;render();}finally{restoring=false;publishDraft(true);} }
 $('pl-backup-load').onclick=()=>run(async()=>{if(!workspaceToken||planningDirty||!$('sim-toggle').checked)throw Error('Zuerst gespeicherten Szenariokontext laden; lokaler Editor muss unverändert sein.');const token=workspaceToken;if(token.id!==$('sim-workspace').value||scenarioRevisions.revision(token.id)!==token.revision)throw Error('Neuere Revision oder anderer Kontext vorhanden.');backupStatus($('pl-backup-status'),()=>{const d=draftBackup.restore('planning',token,data=>validateRecovery(data,workspaceBaseline));if(!d)return 'Keine lokale Sicherung.';applyRecovery(d);return 'Lokaler Testentwurf wiederhergestellt – Konfliktprüfung aktualisiert, keine gespeicherte Revision.';});});
 const mergePanel=$('pl-rebase-conflicts');
 async function rebasePlanning(resolutions={},expected=null){
  if(!workspaceToken||busy||!$('sim-toggle').checked)return;
  const token=workspaceToken,id=token.id;let record;
  try{if(id!==$('sim-workspace').value)throw Error('Abweichender Szenariokontext.');record=draftBackup.read('planning',id);if(!record)throw Error('Keine lokale Sicherung.');if(planningDirty&&!equalDraft(record.data,planningDraftData()))throw Error('Aktueller Entwurf ist nicht vollständig lokal gesichert.');}catch(e){$('pl-result').textContent=e.message;return;}
  const transition=scenarioContextGuard.begin('rebase');if(transition.error){$('pl-result').textContent=transition.error;return;}
  const controls=['sim-toggle','sim-workspace','sim-create'].map(id=>[$(id),$(id).disabled]);const panels=['planning','sim-edit'].map(id=>[$(id),$(id).inert]);
  controls.forEach(([e])=>e.disabled=true);panels.forEach(([e])=>e.inert=true);busy=true;mergePanel.replaceChildren();
  try{
   const path=`simulator/workspaces/${id}`,[w,revisions]=await Promise.all([api(path),api(path+'/revisions')]);
   if(!$('sim-toggle').checked||$('sim-workspace').value!==id||!equalDraft(workspaceToken,token))throw Error('Szenariokontext geändert.');
   const original=historicalBase(w,revisions,record.context,scenarioRevisions.revision(id));
   if(w.baseline_id!==workspaceBaseline)throw Error('Ausgangsakte geändert.');
   if(!observeWorkspaceRead(w,id))throw Error('Neuere Revision vorhanden.');
   validateRecovery(record.data,w.baseline_id);
   const inspected=structuredClone({record,original,current:w.current});
   if(expected&&!equalDraft(inspected,expected))throw Error('Vergleichsstände geändert – neue Konfliktprüfung erforderlich.');
   const merged=rebasePlanningDraft(original,record.data,w.current.payload,resolutions);
   if(merged.conflicts.length){
    if(merged.details?.length)renderDraftConflicts(mergePanel,merged.details,choices=>rebasePlanning(choices,inspected),()=>{$('pl-result').textContent='Alle Widersprüche ausdrücklich auflösen.';});
    throw Error('Planungskonflikt – Sicherung unverändert: '+merged.conflicts.join(', '));
   }
   if(!observeWorkspaceRead(w,id,true))throw Error('Neuere Revision vorhanden.');
   validateRecovery(merged.data,w.baseline_id);
   const next={id,revision:w.current.revision};await draftBackup.rebase('planning',record,next,merged.data);
   if(!observeWorkspaceRead(w,id,true))throw Error('Neuere Revision vorhanden; lokale Sicherung erhalten.');
   workspaceToken=next;workspaceBaseline=w.baseline_id;workspaceMedicationLocked=w.current.payload.medication_locked;
   applyRecovery(merged.data);if(merged.changes&&!merged.data.generated.length)autoSearch();showWorkspace();$('pl-backup-status').textContent='Testentwurf auf Revision '+next.revision+' abgeglichen. Keine Serverrevision erzeugt; Konfliktprüfung erneuert.';
  }catch(e){$('pl-result').textContent=e.message;}finally{busy=false;transition.release();controls.forEach(([e,v])=>e.disabled=v);panels.forEach(([e,v])=>e.inert=v);showWorkspace();}
 }
 $('pl-backup-rebase').onclick=()=>rebasePlanning();
 $('pl-backup-discard').onclick=()=>{if(!workspaceToken||planningDirty||busy||scenarioContextGuard.transitioning())return;return afterMutation(backupStatus($('pl-backup-status'),()=>afterMutation(draftBackup.discard('planning',workspaceToken.id),()=>'Lokale Sicherung verworfen; Server unverändert.')),renderSimulatorDraft);};
 return ()=>run(async()=>{const oldScope=$('pl-scope').value;const [scopes,productsCatalog]=await Promise.all([api('health/simulations'),api('medications/catalog')]);if(loaded&&planningDirty&&oldScope&&!scopes.some(s=>s.id===oldScope))throw Error('Lokaler Testbereich nicht verfügbar – Entwurf erhalten');if(loaded&&planningDirty&&prefixes.some(prefix=>ingredient(prefix)&&!productsCatalog.some(p=>p.ingredient_id===ingredient(prefix))))throw Error('Wirkstoff nicht verfügbar – Entwurf erhalten');catalog=productsCatalog;scopesCache=scopes;const oldIngredient=$('pl-opt-ingredient').value;options($('pl-scope'),[...(loaded&&!oldScope?[{value:'',label:'Testbereich auswählen'}]:[]),...scopes.map(s=>({value:s.id,label:s.label}))],oldScope);options($('pl-product'),catalog.map(p=>({value:p.id,label:`${p.name} · ${p.strength} ${p.unit}`})));options($('pl-opt-ingredient'),[...new Map(catalog.map(p=>[p.ingredient_id,{value:p.ingredient_id,label:p.ingredient}])).values()],oldIngredient);if(!loaded||oldIngredient!==$('pl-opt-ingredient').value){products();secondOptions();}else refreshGroupOptions();if(!loaded){restoring=true;try{reset();setPlanningDirty(false);}finally{restoring=false;publishDraft();}}else if(oldScope!==$('pl-scope').value){if(planningDirty)throw Error('Lokaler Testbereich nicht verfügbar – Entwurf erhalten');restoring=true;try{reset();setPlanningDirty(false);}finally{restoring=false;publishDraft();}}lastScope=$('pl-scope').value;loaded=true; $('pl-model-controls').hidden=!$('sim-toggle').checked;await refreshWorkspace();});
}
