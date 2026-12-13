import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validatePlanningEditorRequests} from '../turtlewatch/static/planning.js';
const catalog=['a','b','c','d','e','f','g','h','i'].map(id=>({id,ingredient_id:id,split_denominator:2}));
const req=id=>({ingredient_id:id,choices:[{product_id:id,denominator:2}]});
test('editor rejects larger plans rather than truncating',()=>{
 assert.doesNotThrow(()=>validatePlanningEditorRequests([req('a'),req('b')],catalog));
 assert.doesNotThrow(()=>validatePlanningEditorRequests(['a','b','c','d','e','f','g','h'].map(req),catalog));
 assert.throws(()=>validatePlanningEditorRequests(['a','b','c','d','e','f','g','h','i'].map(req),catalog),/verlustfrei/);
});
test('editor rejects missing products and unsupported split',()=>{
 assert.throws(()=>validatePlanningEditorRequests([req('z')],catalog),/Testkatalog/);
 assert.throws(()=>validatePlanningEditorRequests([{...req('a'),choices:[{product_id:'a',denominator:4}]}],catalog),/Testkatalog/);
});
