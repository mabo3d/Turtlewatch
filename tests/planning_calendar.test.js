import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarRows} from '../turtlewatch/static/planning_calendar.js';
test('local calendar groups and sorts without converting to browser timezone',()=>{
 const rows=calendarRows([{at:'2026-12-14T00:05:00+01:00'},{at:'2026-12-13T23:55:00+01:00'},{at:'2026-12-14T00:01:00+01:00'}]);
 assert.deepEqual(rows.map(r=>r.day),['2026-12-13','2026-12-14']);assert.deepEqual(rows[1].items.map(e=>e.index),[2,0]);assert.equal(rows[0].items[0].minute,1435);
});
test('DST fold retains both entries',()=>{const r=calendarRows([{at:'2026-10-25T02:30:00+02:00'},{at:'2026-10-25T02:30:00+01:00'}]);assert.equal(r[0].items.length,2);});
import {weekRows} from '../turtlewatch/static/planning_calendar.js';
test('seven days include empty days and year transition',()=>{
 const r=weekRows([{at:'2026-12-31T12:00:00+01:00'}],'2026-12-28');
 assert.equal(r.length,7);assert.equal(r[3].items.length,1);assert.equal(r[6].day,'2027-01-03');assert.equal(r[0].items.length,0);
 assert.deepEqual(weekRows([],'2026-12-29'),[]);
});
import {modelCalendarTime} from '../turtlewatch/static/planning_calendar.js';
test('planning calendar time follows elapsed UTC through DST',()=>{
 assert.match(modelCalendarTime('2026-03-29T00:30:00+00:00',1,'Europe/Berlin'),/03:30/);
 assert.match(modelCalendarTime('2026-10-25T00:30:00+00:00',1,'Europe/Berlin'),/02:30/);
});
import {scheduleInput,variantSummary} from '../turtlewatch/static/planning_calendar.js';
test('automatic and explicit patterns remain mutually exclusive',()=>{assert.deepEqual(scheduleInput('automatic',[8,6,8],'ignored'),{schedules:[],automatic_hours:[6,8]});assert.deepEqual(scheduleInput('explicit',[8],'a b\nc d'),{schedules:[['a','b'],['c','d']],automatic_hours:[]});assert.throws(()=>scheduleInput('automatic',[24],''));assert.throws(()=>scheduleInput('automatic',[0,1,2,3,4,5,6,7,8],''));});
test('variant summary counts shared times only once',()=>{assert.deepEqual(variantSummary({events:[{kind:'medication',utc:'a'},{kind:'medication',utc:'a'},{kind:'meal',utc:'b'}],conflicts:[{}]}),{amounts:{},events:2,times:1,conflicts:1,consumption:{}});});
import {variantExplanation} from '../turtlewatch/static/planning_calendar.js';
test('all language levels retain counts and safety warning',()=>{const v={events:[{kind:'medication',utc:'a'}],conflicts:[{}]};const labels=[1,2,3].map(l=>variantExplanation(v,l));assert.equal(new Set(labels).size,3);for(const s of labels){assert.match(s,/1 .*Einnahmezeitpunkte/);assert.match(s,/keine medizinische Freigabe/);}});
import {comparisonRows} from '../turtlewatch/static/planning_calendar.js';
test('variant comparison preserves numeric values and distinguishes unknown from zero in all language levels',()=>{
 const v={events:[{kind:'medication',utc:'a'}],conflicts:[],objectives:{unresolved_count:0,sum_absolute_relative_percent:0,secondary_score:3},consumption_half_units:{p:7},amount_variants:[{ingredient:'t4',variant:{weekly:'175',deviation:'0',relative_percent:0,daily_average:25,inventory:[{product_id:'p',whole_opened:4,split_tablets:4,loose_remaining:1,whole_shortage:0}]}}]};
 const missing={events:[],conflicts:[],consumption_half_units:{}};
 const sets=[1,2,3].map(l=>comparisonRows([v,missing],l));
 assert.deepEqual(sets[0].map(r=>r.values),sets[2].map(r=>r.values));
 assert.deepEqual(sets[1].find(r=>r.label==='T4 – Abweichung (%)').values,[0,null]);
 assert.deepEqual(sets[1].find(r=>r.label==='p – rechnerische Fehlmenge (ganze Tabletten)').values,[0,null]);
 assert.deepEqual(sets[1].find(r=>r.label==='p – Verbrauch (Halb-Einheiten)').values,[7,null]);
 assert.equal(sets[1].length,15);
});
import {reviewExplanation} from '../turtlewatch/static/planning_calendar.js';
test('synthetic review always preserves provenance and safety statement across language levels',()=>{
 const record={decision:'simulated_physician_confirmation',mathematical_status:'candidate_in_limited_search',subject_revision:4,variant:0,source_ref:'TEST-document',documented_on:'2026-12-14',reason:'Testbeleg'};
 const results=[1,2,3].map(l=>reviewExplanation(record,l));assert.equal(new Set(results).size,3);
 for(const text of results){assert.match(text,/Fiktive ärztliche Bestätigung \(Test\)/);assert.match(text,/Revision 4 · Variante 1 · TEST-document · 2026-12-14/);assert.match(text,/keine medizinische Freigabe/);assert.match(text,/keine verifizierte ärztliche Bestätigung/);}
 assert.match(reviewExplanation(null,1),/Noch keine Test-Bewertung/);
});
test('standalone review does not invent an optimized variant or claim clearance',()=>{
 const s=reviewExplanation({decision:'rejected',mathematical_status:'screened_only',subject_revision:1,variant:null,source_ref:'TEST-plan',documented_on:'2026-12-14',reason:'Konflikt'},3);
 assert.match(s,/Einzelplan/);assert.match(s,/Regelprüfung ohne Optimierungsnachweis/);assert.doesNotMatch(s,/Variante 1/);assert.match(s,/keine medizinische Freigabe/);
});

