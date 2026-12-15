import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzePersonalZone} from '../turtlewatch/static/personal_zone.js';

const day=(n)=>`2026-01-${String(n).padStart(2,'0')}T08:00:00.000Z`;

test('personal zone links nearby labs with good daily observations',()=>{
  const entries=[];
  for(let i=1;i<=4;i++){
    entries.push({type:'daily_checkin',label:'Tagescheck',value:'',meta:{emotion:'stabil',energy:'gut',sleep:'erholsam',stress:'niedrig',symptoms:'keine'},at:day(i)});
    entries.push({type:'lab',label:'TSH',value:String(1+i/10),unit:'mIU/L',at:day(i)});
  }
  const result=analyzePersonalZone(entries);
  assert.equal(result.clinical_ready,false);
  assert.equal(result.sufficient,true);
  assert.equal(result.zones.tsh.good_observations,4);
  assert.deepEqual(result.zones.tsh.observed_range,{low:1.1,high:1.4});
  assert.equal(result.zones.tsh.trend.label,'steigend');
  assert.equal(result.zones.tsh.trend.delta,0.3);
  assert.equal(result.zones.tsh.data_quality.label,'gut dokumentiert');
  assert.equal(result.zones.tsh.points.length,4);
  assert.equal(result.zones.ft4.observed_range,null);
});

test('personal zone stays uncertain with too few or distant observations',()=>{
  const result=analyzePersonalZone([
    {type:'daily_checkin',label:'Tagescheck',value:'',meta:{emotion:'stabil',energy:'gut',sleep:'erholsam',stress:'niedrig',symptoms:'keine'},at:day(1)},
    {type:'lab',label:'TSH',value:'2,0',unit:'mIU/L',at:day(10)}
  ]);
  assert.equal(result.sufficient,false);
  assert.equal(result.zones.tsh.paired_observations,0);
  assert.equal(result.zones.tsh.trend.label,'nicht bestimmbar');
  assert.ok(result.warnings.some(w=>w.includes('zeitlich')));
});

