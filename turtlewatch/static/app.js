import {createStore} from './state.js';
const store=createStore();
const $=id=>document.getElementById(id);
const descriptions=['Alltagssprache mit bildhaften Hilfsbegriffen.','Medizinische Begriffe mit verständlichen Erläuterungen.','Fachlich differenzierte Erläuterungen.'];
let busy=false;
async function api(url,options){const res=await fetch('/api/v1/'+url,options); if(!res.ok){const body=await res.json().catch(()=>({}));throw Error(body.error?.message||'Anfrage fehlgeschlagen');}return res.json();}
function lock(value){busy=value;$('level').disabled=value||!store.get().settings;$('save').disabled=value||!store.get().settings;$('reload').disabled=value;}
store.subscribe(state=>{if(state.settings){$('level').value=String(state.settings.language_level);$('description').textContent=descriptions[state.settings.language_level-1];}if(state.status){$('version').textContent='Version '+state.status.version;$('modules').replaceChildren(...state.status.modules.map(m=>{const el=document.createElement('div');el.className='module';el.textContent=m.name;const note=document.createElement('small');note.textContent=m.name==='Gesundheitsakte'&&state.status.health_api==='synthetic_only'?'Test-API verfügbar – Eingabemaske offen':'Offen – nicht implementiert';el.append(note);return el;}));}});
async function load(){if(busy)return;lock(true);try{const [settings,status]=await Promise.all([api('settings'),api('status')]);store.set({settings,status});$('message').textContent='Einstellungen geladen.';}catch(e){store.set({settings:null});$('message').textContent=e.message;}finally{lock(false);}}
$('level').addEventListener('change',()=>{$('description').textContent=descriptions[Number($('level').value)-1];});
$('save').addEventListener('click',async()=>{if(busy)return;lock(true);try{const settings=await api('settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({language_level:Number($('level').value),revision:store.get().settings.revision})});store.set({settings});$('message').textContent='Einstellungen gespeichert.';}catch(e){$('message').textContent=e.message;}finally{lock(false);}});
$('reload').addEventListener('click',load);load();
