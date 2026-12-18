import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const root=join(process.cwd(),'turtlewatch','static');
const sw=readFileSync(join(root,'sw.js'),'utf8');

test('service worker precaches every local application asset',()=>{
  for(const name of readdirSync(root).filter(name=>/\.(js|css|html|webmanifest)$/.test(name)&&name!=='sw.js'))
    assert.match(sw,new RegExp(`/static/${name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}`),`Offline-Asset fehlt: ${name}`);
  assert.match(sw,/__TURTLEWATCH_SHELL_VERSION__/);
});