test('daily time patterns are validated without truncation',()=>{const days=[[7],[8],[7],[8],[7],[8],[9,10]];assert.deepEqual(scheduleInput('daily',[1],'ignored',days),{schedules:[],automatic_hours:[],automatic_day_hours:days});assert.throws(()=>scheduleInput('daily',[],'',Array.from({length:7},()=>[7,8])));assert.throws(()=>scheduleInput('daily',[],'',[[7]]));});
test('extended pattern mode supports exactly 128 weekly combinations without truncation',()=>{const days=Array.from({length:7},()=>[7,8]);assert.deepEqual(scheduleInput('daily',[],'',days,'extended').automatic_day_hours,days);assert.throws(()=>scheduleInput('daily',[],'',[[7,8,9],...days.slice(1)],'extended'));assert.equal(scheduleInput('automatic',Array.from({length:24},(_,i)=>i),'',[],'extended').automatic_hours.length,24);});

import {searchSummary} from '../turtlewatch/static/planning_calendar.js';
test('search summary separates checked from ranked-out candidates and handles old revisions',()=>{
 const s=searchSummary({variants:[{},{}],combined_candidates:100,combined_checked:3,combined_pruned:97,combined_tail_pruned:90});
 assert.match(s,/100 Kombinationen · 3 vollständig geprüft · 97 rangbasiert ausgeschlossen/);assert.match(s,/davon 90/);assert.match(s,/keine medizinische Freigabe/);
 assert.match(searchSummary({variants:[{}],searched:15}),/15 Kandidatenprüfungen \(historischer Stand\)/);
 assert.doesNotMatch(searchSummary({variants:[],combined_candidates:10,combined_checked:1,combined_pruned:2}),/vollständig geprüft/);
 assert.doesNotMatch(searchSummary({variants:[],combined_candidates:10,combined_checked:1,combined_pruned:9}),/davon/);
});

