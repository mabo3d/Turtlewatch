import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../turtlewatch/static/state.js';
test('initial state and notifications',()=>{const store=createStore();assert.equal(store.get().settings,null);let seen;const unsub=store.subscribe(s=>seen=s);store.set({settings:{language_level:1}});assert.equal(seen.settings.language_level,1);unsub();store.set({settings:null});assert.equal(seen.settings.language_level,1);});
test('independent stores and retained keys',()=>{const a=createStore(),b=createStore();a.set({status:{version:'0.3'}});a.set({settings:{language_level:2}});assert.equal(a.get().status.version,'0.3');assert.equal(b.get().status,null);});
