import {test} from 'node:test';import assert from 'node:assert/strict';import {createCursor} from '../turtlewatch/static/cursor.js';
test('linked players use one presentation clock and one active playback owner',()=>{
 const updates=[],c=createCursor((h,on)=>updates.push([h,on])),seen={a:0,b:0},stopped={a:0,b:0};
 c.register('a',{seek:h=>seen.a=Math.min(100,h),pause:()=>stopped.a++});
 c.register('b',{seek:h=>seen.b=Math.min(10,h),pause:()=>stopped.b++});
 c.claim('a');assert.deepEqual(stopped,{a:0,b:1});
 c.seek('a',32);assert.equal(c.position(),32);assert.equal(seen.b,10);assert.equal(seen.a,0);
 c.seek('b',4);assert.equal(seen.a,4);assert.equal(c.position(),4);
 c.pause('b');assert.deepEqual(stopped,{a:1,b:2});
 c.seek('a',NaN);assert.equal(c.position(),4);
 c.reset();assert.deepEqual(seen,{a:0,b:0});assert.deepEqual(updates.at(-1),[0,true]);
});
test('independent mode preserves old separate controls',()=>{
 const c=createCursor();let a=0,b=0;c.register('a',{seek:()=>a++,pause:()=>a++});c.register('b',{seek:()=>b++,pause:()=>b++});
 c.setEnabled(false);assert.equal(c.enabled(),false);assert.equal(c.position(),0);assert.deepEqual([a,b],[1,1]);
 c.claim('a');c.seek('a',42);assert.deepEqual([a,b],[1,1]);c.pause('a');assert.deepEqual([a,b],[2,1]);
 c.setEnabled(true);assert.deepEqual([a,b],[4,3]);assert.equal(c.position(),0);
});
