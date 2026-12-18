import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildPrivateSyntheticReport,reportToJson,reportToHtml,PRIVATE_REPORT_VERSION} from '../turtlewatch/static/private_report.js';
import {generateHashimotoScenario} from '../turtlewatch/static/hashimoto_analysis.js';

test('private report contains synthetic sections without clinical readiness',()=>{
 const scenario=generateHashimotoScenario({patternId:'discordant',seed:'REPORT'});
 const report=buildPrivateSyntheticReport({profile:{name:'Fiktive Person A',note:'TEST'},journal:[{type:'lab',label:'TSH',value:'7',unit:'mIU/L',at:'2026-01-01'}],simulator:{t4Dose:'50',factors:[{name:'Calcium'}]},hashimoto_current:scenario,hashimoto_scenarios:[scenario]},'2026-01-02T00:00:00.000Z');
 assert.equal(report.format,PRIVATE_REPORT_VERSION);assert.equal(report.synthetic,true);assert.equal(report.clinical_ready,false);assert.equal(report.forecast,null);assert.equal(report.counts.journal,1);assert.equal(report.sections.hashimoto.current.analysis.status,'discordant');assert.equal(report.sections.hashimoto.workup.clinical_ready,false);
});

test('report JSON and HTML preserve data while escaping markup',()=>{
 const report=buildPrivateSyntheticReport({profile:{name:'<TEST>'},journal:[{label:'<b>not html</b>',value:'x&y'}]},'2026-01-02T00:00:00.000Z');
 const json=reportToJson(report),html=reportToHtml(report);
 assert.match(json,/private-synthetic-report-v1/);assert.match(html,/&lt;TEST&gt;/);assert.match(html,/&lt;b&gt;not html&lt;\/b&gt;/);assert.doesNotMatch(html,/<b>not html<\/b>/);assert.match(html,/Keine Diagnose/);
});
