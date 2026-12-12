import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize} from '../turtlewatch/static/controls.js';
test('step and bounds',()=>{assert.equal(normalize('7.3',0,10,.5),7.5);assert.equal(normalize(-1,0,10,.5),0);assert.equal(normalize(11,0,10,.5),10);});
test('decimal step',()=>assert.equal(normalize(.31,0,1,.1),.3));
test('invalid inputs',()=>{for(const x of ['', ' ', 'NaN', Infinity])assert.throws(()=>normalize(x,0,10,.5));assert.throws(()=>normalize(1,0,10,0));});
