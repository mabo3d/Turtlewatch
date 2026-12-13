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
test('absolute synchronization respects different UTC origins and excludes undated models',()=>{
 const c=createCursor(),seen={a:0,b:0,u:0};for(const id of Object.keys(seen))c.register(id,{pause(){},seek:h=>seen[id]=h});
 c.setAnchor('a','2026-03-29T01:00:00+01:00');c.setAnchor('b','2026-03-29T03:00:00+02:00');
 c.seek('a',2);assert.equal(c.absolute(),'2026-03-29T02:00:00.000Z');assert.equal(seen.b,1);assert.equal(seen.u,0);assert.equal(c.position('b'),1);
 c.seek('u',5);assert.equal(c.absolute(),null);assert.equal(seen.b,1);assert.equal(c.position('a'),0);
 assert.throws(()=>c.setAnchor('a','2026-03-29T02:00:00'));
 c.setAnchor('a',null);c.seek('u',7);assert.equal(seen.a,7);
});
test('new undated views must use their participant position, not dated source hours',()=>{
 const c=createCursor();for(const id of ['planning','sys','st','tl','cal','ref','chem'])c.register(id,{seek(){},pause(){}});
 c.setAnchor('planning','2026-03-29T00:00:00Z');c.seek('planning',24);
 assert.equal(c.position(),24);
 for(const id of ['sys','st','tl','cal','ref','chem'])assert.equal(c.position(id),0);
 c.seek('tl',7);for(const id of ['sys','st','tl','cal','ref','chem'])assert.equal(c.position(id),7);
});
test('range status distinguishes pre-start, post-end, mismatched and unavailable models',()=>{
 const c=createCursor(),seen={};let end=10;
 c.register('a',{end:()=>100,pause(){},seek(){}});
 c.register('b',{end:()=>end,pause(){},seek(){},status:s=>seen.b=s});
 c.register('u',{end:()=>20,pause(){},seek(){}});
 c.setAnchor('a','2026-03-29T00:00:00Z');c.setAnchor('b','2026-03-29T02:00:00Z');
 c.seek('a',1);assert.deepEqual(seen.b,{state:'before',requested:-1,shown:0,end:10});
 assert.equal(c.status('u').state,'different-clock');
 c.seek('a',12);assert.equal(seen.b.state,'in-range');
 c.seek('a',13);assert.deepEqual(seen.b,{state:'after',requested:11,shown:10,end:10});
 end=undefined;c.refresh();assert.equal(seen.b.state,'unavailable');
 end=20;c.refresh();assert.equal(seen.b.state,'in-range');
 c.setEnabled(false);assert.equal(seen.b.state,'independent');
});
test('range notice explicitly labels boundary and incompatible clock values',async()=>{
 const {cursorNotice}=await import('../turtlewatch/static/cursor.js');
 const prior=globalThis.document;let inserted;const out={};
 globalThis.document={getElementById:()=>({insertAdjacentElement:(where,node)=>{assert.equal(where,'afterend');inserted=node;}}),createElement:()=>out};
 try{const show=cursorNotice('pk');assert.equal(inserted,out);assert.equal(out.hidden,true);
 show({state:'before',requested:-1,shown:0});assert.equal(out.hidden,false);assert.match(out.textContent,/vor Modellbeginn.*Randwert: 0.00 h/);
 show({state:'after',requested:11,shown:10});assert.match(out.textContent,/nach Modellende.*Randwert: 10.00 h/);
 show({state:'different-clock'});assert.match(out.textContent,/Nicht synchronisiert/);
 show({state:'in-range'});assert.equal(out.hidden,true);assert.equal(out.textContent,'');
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior;}
});
