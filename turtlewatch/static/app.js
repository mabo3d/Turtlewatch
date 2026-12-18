import {commitLanguage,renderLanguage,explanation,moduleNote} from './language.js';
import {observeModelDependencies} from './model_dependencies.js';
import {planningUI} from "./planning.js";
import {calibrationUI} from "./calibration_extended.js";
import {sharedCursor} from "./cursor.js";
import {systemicUI} from "./systemic.js";
import {absorptionUI} from "./absorption.js";
import {simthyrUI} from './simthyr.js';
import {timelineUI} from './timeline.js';
import {simulatorUI} from './simulator.js';
import {optimizerUI} from './optimizer.js';
import {medicationUI} from './medication.js';
import {createStore} from './state.js';
import {options,numericControl} from './controls.js';
import {exists as privateVaultExists,save as savePrivateVault,unlock as unlockPrivateVault,exportEncrypted as exportPrivateVault,importEncrypted as importPrivateVault,clear as clearPrivateVault} from './secure_store.js';
import {simulatePrivate} from './private_simulator.js';
import {analyzePersonalZone} from './personal_zone.js';
import {initWidgetLayout} from './widget_layout.js';
import {initWidgetHelp} from './widget_help.js';
import {savedScenarioDoses} from './scenario_transfer.js';
const store=createStore(),$=id=>document.getElementById(id);
let busy=false,page='overview',generation=0,offset=0,entries=[],privateSession=null,privateSessionSave=null,privateSimulatorRestore=()=>{},privateJournalRestore=()=>{},privateZoneRefresh=()=>{};
const chosen={records:'',simulations:''};
const message=t=>$('message').textContent=t;
const SETTINGS_CACHE_KEY='turtlewatch-settings-cache';
const STATUS_CACHE_KEY='turtlewatch-status-cache';
const readCache=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const writeCache=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
function connectivity(){const offline=!navigator.onLine;document.body.dataset.connection=offline?'offline':'online';if(offline)message('Offline: Private Daten, Simulator und verschlüsseltes Journal bleiben verfügbar; Server-Testmodule sind pausiert.');}
window.addEventListener('online',()=>{connectivity();message('Online: Server-Testmodule können wieder geladen werden.');});
window.addEventListener('offline',connectivity);
async function api(url,body){
 try{
  const res=await fetch('/api/v1/'+url,body===undefined?{}:{method:url==='settings'?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!res.ok){const b=await res.json().catch(()=>({}));throw Error(b.error?.message||b.detail||`HTTP ${res.status}`);}
  return res.json();
 }catch(error){
  if(error instanceof TypeError)throw Error('Server nicht erreichbar. Private Funktionen bleiben lokal verfügbar.');
  throw error;
 }
}
function settingsLock(v){busy=v;$('level').disabled=v||!store.get().settings;$('save').disabled=v||!store.get().settings;$('reload').disabled=v;}
store.subscribe(s=>{if(s.settings){$('level').value=String(s.settings.language_level);commitLanguage(s.settings.language_level);renderLanguage(document);document.dispatchEvent(new CustomEvent('tw-language-level',{detail:s.settings.language_level}));}if(s.status){$('version').textContent='Version '+s.status.version;$('modules').replaceChildren(...s.status.modules.map(m=>{const e=document.createElement('div');e.className='module';e.textContent=m.name;const note=document.createElement('small');note.textContent=moduleNote(m.name);e.append(note);return e;}));}});
async function load(){
 if(busy)return;settingsLock(true);
 try{
  const [settings,status]=await Promise.all([api('settings'),api('status')]);
  writeCache(SETTINGS_CACHE_KEY,settings);writeCache(STATUS_CACHE_KEY,status);
  store.set({settings,status});message('Einstellungen geladen.');
 }catch(e){
  const settings=readCache(SETTINGS_CACHE_KEY),status=readCache(STATUS_CACHE_KEY);
  if(settings||status){
   store.set({settings:settings??store.get().settings??{language_level:2,revision:0},status:status??store.get().status});
   message('Server nicht erreichbar – letzter lokaler Stand geladen. Private Funktionen bleiben verfügbar.');
  }else{
   store.set({settings:null});
   message(navigator.onLine?e.message:'Offline: private App-Funktionen bleiben verfügbar; Serverdaten sind nicht geladen.');
  }
 }finally{settingsLock(false);}
}
$('level').onchange=()=>{$('description').textContent=explanation('settings',Number($('level').value));};
$('save').onclick=async()=>{
 if(busy)return;settingsLock(true);
 try{
  const settings=await api('settings',{language_level:Number($('level').value),revision:store.get().settings.revision});
  writeCache(SETTINGS_CACHE_KEY,settings);store.set({settings});message('Einstellungen gespeichert.');
 }catch(e){
  if(e?.message==='Server nicht erreichbar. Private Funktionen bleiben lokal verfügbar.'){
   const fallback={language_level:Number($('level').value),revision:store.get().settings.revision};
   writeCache(SETTINGS_CACHE_KEY,fallback);store.set({settings:fallback});
   message('Server nicht erreichbar – Sprachstufe lokal gesichert.');
  }else message(e.message);
 }finally{settingsLock(false);}
};$('reload').onclick=load;
const isHealth=()=>['records','simulations'].includes(page);
function healthLock(v){for(const id of ['scope','refresh','create','baseline','sample','history','more','lab-save'])$(id).disabled=v; if(!v){$('sample').disabled=!chosen[page];$('lab-save').disabled=!chosen[page];$('create').disabled=page==='simulations'&&!$('baseline').value;}}
const loadPlanning=planningUI(api);
const loadMedication=medicationUI(api,message);
const optimizerPrivateStore={read:async()=>privateSession?.optimizer_inventory||{},write:async data=>{if(!privateSessionSave)throw Error('Privaten Gerätespeicher zuerst entsperren.');privateSession={...privateSession,optimizer_inventory:data};await privateSessionSave(privateSession);}};
const loadOptimizer=optimizerUI(api,optimizerPrivateStore);
const loadSimulator=simulatorUI(api,navigate);
timelineUI(api);
simthyrUI(api);
absorptionUI(api);
systemicUI(api);
calibrationUI(api);
$('shared-clock').onchange=()=>sharedCursor.setEnabled($('shared-clock').checked);
observeModelDependencies(()=>sharedCursor.reset());
initWidgetLayout();
initWidgetHelp();
function navigate(p){generation++;page=p;$('lab-prev').value='';if(p==='planning')loadPlanning();if(p==='medications')loadMedication();if(p==='optimizer')loadOptimizer();if(p==='knowledge')loadKnowledge();if(p==='sandbox')loadSimulator();for(const e of document.querySelectorAll('.page'))e.hidden=e.id!==(isHealth()?'health':p);for(const b of document.querySelectorAll('nav button')){if(b.dataset.page===p)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}document.dispatchEvent(new CustomEvent('tw-navigation',{detail:p}));if(!navigator.onLine&&!['overview','settings','sandbox'].includes(p))message('Offline: dieses Modul benötigt die Server-Testdaten und ist vorübergehend nicht verfügbar.');if(isHealth()){ $('health-title').textContent=p==='records'?'Test-Gesundheitsakte · Ausgangsdaten':'Test-Simulation · getrennte Kopie';$('baseline-box').hidden=p!=='simulations';$('events').replaceChildren();$('scope-info').textContent='';options($('scope'),[]);if(navigator.onLine)refresh();}}
function organizeNavigation(){const nav=document.querySelector('nav[aria-label="Hauptnavigation"]');if(!nav||nav.dataset.organized)return;const groups=[['Start',['overview']],['Gesundheit & Simulator',['records','sandbox','simulations']],['Medikation & Planung',['medications','optimizer','planning']],['Wissen & Forschung',['knowledge','research']],['Einstellungen & Werkzeuge',['settings','controls']]],buttons=new Map([...nav.querySelectorAll(':scope > button')].map(button=>[button.dataset.page,button]));nav.replaceChildren();for(const [title,pages] of groups){const group=document.createElement('details');group.className='nav-group';if(title==='Start')group.open=true;const summary=document.createElement('summary');summary.textContent=title;group.append(summary,...pages.map(page=>buttons.get(page)).filter(Boolean));nav.append(group);}nav.dataset.organized='true';}
organizeNavigation();
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>navigate(b.dataset.page);
function field(parent,name,value){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value??'Nicht hinterlegt';parent.append(dt,dd);}
const quantity=q=>q?`${q.value} ${q.unit}`:'–';const bounds=r=>r?`${quantity(r.low)} bis ${quantity(r.high)}`:'Nicht hinterlegt';
function render(){const nodes=entries.map(e=>{const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),d=e.data;h.textContent=d.analyte||d.name||'Profil';p.textContent=d.kind==='lab'?`${quantity(d.quantity)} · Referenz: ${bounds(d.reference_range)}`:d.kind==='target'?`${d.category}: ${bounds(d.bounds)}`:`Typ: ${d.kind}`;const info=document.createElement('p');info.textContent=`${e.effective_at} · ${{unreviewed:'Ungeprüft',confirmed:'Bestätigt (Test)',rejected:'Abgelehnt'}[e.review]}`;const details=document.createElement('details'),summary=document.createElement('summary'),dl=document.createElement('dl');summary.textContent='Herkunft und Details';field(dl,'Quelle',e.source.reference);field(dl,'Quellenart',e.source.kind);field(dl,'Fundstelle',e.source.location);field(dl,'Dokumentdatum',e.source.document_at);field(dl,'Importdatum',e.source.imported_at);field(dl,'Erfasst',e.recorded_at);field(dl,'Probenentnahme',d.sample_at);field(dl,'Messzeitpunkt',d.measured_at);field(dl,'Befunddatum',d.report_at);field(dl,'Vorgänger',e.supersedes);field(dl,'Snapshot-Quelle',e.source.snapshot_event_id);field(dl,'Originaldaten',JSON.stringify(d));details.append(summary,dl);card.append(h,p,info,details);if(d.kind==='lab'){const b=document.createElement('button');b.textContent='Als Korrektur laden';b.onclick=()=>{const t=new Date(e.effective_at);$('lab-name').value=d.analyte;$('lab-value').value=d.quantity.value;$('lab-unit').value=d.quantity.unit;$('lab-low').value=d.reference_range?.low?.value??'';$('lab-high').value=d.reference_range?.high?.value??'';$('lab-time').value=new Date(t.getTime()-t.getTimezoneOffset()*60000).toISOString().slice(0,16);$('lab-source').value='TEST-UI';$('lab-review').value='unreviewed';$('lab-prev').value=e.id;$('lab-name').closest('details').open=true;};card.append(b);}return card;});$('events').replaceChildren(...nodes);if(!nodes.length)$('events').textContent='Keine Einträge im ausgewählten Testbereich.';}
async function fetchEvents(g,append=false){const ns=page,id=chosen[ns];if(!append){offset=0;entries=[];}const rows=id?await api(`health/${ns}/${encodeURIComponent(id)}/events?history=${$('history').checked}&limit=100&offset=${offset}`):[];if(g!==generation)return;entries.push(...rows);offset+=rows.length;render();$('more').hidden=rows.length<100;}
async function refresh(){const g=++generation,ns=page;healthLock(true);$('events').replaceChildren();$('more').hidden=true;$('scope-info').textContent='Testbereich wird geladen …';try{const [scopes,records]=await Promise.all([api('health/'+ns),api('health/records')]);if(g!==generation)return;options($('scope'),scopes.map(s=>({value:s.id,label:s.label+' · '+s.id.slice(0,8)})),chosen[ns]);chosen[ns]=$('scope').value;options($('baseline'),records.map(s=>({value:s.id,label:s.label+' · '+s.id.slice(0,8)})));const s=scopes.find(s=>s.id===chosen[ns]);$('scope-info').textContent=s?`Bereich: ${s.id}${s.baseline_id?' · Ausgangsakte: '+s.baseline_id:''}`:'Kein Testbereich vorhanden.';await fetchEvents(g);}catch(e){if(g===generation){chosen[ns]='';options($('scope'),[]);options($('baseline'),[]);$('scope-info').textContent='Testbereich konnte nicht geladen werden.';message(e.message);}}finally{if(g===generation)healthLock(false);}}
$('scope').onchange=()=>{$('lab-prev').value='';chosen[page]=$('scope').value;refresh();};$('refresh').onclick=refresh;$('history').onchange=refresh;
$('more').onclick=async()=>{const g=++generation;healthLock(true);try{await fetchEvents(g,true);}catch(e){if(g===generation)message(e.message);}finally{if(g===generation)healthLock(false);}};
async function mutate(fn){const g=++generation,ns=page;healthLock(true);try{const result=await fn(ns);if(g!==generation)return;if(result?.kind=== 'record'||result?.kind==='simulation')chosen[ns]=result.id;message('Künstliche Testdaten gespeichert.');}catch(e){if(g===generation)message(e.message);}finally{if(g===generation)await refresh();}}
$('create').onclick=()=>mutate(ns=>api('health/'+ns,{label:'TEST-'+crypto.randomUUID().slice(0,8),synthetic:true,...(ns==='simulations'?{baseline_id:$('baseline').value}:{})}));
$('sample').onclick=()=>mutate(ns=>api(`health/${ns}/${chosen[ns]}/events`,{synthetic:true,effective_at:new Date().toISOString(),source:{kind:'synthetic_manual',reference:'TEST-UI'},data:{kind:'lab',analyte:'TEST-ANALYTE',quantity:{value:'2.50',unit:'TEST-U'},reference_range:{low:{value:'1',unit:'TEST-U'},high:{value:'4',unit:'TEST-U'}}}}));
$('lab-new').onclick=()=>{$('lab-prev').value='';$('lab-value').value='';};
$('lab-save').onclick=()=>mutate(async ns=>{const name=$('lab-name').value,source=$('lab-source').value,unit=$('lab-unit').value;if(!name.startsWith('TEST-')||!source.startsWith('TEST-'))throw Error('Nur künstliche Testkennungen');const q=value=>({value,unit});const low=$('lab-low').value,high=$('lab-high').value;const r=await api(`health/${ns}/${chosen[ns]}/events`,{synthetic:true,effective_at:new Date($('lab-time').value).toISOString(),source:{kind:'synthetic_manual',reference:source},review:$('lab-review').value,supersedes:$('lab-prev').value||null,data:{kind:'lab',analyte:name,quantity:q($('lab-value').value),reference_range:low||high?{low:low?q(low):null,high:high?q(high):null}:null}});$('lab-prev').value='';return r;});
async function loadKnowledge(){const out=$('know-results');const filter=$('know-filter').value;out.textContent='Laden …';try{const [facts,sources]=await Promise.all([api('knowledge/facts'+(filter?'?subject='+encodeURIComponent(filter):'')),api('knowledge/sources')]);if(filter!==$('know-filter').value)return;out.replaceChildren();for(const f of facts){const d=document.createElement('details'),h=document.createElement('summary'),p=document.createElement('p'),a=document.createElement('a');h.textContent=f.subject+' · '+f.summary;p.textContent=[f.lower===null?'Keine Zahl':f.lower+' – '+f.upper+' '+f.unit,f.population,f.conditions,f.uncertainty,'Nicht freigegeben',f.locator].join(' · ');const source=sources.find(s=>s.id===f.source_id&&s.revision===f.source_revision);if(source){a.href=source.url;a.textContent=source.title+' ('+source.document_version+') · Quellenrevision '+source.revision+' · Faktrevision '+f.revision;a.target='_blank';a.rel='noopener noreferrer';}else a.textContent='Quellenrevision nicht verfügbar: '+f.source_id+' / '+f.source_revision+' · Faktrevision '+f.revision;const expl=document.createElement('p');expl.dataset.twExplanation=f.lower===null?'knowledge_qualitative':'knowledge_numeric';expl.textContent=explanation(expl.dataset.twExplanation);d.append(h,expl,p,a);out.append(d);}}catch(e){out.textContent=e.message;}}
$('know-filter').onchange=loadKnowledge;
numericControl($('demo'),{id:'demo-value',label:'Test-Stellgröße',min:0,max:10,step:.5,original:5,onChange:v=>{$('derived').textContent=`Abhängige Anzeige: ${v*2}`;}});renderLanguage(document);navigate('overview');load();

