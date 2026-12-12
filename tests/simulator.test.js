import test from 'node:test';import assert from 'node:assert/strict';import {canonicalWeekly,quantityView} from '../turtlewatch/static/simulator.js';
test('canonical weekly stays invariant when viewing daily',()=>{let w=canonicalWeekly('123.456','week');for(let i=0;i<20;i++){assert.equal(quantityView(w,'week'),123.456);assert.equal(canonicalWeekly(quantityView(w,'day'),'day'),w);}});
test('reject invalid target',()=>{for(const v of ['',-1,'NaN'])assert.throws(()=>canonicalWeekly(v,'week'));});
