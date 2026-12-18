import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getHelpContent} from '../turtlewatch/static/widget_help.js';

test('every main module has a description, functions and a tip',()=>{
  for (const id of ['overview','settings','controls','health','medications','optimizer','knowledge','sandbox','planning','research']) {
    const content=getHelpContent(id);
    assert.ok(content.title);
    assert.ok(content.description);
    assert.ok(content.functions.length >= 2);
    assert.ok(content.tip);
  }
});

test('unknown module receives safe generic help',()=>{
  assert.equal(getHelpContent('unknown').title,'Modulhilfe');
});

test('help content supports three textual levels',()=>{
  const l1=getHelpContent('sandbox',1);
  const l2=getHelpContent('sandbox',2);
  const l3=getHelpContent('sandbox',3);
  assert.notEqual(l1.description,l2.description);
  assert.notEqual(l2.description,l3.description);
  assert.notEqual(l1.tip,l3.tip);
  assert.ok(l1.functions.length>=3);
  assert.ok(l2.functions.length>=3);
  assert.ok(l3.functions.length>=3);
});
