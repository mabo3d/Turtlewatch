import {test} from 'node:test';import assert from 'node:assert/strict';import {advance,pointAt} from '../turtlewatch/static/timeline.js';
test('speed affects cursor only',()=>{assert.equal(advance(0,2,6,1,100),12);assert.equal(advance(12,2,6,-1,100),0);assert.equal(advance(99,2,6,1,100),100);});
test('reverse selects existing samples',()=>{const p=[{hour:0,state:1},{hour:2,state:3}];assert.equal(pointAt(p,2).state,3);assert.equal(pointAt(p,1).state,1);});
