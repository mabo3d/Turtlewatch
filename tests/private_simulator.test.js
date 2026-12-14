import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulatePrivate,evaluateFactors} from '../turtlewatch/static/private_simulator.js';

test('private simulator is deterministic and explicitly non-clinical',()=>{
  const result=simulatePrivate({t4Dose:50,t3Dose:5,intervalHours:24,durationHours:48});
  assert.equal(result.clinical_ready,false);
  assert.equal(result.forecast,null);
  assert.equal(result.points.length,49);
  assert.equal(result.points[0].combined_nominal,55);
  assert.ok(result.points.at(-1).combined_nominal>0);
});

test('private simulator rejects invalid personal input',()=>{
  assert.throws(()=>simulatePrivate({t4Dose:-1}),/LT4-Menge ist ungültig/);
  assert.throws(()=>simulatePrivate({intervalHours:0}),/Intervall ist ungültig/);
});

test('user factors are evaluated and affect only the nominal absorption scenario',()=>{
  const factors=evaluateFactors([{type:'food',name:'Calcium',startHour:0,durationHours:2,magnitude:1,unit:'mg'},{type:'activity',name:'Schlaf',startHour:5,durationHours:8,magnitude:1,unit:'h'},{type:'other',name:'Unbekannter Eintrag',startHour:1,durationHours:1,magnitude:2}]);
  assert.equal(factors[0].classification,'absorption');
  assert.equal(factors[1].classification,'wellbeing');
  assert.equal(factors[2].classification,'unknown');
  const baseline=simulatePrivate({t4Dose:50,durationHours:8});
  const scenario=simulatePrivate({t4Dose:50,durationHours:8,factors:[{name:'Calcium',type:'food',startHour:0,durationHours:2,magnitude:1}]});
  assert.equal(scenario.clinical_ready,false);
  assert.equal(scenario.forecast,null);
  assert.ok(scenario.points[0].t4_effective_nominal<baseline.points[0].t4_effective_nominal);
  assert.match(scenario.warnings[0],/Aufnahme/);
});