$("research-fit").onclick=async()=>{try{const points=Array.from({length:7},(_,i)=>({hour:i,x:i,y:2*i+1+(i===2?1:0)}));$("research-result").textContent=JSON.stringify(await api("research/benchmark",{synthetic:true,train:points.slice(0,5),holdout:points.slice(5)}),null,2);}catch(e){$("research-result").textContent=e.message;}};

function addPrivateDeviceControls(){
  const settingsPage=$('settings');
  if(!settingsPage || $('private-device-card')) return;
  const card=document.createElement('div'); card.id='private-device-card'; card.className='private-card';
  card.innerHTML='<h3>Privater Gerätespeicher</h3><p>Persönliche Angaben werden nur auf diesem Gerät verschlüsselt gespeichert. Es gibt keine automatische Synchronisierung oder Übertragung an andere Geräte.</p>'+
    '<p id="private-status">Status wird geprüft …</p><label><input id="update-on-start" type="checkbox"> Beim Programmstart nach einer verfügbaren Version fragen</label><br>'+
    '<button id="private-setup">Geräte-Setup öffnen</button> <button id="private-reset">App zurücksetzen</button> <button id="private-export">Verschlüsselten Tresor exportieren</button> <button id="private-import">Tresor importieren</button> <input id="private-import-file" type="file" accept="application/json,.json" hidden> <button id="update-check">Nach Update suchen</button>';
  settingsPage.append(card);
  $('private-setup').onclick=()=>showPrivateSetup(false);
  $('private-reset').onclick=async()=>{
    if(!confirm('Alle privaten Angaben, Einstellungen und lokalen Testdaten auf diesem Gerät löschen und das Setup neu starten?'))return;
    try{await api('app/reset',{confirm:true});}
    catch(e){message('Server-Reset fehlgeschlagen: '+e.message);return;}
    try{
      await clearPrivateVault();
      privateSession=null;
      privateSessionSave=null;
      localStorage.clear();
      location.reload();
    }catch(e){message('Lokales Zurücksetzen fehlgeschlagen: '+e.message);}
  };
  $('private-export').onclick=async()=>{try{const text=await exportPrivateVault(),blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='turtlewatch-private-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('private-status').textContent='Verschlüsselter Tresor exportiert. Die Datei enthält keine lesbaren Klartextdaten.';}catch(e){message(e.message);}};
  $('private-import').onclick=()=> $('private-import-file').click();
  $('private-import-file').onchange=async()=>{const file=$('private-import-file').files?.[0];if(!file)return;const password=prompt('Gerätepasswort der verschlüsselten Tresordatei eingeben:');if(password===null)return;try{await importPrivateVault(await file.text(),password);alert('Tresor erfolgreich geprüft und importiert. Die App wird neu geladen.');location.reload();}catch(e){message(e.message);}};
  $('update-check').onclick=checkForUpdate;
  $('update-on-start').checked=localStorage.getItem('turtlewatch-update-on-start')==='1';
  $('update-on-start').onchange=e=>localStorage.setItem('turtlewatch-update-on-start',e.target.checked?'1':'0');
  privateVaultExists().then(v=>$('private-status').textContent=v?'Verschlüsselter Gerätespeicher eingerichtet.':'Noch nicht eingerichtet – das Setup startet automatisch.').catch(e=>$('private-status').textContent=e.message);
}

function addPrivateSimulator(){
  const root=$('sandbox'); if(!root || $('private-simulator-card')) return;
  const card=document.createElement('details'); card.id='private-simulator-card'; card.open=true;
  card.innerHTML='<summary>Privater Gerätesimulator · lokal verschlüsselte Angaben</summary><p>Der Lauf ist erst nach dem Entsperren des privaten Gerätespeichers möglich. Medikamente, Lebensmittel und Aktivitäten werden als zeitabhängige Szenariofaktoren bewertet. Unbekannte Faktoren bleiben Kontext. Es werden keine TSH-, fT4- oder fT3-Werte und keine Dosisempfehlungen berechnet.</p><label>LT4-Menge je Einnahme (µg)<input id="private-t4" type="number" min="0" step="0.001" placeholder="z. B. 50"></label><label>LT3-Menge je Einnahme (µg)<input id="private-t3" type="number" min="0" step="0.001" placeholder="z. B. 5"></label><label>Intervall (Stunden)<input id="private-interval" type="number" min="1" max="720" value="24"></label><label>Zeitraum (Stunden)<input id="private-duration" type="number" min="1" max="8760" value="168"></label><h3>Benutzerdefinierte Einflüsse</h3><p>Beispiele: Calcium, Eisen, Kaffee, Soja, Biotin, PPI, Schlaf, Stress oder Sport. Die Bewertung ist ein Forschungs-/Testmodell.</p><div id="private-factors"></div><button id="private-add-factor" type="button">Einfluss hinzufügen</button><br><button id="private-run">Privaten Testlauf berechnen</button><output id="private-result" aria-live="polite"></output><div class="private-player"><button id="private-play" type="button">▶ Play</button><button id="private-pause" type="button">⏸ Pause</button><button id="private-stop" type="button">⏹ Stopp</button><label>Richtung<select id="private-direction"><option value="1">Vorwärts</option><option value="-1">Rückwärts</option></select></label><label>Geschwindigkeit<select id="private-speed"><option value="1">1×</option><option value="6">6×</option><option value="24">24×</option><option value="168">168×</option></select></label><label>Modellzeit <input id="private-time" type="range" min="0" max="168" step="0.25" value="0"></label><output id="private-time-values" aria-live="polite"></output></div><svg id="private-chart" viewBox="0 0 640 220" width="100%" aria-label="Nominaler und kontextangepasster Verlauf"></svg>';
  root.append(card);
  const savedScenarios=document.createElement('div');savedScenarios.className='private-scenario-picker';savedScenarios.innerHTML='<h3>Gespeicherte Tablettenteiler-Szenarien</h3><p>Übernimmt nur ein lokal gespeichertes mathematisches Szenario in die Simulatoransicht; es ist keine Dosisempfehlung.</p><button type="button" data-private-scenario="0">Szenario 1</button><button type="button" data-private-scenario="1">Szenario 2</button><button type="button" data-private-scenario="2">Szenario 3</button><output id="private-scenario-status" aria-live="polite"></output>';card.insertBefore(savedScenarios,card.querySelector('h3'));
  savedScenarios.querySelectorAll('[data-private-scenario]').forEach(button=>button.onclick=()=>{try{const scenario=privateSession?.optimizer_inventory?.scenarios?.[Number(button.dataset.privateScenario)];if(!scenario)throw Error('Dieses Szenario wurde noch nicht gespeichert.');const mapped=savedScenarioDoses(scenario);$('private-t4').value=mapped.doses.t4||0;$('private-t3').value=mapped.doses.t3||0;$('private-scenario-status').textContent=`Szenario ${Number(button.dataset.privateScenario)+1} übernommen. Bitte vor dem Lauf prüfen.${mapped.warning?' '+mapped.warning:''}`;syncAlternative();}catch(error){$('private-scenario-status').textContent=error.message;}});
  const comparison=document.createElement('div');comparison.className='private-comparison';comparison.innerHTML='<h3>Hypothetische Vergleichsdosis</h3><label>LT4 Vergleich (µg)<input id="private-alt-t4" type="number" min="0" step="0.001" placeholder="z. B. 25"><input id="private-alt-t4-range" type="range" min="0" max="1000" step="0.001" value="25"></label><output id="private-alt-t4-value">25 µg</output><label>LT3 Vergleich (µg)<input id="private-alt-t3" type="number" min="0" step="0.001" placeholder="z. B. 2,5"><input id="private-alt-t3-range" type="range" min="0" max="1000" step="0.001" value="2.5"></label><output id="private-alt-t3-value">2,5 µg</output><p>Die Vergleichsdosis wird nur hypothetisch berechnet und verändert keine gespeicherten Medikationsdaten.</p>';card.insertBefore(comparison,card.querySelector('h3'));
  function syncAlternative(){const t4=Math.max(1000,Number($('private-t4').value||0)*2),t3=Math.max(1000,Number($('private-t3').value||0)*2);$('private-alt-t4-range').max=String(t4);$('private-alt-t3-range').max=String(t3);if(!$('private-alt-t4').value)$('private-alt-t4').value=String(Number($('private-t4').value||0)/2);if(!$('private-alt-t3').value)$('private-alt-t3').value=String(Number($('private-t3').value||0)/2);$('private-alt-t4-range').value=$('private-alt-t4').value||0;$('private-alt-t3-range').value=$('private-alt-t3').value||0;$('private-alt-t4-value').textContent=`${$('private-alt-t4').value||0} µg`;$('private-alt-t3-value').textContent=`${$('private-alt-t3').value||0} µg`;}
  $('private-alt-t4-range').oninput=()=>{$('private-alt-t4').value=$('private-alt-t4-range').value;$('private-alt-t4-value').textContent=`${$('private-alt-t4').value} µg`;};$('private-alt-t3-range').oninput=()=>{$('private-alt-t3').value=$('private-alt-t3-range').value;$('private-alt-t3-value').textContent=`${$('private-alt-t3').value} µg`;};$('private-alt-t4').oninput=()=>{$('private-alt-t4-range').value=$('private-alt-t4').value||0;$('private-alt-t4-value').textContent=`${$('private-alt-t4').value||0} µg`;};$('private-alt-t3').oninput=()=>{$('private-alt-t3-range').value=$('private-alt-t3').value||0;$('private-alt-t3-value').textContent=`${$('private-alt-t3').value||0} µg`;};$('private-t4').oninput=syncAlternative;$('private-t3').oninput=syncAlternative;syncAlternative();
  const factors=$('private-factors');
  function addFactor(){const row=document.createElement('fieldset');row.className='private-factor';row.innerHTML='<legend>Einfluss</legend><label>Art<select class="factor-type"><option value="medication">Medikament</option><option value="food">Lebensmittel</option><option value="activity">Aktivität</option><option value="other">Sonstiges</option></select></label><label>Name<input class="factor-name" maxlength="120" placeholder="z. B. Calcium"></label><label>Startzeit (h)<input class="factor-start" type="number" min="0" max="8760" value="0"></label><label>Dauer (h)<input class="factor-duration" type="number" min="0" max="8760" value="1"></label><label>Menge/Intensität<input class="factor-magnitude" type="number" min="0" max="100000" step="any" value="1"></label><label>Einheit<input class="factor-unit" maxlength="30" placeholder="z. B. mg oder Portion"></label><button type="button" class="factor-remove">Entfernen</button><output class="factor-rating"></output>';row.querySelector('.factor-remove').onclick=()=>row.remove();factors.append(row);}
  $('private-add-factor').onclick=addFactor;addFactor();
  function readFactors(){return [...factors.querySelectorAll('.private-factor')].map(row=>({type:row.querySelector('.factor-type').value,name:row.querySelector('.factor-name').value,startHour:row.querySelector('.factor-start').value,durationHours:row.querySelector('.factor-duration').value,magnitude:row.querySelector('.factor-magnitude').value,unit:row.querySelector('.factor-unit').value})).filter(f=>f.name.trim());}
  function setFactors(values=[]){factors.replaceChildren();for(const f of values){addFactor();const row=factors.lastElementChild;row.querySelector('.factor-type').value=f.type||'other';row.querySelector('.factor-name').value=f.name||'';row.querySelector('.factor-start').value=f.startHour??0;row.querySelector('.factor-duration').value=f.durationHours??1;row.querySelector('.factor-magnitude').value=f.magnitude??1;row.querySelector('.factor-unit').value=f.unit||'';}if(!values.length)addFactor();}
  privateSimulatorRestore=()=>{const s=privateSession?.simulator;if(!s)return;$('private-t4').value=s.t4Dose??'';$('private-t3').value=s.t3Dose??'';$('private-interval').value=s.intervalHours??24;$('private-duration').value=s.durationHours??168;$('private-alt-t4').value=s.compareT4Dose??Number(s.t4Dose||0)/2;$('private-alt-t3').value=s.compareT3Dose??Number(s.t3Dose||0)/2;syncAlternative();setFactors(s.factors||[]);};
  let playback=null,currentHour=0,lastResult=null;
  function draw(results){const base=results?.base||results,alternative=results?.alternative||null,svg=$('private-chart');svg.replaceChildren();if(!base?.points?.length)return;const end=base.points.at(-1).hour,all=[...base.points,...(alternative?.points||[])],max=Math.max(1,...all.map(p=>Math.max(p.combined_nominal,p.t4_effective_nominal+p.t3_effective_nominal))),h=180;const line=(points,key,color,dash='')=>{const values=points.map(x=>`${10+610*x.hour/end},${h-10-160*x[key]/max}`).join(' ');const e=document.createElementNS('http://www.w3.org/2000/svg','polyline');e.setAttribute('points',values);e.setAttribute('fill','none');e.setAttribute('stroke',color);e.setAttribute('stroke-width','2');if(dash)e.setAttribute('stroke-dasharray',dash);svg.append(e);};line(base.points,'combined_nominal','#64748b');line(base.points,'t4_effective_nominal','#c05621');if(alternative){line(alternative.points,'combined_nominal','#4979bb','6 4');line(alternative.points,'t4_effective_nominal','#9b2c2c','6 4');}const point=base.points.reduce((best,p)=>Math.abs(p.hour-currentHour)<Math.abs(best.hour-currentHour)?p:best,base.points[0]),altPoint=alternative?.points.find(p=>p.hour===point.hour)||alternative?.points.reduce((best,p)=>Math.abs(p.hour-point.hour)<Math.abs(best.hour-point.hour)?p:best,alternative.points[0]);const marker=document.createElementNS('http://www.w3.org/2000/svg','line');marker.setAttribute('x1',String(10+610*point.hour/end));marker.setAttribute('x2',String(10+610*point.hour/end));marker.setAttribute('y1','5');marker.setAttribute('y2',String(h));marker.setAttribute('stroke','#111827');marker.setAttribute('stroke-dasharray','4 3');svg.append(marker);$('private-time').max=String(end);$('private-time').value=String(currentHour);$('private-time-values').textContent=`Modellzeit ${point.hour} h · Ausgang angepasst ${(point.t4_effective_nominal+point.t3_effective_nominal).toFixed(3)} µg · Vergleich angepasst ${altPoint?(altPoint.t4_effective_nominal+altPoint.t3_effective_nominal).toFixed(3):'–'} µg · aktive Kontexte ${point.context_count}`;}
  function stop(){if(playback){clearInterval(playback);playback=null;}}
  function advance(){if(!lastResult)return;const end=lastResult.base.points.at(-1).hour,current=Number($('private-time').value),direction=Number($('private-direction').value),speed=Number($('private-speed').value);currentHour=Math.max(0,Math.min(end,current+direction*speed*.25));draw(lastResult);if(currentHour===0||currentHour===end)stop();}
  $('private-play').onclick=()=>{if(!lastResult)return;stop();playback=setInterval(advance,250);};$('private-pause').onclick=stop;$('private-stop').onclick=()=>{stop();currentHour=Number($('private-direction').value)<0?(lastResult?.base?.points.at(-1).hour||0):0;if(lastResult)draw(lastResult);};$('private-time').oninput=()=>{currentHour=Number($('private-time').value);if(lastResult)draw(lastResult);};
  $('private-run').onclick=async()=>{try{if(!privateSession||!privateSessionSave)throw Error('Privaten Gerätespeicher zuerst entsperren.');stop();const compareT4=Number($('private-alt-t4').value||0),compareT3=Number($('private-alt-t3').value||0),scenario={t4Dose:$('private-t4').value,t3Dose:$('private-t3').value,intervalHours:$('private-interval').value,durationHours:$('private-duration').value,factors:readFactors(),compareT4Dose:compareT4,compareT3Dose:compareT3,lastRunAt:new Date().toISOString()},alternative=simulatePrivate({...scenario,t4Dose:compareT4,t3Dose:compareT3}),base=simulatePrivate(scenario);lastResult={base,alternative};currentHour=0;privateSession={...privateSession,simulator:scenario};await privateSessionSave(privateSession);$('private-result').textContent=`${base.points.length} lokale Modellpunkte. Ausgang: ${scenario.t4Dose} µg LT4 / ${scenario.t3Dose} µg LT3 · Vergleich: ${compareT4} µg LT4 / ${compareT3} µg LT3. ${base.factors.length} Einflüsse bewertet. Verschlüsselt gespeichert; keine Blutwert- oder Therapieprognose.`;draw(lastResult);}catch(error){$('private-result').textContent=error.message;}}
  privateSimulatorRestore();
}

function addPrivateJournal(){
  const root=$('sandbox');if(!root||$('private-journal-card'))return;
  const card=document.createElement('details');card.id='private-journal-card';card.open=false;
  card.innerHTML='<summary>Private Gesundheitsdaten · verschlüsselt auf diesem Gerät</summary><p>Diese Einträge werden nur im verschlüsselten Gerätespeicher abgelegt und nicht an den Raspberry Pi, GitHub oder andere Geräte übertragen. Sie sind Beobachtungen und keine automatische Diagnose.</p><div id="private-journal-entries"></div><fieldset><legend>Eintrag hinzufügen</legend><label>Art<select id="private-journal-type"><option value="lab">Laborwert</option><option value="medication">Medikament</option><option value="symptom">Symptom / Befinden</option><option value="factor">Lebensmittel / Aktivität</option></select></label><label>Bezeichnung<input id="private-journal-label" maxlength="120" placeholder="z. B. TSH, Schlafqualität oder Medikament"></label><label>Wert / Notiz<input id="private-journal-value" maxlength="200" placeholder="z. B. 2,1 oder müde"></label><label>Einheit / Zusatzinfo<input id="private-journal-unit" maxlength="40" placeholder="z. B. mIU/L oder morgens"></label><label>Zeitpunkt<input id="private-journal-date" type="datetime-local"></label><button id="private-journal-add" type="button">Eintrag verschlüsselt speichern</button></fieldset><p id="private-journal-status" role="status"></p>';
  root.append(card);
  const out=$('private-journal-entries');
  const read=()=>[...out.querySelectorAll('.private-journal-entry')].map(row=>({id:row.dataset.id,type:row.dataset.type,label:row.dataset.label,value:row.dataset.value,unit:row.dataset.unit,at:row.dataset.at,meta:row.dataset.meta?JSON.parse(row.dataset.meta):undefined}));
  function render(items=[]){out.replaceChildren();for(const item of items){const row=document.createElement('fieldset');row.className='private-journal-entry';Object.entries(item).forEach(([k,v])=>row.dataset[k]=typeof v==='object'?JSON.stringify(v):v??'');const text=document.createElement('span');text.textContent=`${item.at||'ohne Zeitpunkt'} · ${item.type}: ${item.label} · ${item.value}${item.unit?' · '+item.unit:''}`;const remove=document.createElement('button');remove.type='button';remove.textContent='Entfernen';remove.onclick=async()=>{try{if(!privateSessionSave)throw Error('Privaten Gerätespeicher zuerst entsperren.');const next=read().filter(x=>x.id!==item.id);privateSession={...privateSession,journal:next};await privateSessionSave(privateSession);render(next);privateZoneRefresh();$('private-journal-status').textContent='Eintrag entfernt und Tresor aktualisiert.';}catch(e){$('private-journal-status').textContent=e.message;}};row.append(text,remove);out.append(row);}}
  privateJournalRestore=()=>render(privateSession?.journal||[]);
  $('private-journal-add').onclick=async()=>{try{if(!privateSession||!privateSessionSave)throw Error('Privaten Gerätespeicher zuerst entsperren.');const label=$('private-journal-label').value.trim();if(!label)throw Error('Bezeichnung fehlt.');const next=[...read(),{id:crypto.randomUUID(),type:$('private-journal-type').value,label,value:$('private-journal-value').value.trim(),unit:$('private-journal-unit').value.trim(),at:$('private-journal-date').value||new Date().toISOString()}];privateSession={...privateSession,journal:next};await privateSessionSave(privateSession);render(next);$('private-journal-label').value=$('private-journal-value').value=$('private-journal-unit').value=$('private-journal-date').value='';$('private-journal-status').textContent='Eintrag verschlüsselt gespeichert.';}catch(e){$('private-journal-status').textContent=e.message;}};
  privateJournalRestore();
}

function addPrivateDailyCheckin(){
  const root=$('sandbox');if(!root||$('private-checkin-card'))return;
  const card=document.createElement('details');card.id='private-checkin-card';card.open=true;
  card.innerHTML='<summary>Heute kurz dokumentieren</summary><p>Wenige einfache Angaben reichen. Sie werden als persönliche Beobachtung gespeichert und nicht automatisch medizinisch bewertet.</p><div class="private-checkin-grid"><label>Emotion<select id="checkin-emotion"><option value="stabil">Stabil</option><option value="ruhig">Ruhig</option><option value="angespannt">Angespannt</option><option value="ängstlich">Ängstlich</option><option value="niedergeschlagen">Niedergeschlagen</option><option value="gereizt">Gereizt</option></select></label><label>Energie<select id="checkin-energy"><option value="sehr_gut">Sehr gut</option><option value="gut">Gut</option><option value="mittel">Mittel</option><option value="niedrig">Niedrig</option><option value="sehr_niedrig">Sehr niedrig</option></select></label><label>Schlaf<select id="checkin-sleep"><option value="erholsam">Erholsam</option><option value="okay">In Ordnung</option><option value="unruhig">Unruhig</option><option value="schlecht">Schlecht</option><option value="kaum">Kaum geschlafen</option></select></label><label>Stress<select id="checkin-stress"><option value="niedrig">Niedrig</option><option value="mittel">Mittel</option><option value="hoch">Hoch</option><option value="sehr_hoch">Sehr hoch</option></select></label><label>Beschwerden<select id="checkin-symptoms"><option value="keine">Keine</option><option value="leicht">Leicht</option><option value="mittel">Mittel</option><option value="stark">Stark</option></select></label><label>Zeitpunkt<input id="checkin-date" type="datetime-local"></label></div><label>Kurze Notiz (optional)<input id="checkin-note" maxlength="240" placeholder="z. B. ungewöhnlich müde am Vormittag"></label><button id="checkin-save" type="button">Tagescheck speichern</button><h3>Schnellaktionen</h3><div id="checkin-quick"><button type="button" data-quick="Medikament genommen">💊 Medikament genommen</button><button type="button" data-quick="Medikament verspätet genommen">⏱️ Verspätet genommen</button><button type="button" data-quick="Einnahme vergessen">⚠️ Einnahme vergessen</button><button type="button" data-quick="Kaffee oder Calcium/Eisen zeitnah">☕ Kaffee / Mineralstoff</button><button type="button" data-quick="Schlechter Schlaf">🌙 Schlechter Schlaf</button><button type="button" data-quick="Stress oder besondere Belastung">🧠 Stress / Belastung</button><button type="button" data-quick="Sport oder ungewöhnliche Aktivität">🚶 Aktivität</button><button type="button" data-quick="Infekt oder Magen-Darm-Beschwerden">🩺 Infekt / Magen-Darm</button></div><p id="checkin-status" role="status"></p>';
  root.append(card);
  $('checkin-date').value=new Date(new Date().getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
  async function append(entry){if(!privateSession||!privateSessionSave)throw Error('Privaten Gerätespeicher zuerst entsperren.');const next=[...(privateSession.journal||[]),{id:crypto.randomUUID(),...entry}];privateSession={...privateSession,journal:next};await privateSessionSave(privateSession);privateJournalRestore();privateZoneRefresh();}
  $('checkin-save').onclick=async()=>{try{const meta={emotion:$('checkin-emotion').value,energy:$('checkin-energy').value,sleep:$('checkin-sleep').value,stress:$('checkin-stress').value,symptoms:$('checkin-symptoms').value,note:$('checkin-note').value.trim()};const summary=`Emotion: ${meta.emotion}; Energie: ${meta.energy}; Schlaf: ${meta.sleep}; Stress: ${meta.stress}; Beschwerden: ${meta.symptoms}${meta.note?'; Notiz: '+meta.note:''}`;await append({type:'daily_checkin',label:'Tagescheck',value:summary,unit:'Beobachtung',meta,at:new Date($('checkin-date').value).toISOString()});$('checkin-note').value='';$('checkin-status').textContent='Tagescheck verschlüsselt gespeichert.';}catch(e){$('checkin-status').textContent=e.message;}};
  for(const button of $('checkin-quick').querySelectorAll('[data-quick]'))button.onclick=async()=>{try{await append({type:'factor',label:button.dataset.quick,value:'Schnellaktion',unit:'Alltagsereignis',at:new Date().toISOString()});$('checkin-status').textContent=`Gespeichert: ${button.dataset.quick}`;}catch(e){$('checkin-status').textContent=e.message;}};
}

function addPersonalZone(){
  const root=$('sandbox');if(!root||$('private-zone-card'))return;
  const card=document.createElement('details');card.id='private-zone-card';
  card.innerHTML='<summary>Persönlicher beobachteter Wohlfühlbereich</summary><p>Die Auswertung verbindet passende Laborwerte mit Tageschecks. Sie zeigt eine persönliche Beobachtungszone, keinen medizinischen Zielbereich und keine Dosisempfehlung.</p><button id="private-zone-calc" type="button">Beobachtung auswerten</button><div id="private-zone-result" aria-live="polite"></div><details><summary>Wie wird ausgewertet?</summary><p>Ein Laborwert wird nur mit einem Tagescheck innerhalb von drei Tagen verbunden. Als gute Beobachtung gilt ein Tagescheck mit mindestens 70 von 100 Punkten. Wenige oder widersprüchliche Daten bleiben ausdrücklich unsicher.</p></details>';
  root.append(card);
  const out=$('private-zone-result');
  function render(result){out.replaceChildren();const intro=document.createElement('p');intro.textContent=`${result.checkins} Tageschecks · ${result.labs} Laborwerte · ${result.paired_observations} zeitlich verbundene Beobachtungen`;out.append(intro);for(const zone of Object.values(result.zones)){const d=document.createElement('details'),s=document.createElement('summary');s.textContent=`${zone.analyte}: ${zone.observed_range?`${zone.observed_range.low}–${zone.observed_range.high} ${zone.unit}`:'noch keine Zone'} · Vertrauen: ${zone.confidence}`;const p=document.createElement('p');p.textContent=zone.observed_range?`${zone.good_observations} gute Beobachtung(en). ${zone.confidence_reason}. Dieser Bereich wurde beobachtet, nicht medizinisch festgelegt.`:`${zone.paired_observations} passende Beobachtung(en). Für eine vorsichtige Zone sind mindestens drei gute Verknüpfungen nötig.`;d.append(s,p);out.append(d);}for(const warning of result.warnings){const p=document.createElement('p');p.textContent='Hinweis: '+warning;out.append(p);}if(Object.keys(result.factor_summary).length){const p=document.createElement('p');p.textContent='Zeitnah dokumentierte Faktoren: '+Object.entries(result.factor_summary).map(([k,v])=>`${k} (${v})`).join(', ')+'. Das ist kein Ursachennachweis.';out.append(p);}}
  privateZoneRefresh=()=>render(analyzePersonalZone(privateSession?.journal||[]));
  $('private-zone-calc').onclick=()=>privateZoneRefresh();
  privateZoneRefresh();
}

function showPrivateSetup(unlock){
  if($('private-setup-dialog')) $('private-setup-dialog').remove();
  const dialog=document.createElement('dialog'); dialog.id='private-setup-dialog';
  dialog.innerHTML='<form method="dialog" class="private-form"><h2>'+ (unlock?'Gerätespeicher entsperren':'Gerät einrichten') +'</h2>'+
    '<p>Beispiele erscheinen nur als Platzhalter. Keine Angabe ist im Programm vorgegeben.</p>'+
    (unlock?'':'<label>Anzeigename (optional)<input id="private-name" placeholder="z. B. Testperson A"></label><label>Diagnose/Notiz (optional)<input id="private-note" placeholder="z. B. Hashimoto – nur Testeintrag"></label>')+
    '<label>Gerätepasswort<input id="private-password" type="password" autocomplete="new-password" required minlength="8" placeholder="mindestens 8 Zeichen"></label>'+
    (unlock?'':'<label>Passwort wiederholen<input id="private-password2" type="password" autocomplete="new-password" required minlength="8"></label>')+
    '<p id="private-error" role="alert"></p><button value="cancel">Abbrechen</button><button id="private-submit" value="default">Speichern</button></form>';
  document.body.append(dialog); dialog.showModal();
  $('private-submit').onclick=async e=>{e.preventDefault();const password=$('private-password').value;
    try { if(!unlock && password!==$('private-password2').value) throw Error('Die Passwörter stimmen nicht überein.');
      const session=unlock?await unlockPrivateVault(password):await savePrivateVault({version:1,profile:{name:$('private-name').value.trim(),note:$('private-note').value.trim()},preferences:{},created_at:new Date().toISOString()},password);
      privateSession=session.payload;privateSessionSave=session.save;dialog.close();privateSimulatorRestore();privateJournalRestore();privateZoneRefresh(); $('private-status').textContent='Verschlüsselter Gerätespeicher eingerichtet.'; message('Privater Gerätespeicher geöffnet.');
    } catch(error) {$('private-error').textContent=error.message;}
  };
}

async function checkForUpdate(){
  try { const result=await fetch('/version.json',{cache:'no-store'}); if(!result.ok) throw Error('Versionsprüfung nicht verfügbar.'); const info=await result.json();
    if(!info.update_available){ message('Aktuelle Version '+info.version+'. Keine neue Version verfügbar.'); if(navigator.serviceWorker?.getRegistration) (await navigator.serviceWorker.getRegistration())?.update(); return; }
    const dialog=document.createElement('dialog'); dialog.id='update-dialog'; dialog.innerHTML='<form method="dialog" class="private-form"><h2>Neue Version verfügbar</h2><p>Version '+info.latest_version+' steht auf diesem Server bereit. Persönliche Gerätedaten bleiben erhalten. Die App wird ausschließlich von ihrer aktuellen lokalen Adresse aktualisiert.</p><button value="discard">Verwerfen</button><button id="update-install" value="install">Update installieren</button></form>'; document.body.append(dialog); dialog.showModal();
    $('update-install').onclick=async e=>{e.preventDefault(); const registration=await navigator.serviceWorker?.getRegistration(); if(registration){await registration.update(); if(registration.waiting) registration.waiting.postMessage('SKIP_WAITING');} dialog.close(); location.reload();};
  } catch(error) { message(error.message); }
}

async function initPrivateDevice(){
  addPrivateSimulator();
  addPrivateJournal();
  addPrivateDailyCheckin();
  addPersonalZone();
  addPrivateDeviceControls();
  try { if(await privateVaultExists()) showPrivateSetup(true); else showPrivateSetup(false); }
  catch(error) { message(error.message); }
  if('serviceWorker' in navigator) navigator.serviceWorker.register('/static/sw.js').catch(()=>{});
  if(localStorage.getItem('turtlewatch-update-on-start')==='1') checkForUpdate();
}
connectivity();
initPrivateDevice();
