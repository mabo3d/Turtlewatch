// Human-readable export for the local synthetic/private workspace.
// It reports stored inputs and rule results; it never creates a diagnosis,
// forecast, dose, or treatment recommendation.
import {analyzeHashimotoScenario,createHashimotoWorkup} from './hashimoto_analysis.js';

export const PRIVATE_REPORT_VERSION='private-synthetic-report-v1';

const text=value=>value===undefined||value===null?'':String(value);
const clone=value=>value===undefined?undefined:structuredClone(value);
const escapeHtml=value=>text(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function safeJournal(items){
 if(!Array.isArray(items))return [];
 return items.map(item=>({id:text(item?.id),type:text(item?.type),label:text(item?.label),value:text(item?.value),unit:text(item?.unit),at:text(item?.at),meta:item?.meta?clone(item.meta):undefined}));
}
function safeHashimoto(scenario){
 if(!scenario||scenario.synthetic!==true)return null;
 const analysis=analyzeHashimotoScenario(scenario);
 return {id:text(scenario.id),created_at:text(scenario.created_at),seed:text(scenario.seed),rule_version:text(scenario.rule_version),profile:clone(scenario.profile),pattern:clone(scenario.pattern),values:clone(scenario.values),units:clone(scenario.units),analysis};
}

export function buildPrivateSyntheticReport(payload={},generatedAt='2026-01-01T00:00:00.000Z'){
 const journal=safeJournal(payload.journal),simulator=payload.simulator?{
  t4Dose:text(payload.simulator.t4Dose),t3Dose:text(payload.simulator.t3Dose),intervalHours:text(payload.simulator.intervalHours),durationHours:text(payload.simulator.durationHours),factors:clone(payload.simulator.factors||[]),lastRunAt:text(payload.simulator.lastRunAt)
 }:null;
 const scenarios=Array.isArray(payload.hashimoto_scenarios)?payload.hashimoto_scenarios.map(safeHashimoto).filter(Boolean):[];
 const current=safeHashimoto(payload.hashimoto_current)||scenarios[0]||null,workup=payload.hashimoto_current?createHashimotoWorkup(payload.hashimoto_current,payload.hashimoto_szenarios||[]):null;
 return {format:PRIVATE_REPORT_VERSION,synthetic:true,clinical_ready:false,forecast:null,generated_at:generatedAt,profile:clone(payload.profile||{}),counts:{journal:journal.length,hashimoto_scenarios:scenarios.length,has_private_simulator:Boolean(simulator)},sections:{journal,private_simulator:simulator,hashimoto:{current,scenarios,workup}},limitations:['Nur gespeicherte synthetische Eingaben und regelbasierte Testbefunde.','Keine Diagnose, keine Therapie- oder Dosisempfehlung, keine Blutwertprognose.','Qualitative Wissenshinweise sind keine individuellen Ursachenbeweise.','Der Bericht ersetzt keine ärztliche oder klinische Prüfung.']};
}

export function reportToJson(report){return JSON.stringify(report,null,2);}

function list(items,render){return items?.length?`<ul>${items.map(render).join('')}</ul>`:'<p>Keine Einträge.</p>';}
export function reportToHtml(report){
 const profile=report.profile||{},journal=report.sections?.journal||[],sim=report.sections?.private_simulator,hash=report.sections?.hashimoto||{};
 const values=scenario=>scenario?.values?`<table><thead><tr><th>Messgröße</th><th>Wert</th><th>Einheit</th></tr></thead><tbody>${Object.entries(scenario.values).map(([key,value])=>`<tr><td>${escapeHtml(key)}</td><td>${escapeHtml(value)}</td><td>${escapeHtml(scenario.units?.[key]||'')}</td></tr>`).join('')}</tbody></table>`:'<p>Kein Szenario.</p>';
 const workup=hash.workup,ranking=workup?.ranking||[];
 const html=`<!doctype html><html lang="de"><meta charset="utf-8"><title>Turtlewatch – synthetischer Bericht</title><style>body{font:16px system-ui,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;color:#17202a}table{border-collapse:collapse;width:100%;margin:.7rem 0}th,td{text-align:left;border-bottom:1px solid #999;padding:.35rem}aside{border-left:4px solid #b7791f;padding:.6rem 1rem;background:#fff8e6}section{margin:1.5rem 0}small{color:#555}</style><h1>Turtlewatch – synthetischer Bericht</h1><aside><strong>Nur künstliche Testdaten.</strong> Keine Diagnose, Prognose, Therapie- oder Dosisempfehlung.<br>Berichtsformat: ${escapeHtml(report.format)} · Erstellt: ${escapeHtml(report.generated_at)}</aside><section><h2>Fiktives Profil</h2><p>Name: ${escapeHtml(profile.name||'nicht hinterlegt')}<br>Notiz: ${escapeHtml(profile.note||'nicht hinterlegt')}</p></section><section><h2>Private Beobachtungen</h2>${list(journal,item=>`<li>${escapeHtml(item.at||'ohne Zeitpunkt')} · ${escapeHtml(item.type)} · ${escapeHtml(item.label)}: ${escapeHtml(item.value)} ${escapeHtml(item.unit)}</li>`)}</section><section><h2>Lokaler Nominal-Simulator</h2>${sim?`<p>LT4: ${escapeHtml(sim.t4Dose)} · LT3: ${escapeHtml(sim.t3Dose)} · Intervall: ${escapeHtml(sim.intervalHours)} h · Zeitraum: ${escapeHtml(sim.durationHours)} h</p>${list(sim.factors,f=>`<li>${escapeHtml(f.name||'unbekannter Faktor')} · ${escapeHtml(f.type||'sonstiger Kontext')}</li>`)}`:'<p>Kein gespeicherter Lauf.</p>'}</section><section><h2>Hashimoto-Kontext: aktuelles Szenario</h2>${hash.current?`<p>${escapeHtml(hash.current.profile?.name)} · ${escapeHtml(hash.current.pattern?.label)} · Regelversion ${escapeHtml(hash.current.rule_version)}</p>${values(hash.current)}<p>Status: ${escapeHtml(hash.current.analysis?.status||'nicht ausgewertet')}</p>`:'<p>Kein Szenario.</p>'}</section><section><h2>Ausarbeitung Gesamtpaket</h2>${workup?`<p>${escapeHtml(workup.summary||'Keine Zusammenfassung')}</p>${list(ranking,item=>`<li>${escapeHtml(item.label)} · Distanz ${escapeHtml(item.distance)} · Ähnlichkeit ${escapeHtml(item.similarity)}</li>`)}`:'<p>Kein Gesamtpaketvergleich vorhanden.</p>'}</section><section><h2>Gespeicherte Hashimoto-Szenarien</h2>${list(hash.scenarios,s=>`<li>${escapeHtml(s.profile?.name)} · ${escapeHtml(s.pattern?.label)} · ${escapeHtml(s.created_at)}</li>`)}</section><section><h2>Grenzen</h2>${list(report.limitations,item=>`<li>${escapeHtml(item)}</li>`)}</section></html>`;
 return html;
}
