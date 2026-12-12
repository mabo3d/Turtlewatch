import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sampleIndex} from '../turtlewatch/static/calibration_extended.js';
test('calibration cursor picks the last available sample',()=>{
 assert.equal(sampleIndex([0,6,12,24],0),0);
 assert.equal(sampleIndex([0,6,12,24],11),1);
 assert.equal(sampleIndex([0,6,12,24],12),2);
 assert.equal(sampleIndex([0,6,12,24],48),3);
});
