import {test} from 'node:test';
import assert from 'node:assert/strict';
import {savedScenarioDoses} from '../turtlewatch/static/scenario_transfer.js';

test('saved scenario maps one ingredient without duplicating the target',()=>{
  const result=savedScenarioDoses({ingredient_id:'t4',target:'175',period:'week',elements:[{ingredient_id:'t4'},{ingredient_id:'t3'}]});
  assert.deepEqual(result.doses,{t4:25,t3:0});
  assert.equal(result.warning,'');
});

test('explicit per ingredient doses take precedence',()=>{
  const result=savedScenarioDoses({target:'200',period:'day',doses_micrograms_per_day:{t4:50,t3:5}});
  assert.deepEqual(result.doses,{t4:50,t3:5});
});

test('ambiguous legacy scenario is not silently assigned',()=>{
  const result=savedScenarioDoses({target:'100',period:'day'});
  assert.deepEqual(result.doses,{t4:0,t3:0});
  assert.match(result.warning,/keine eindeutige Wirkstoffzuordnung/);
});
