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