import {conflictPresentation} from '../turtlewatch/static/planning_calendar.js';
test('classified context findings preserve evidence provenance across all language levels',()=>{
 const c={severity:'unknown',interaction_type:'lab_analytical',message:'Biotin – Messverfahren unbekannt',source:'https://example.test/TEST',document_version:'2026-09',source_revision:2,fact_id:'TEST-biotin',fact_revision:1,conditions:'TEST-Bedingung'};
 const out=[1,2,3].map(l=>conflictPresentation(c,l));assert.equal(new Set(out.map(x=>x.finding)).size,3);
 for(const row of out){assert.match(row.source,/2026-09.*Quellenrevision 2.*TEST-biotin.*Faktrevision 1/);assert.equal(row.conditions,'TEST-Bedingung');assert.doesNotMatch(row.finding,/Prüfgrenze/);assert.match(row.finding,/Biotin/);}
 assert.match(out[2].finding,/kein physiologischer Faktor/);
});
test('numeric and historical conflict presentations do not invent absent values',()=>{
 const c={severity:'evidence',interaction_type:'pharmacokinetic',message:'TEST',actual_minutes:0,minimum_minutes:240};
 for(const level of [1,2,3]){const x=conflictPresentation(c,level);assert.match(x.finding,/Ist-Abstand 0 min · Prüfgrenze 240 min/);assert.equal(x.source,'Quelle nicht hinterlegt');}
 assert.doesNotMatch(conflictPresentation({severity:'unknown',message:'TEST'},1).finding,/Prüfgrenze/);
});

test('dev22 review comparison preserves counts and labels historical records',async()=>{
 const {reviewComparison}=await import('../turtlewatch/static/planning_calendar.js');
 assert.match(reviewComparison({}),/nicht dokumentiert/);
 const review={screening_comparison:{saved_rule_version:'old',current_rule_version:'new',saved_counts:{unknown:1},current_counts:{unknown:2},nominal_totals_changed:false}};
 for(const level of [1,2,3]){const result=reviewComparison(review,level);assert.match(result,/old → new/);assert.match(result,/Ungeklärt: 1/);assert.match(result,/Ungeklärt: 2/);assert.match(result,/keine medizinische Freigabe/);}
});

test('dev22 review findings use stored indices, not chronological positions',async()=>{
 const {reviewFindingEvents}=await import('../turtlewatch/static/planning_calendar.js');
 const events=[{index:1,at:'08:00',kind:'sertraline'},{index:0,at:'09:00',product_id:'henning50'}];
 assert.equal(reviewFindingEvents({events:[0,1]},events),'09:00 · henning50 / 08:00 · sertraline');
 assert.match(reviewFindingEvents({events:[0]},undefined),/historisch nicht dokumentiert/);
 assert.match(reviewFindingEvents({events:[3]},events),/nicht dokumentiert/);
 assert.match(reviewFindingEvents({events:[]},events),/Planbezogener/);
});

test('dev22 clinical effect screening does not claim a molecular mechanism',async()=>{
 const {conflictPresentation}=await import('../turtlewatch/static/planning_calendar.js');
 const finding={code:'unresolved_context',severity:'unknown',interaction_type:'clinical_effect',message:'Mögliche Wirkungsänderung'};
 for(const level of [1,2,3])assert.match(conflictPresentation(finding,level).finding,/Ursache offen|Mechanismus offen|ohne gesicherten Mechanismus/);
});

test('dev23 preflight preserves blocking evidence and clinical lock in all language levels',async()=>{
 const {reviewPreflightLines}=await import('../turtlewatch/static/planning_calendar.js');
 const result={saved_rule_version:'old',current_rule_version:'new',simulated_confirmation_allowed:false,saved_events:[{index:0,at:'08:00',kind:'coffee'}],current_events:[],blockers:[{code:'screening_conflict',stage:'saved',finding:{severity:'unknown',message:'TEST',events:[0],source:'https://example.test/TEST'}},{code:'nominal_totals_changed',stage:'comparison'}]};
 for(const level of [1,2,3]){const text=reviewPreflightLines(result,level).join('\n');assert.match(text,/old → new/);assert.match(text,/08:00 · coffee/);assert.match(text,/example.test/);assert.match(text,/Fiktive Bestätigung gesperrt/);assert.match(text,/Keine medizinische Freigabe/);}
 assert.match(reviewPreflightLines({...result,blockers:[],simulated_confirmation_allowed:true},1).join('\n'),/Keine Sperre für fiktive Testdokumentation/);
});
