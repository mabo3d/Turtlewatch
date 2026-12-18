import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HASHIMOTO_RULE_VERSION,generateHashimotoScenario,analyzeHashimotoScenario,compareHashimotoScenarios,evaluateHashimotoFactors,compareHashimotoPackages,rankHashimotoPackages,createHashimotoWorkup,overlayHashimotoPackages} from '../turtlewatch/static/hashimoto_analysis.js';

test('Hashimoto scenario generation is deterministic and synthetic',()=>{
 const a=generateHashimotoScenario({profileId:'person-a',patternId:'low-hormone',seed:'TEST-42'});
 const b=generateHashimotoScenario({profileId:'person-a',patternId:'low-hormone',seed:'TEST-42'});
 assert.deepEqual(a.values,b.values);
 assert.equal(a.synthetic,true);
 assert.equal(a.clinical_ready,false);
 assert.equal(a.rule_version,HASHIMOTO_RULE_VERSION);
 assert.equal(a.profile.name,'Fiktive Person A');
});

test('rule engine identifies a direction-consistent fictional pattern without diagnosing',()=>{
 const scenario=generateHashimotoScenario({patternId:'low-hormone',seed:'TEST-LOW'});
 const result=analyzeHashimotoScenario(scenario);
 assert.equal(result.status,'coherent');
 assert.equal(result.clinical_ready,false);
 assert.match(result.findings[0].text,/interne Musterbeschreibung/);
 assert.ok(result.unassessed.includes('antiTPO'));
});

test('discordant values are surfaced as clarification-needed',()=>{
 const scenario=generateHashimotoScenario({patternId:'discordant',seed:'TEST-DISCORDANT'});
 const result=analyzeHashimotoScenario(scenario);
 assert.equal(result.status,'discordant');
 assert.match(result.findings[0].title,/Widersprüchliche/);
 assert.ok(result.limits.some(text=>text.includes('Keine Diagnose')));
});

test('knowledge-linked contexts remain qualitative and assay interference is not physiology',()=>{
 const scenario=generateHashimotoScenario({patternId:'assay-context',seed:'TEST-BIOTIN'});
 const result=analyzeHashimotoScenario(scenario);
 assert.equal(result.possible_contexts[0].classification,'assay');
 assert.ok(result.possible_contexts[0].fact_ids.includes('biotin'));
 assert.match(result.possible_contexts[0].text,/Messinterferenz/);
 const factors=evaluateHashimotoFactors([{name:'Unbekannter Kontext'}]);
 assert.equal(factors[0].classification,'unknown');
});

test('comparison preserves units and reports synthetic deltas',()=>{
 const a=generateHashimotoScenario({patternId:'balanced',seed:'TEST-A'});
 const b=generateHashimotoScenario({patternId:'assay-context',seed:'TEST-B'});
 const comparison=compareHashimotoScenarios(a,b);
 assert.equal(comparison.available,true);
 assert.equal(comparison.rows.length,5);
 assert.equal(comparison.rows[0].delta,Number((a.values.TSH-b.values.TSH).toFixed(2)));
 assert.equal(comparison.current_id,a.id);
});

test('complete value packages are ranked by normalized mathematical similarity',()=>{
 const actual=generateHashimotoScenario({patternId:'balanced',seed:'PACKAGE-A'});
 const near=generateHashimotoScenario({patternId:'balanced',seed:'PACKAGE-B'});
 const far=generateHashimotoScenario({patternId:'discordant',seed:'PACKAGE-C'});
 const ranking=rankHashimotoPackages(actual,[actual,far,near]);
 assert.equal(ranking.length,2);
 assert.equal(ranking[0].id,near.id);
 assert.ok(ranking[0].distance<ranking[1].distance);
 const comparison=compareHashimotoPackages(actual,near,far);
 assert.equal(comparison.rows.length,5);
 assert.equal(comparison.rows[0].reference,far.values.TSH);
});

test('workup selects the closest complete package but remains explicitly non-clinical',()=>{
 const actual=generateHashimotoScenario({patternId:'balanced',seed:'WORKUP-A'});
 const candidate=generateHashimotoScenario({patternId:'assay-context',seed:'WORKUP-B'});
 const workup=createHashimotoWorkup(actual,[actual,candidate]);
 assert.equal(workup.synthetic,true);
 assert.equal(workup.clinical_ready,false);
 assert.equal(workup.closest,candidate.id);
 assert.match(workup.summary,/mathematisch/);
 assert.ok(workup.limitations.some(text=>text.includes('keine medizinische Eignung')));
});

test('overlay graph data keeps raw values and normalizes only the plot position',()=>{
 const actual=generateHashimotoScenario({patternId:'balanced',seed:'OVERLAY-A'});
 const candidate=generateHashimotoScenario({patternId:'discordant',seed:'OVERLAY-B'});
 const overlay=overlayHashimotoPackages(actual,candidate,candidate);
 assert.equal(overlay.available,true);
 assert.deepEqual(overlay.series.map(series=>series.id),['actual','candidate','reference']);
 assert.equal(overlay.series[0].values.length,5);
 assert.equal(overlay.series[0].values[0].value,actual.values.TSH);
 assert.ok(overlay.series[0].values.every(point=>point.plot_position>=0&&point.plot_position<=1));
 assert.equal(overlay.series[1].color,'#16a34a');
 assert.equal(overlay.series[2].color,'#2563eb');
});
