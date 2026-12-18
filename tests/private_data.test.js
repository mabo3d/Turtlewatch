import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizePrivateEntry,normalizePrivateEntries} from '../turtlewatch/static/private_data.js';

test('normalizes numeric laboratory observations and timestamps',()=>{
  const entry=normalizePrivateEntry({id:'lab-1',type:'lab',label:'TSH',value:'2,10',unit:'mIU/L',at:'2027-01-02T08:00'});
  assert.equal(entry.value,'2.1');
  assert.equal(entry.value_numeric,2.1);
  assert.match(entry.at,/Z$/);
});

test('rejects malformed laboratory observations',()=>{
  assert.throws(()=>normalizePrivateEntry({type:'lab',label:'TSH',value:'müde',unit:'mIU/L',at:new Date().toISOString()}),/Laborwert muss eine Zahl/);
  assert.throws(()=>normalizePrivateEntry({type:'lab',label:'TSH',value:'2.1',unit:'',at:new Date().toISOString()}),/Einheit fehlt/);
});

test('validates daily check-in categories and list input',()=>{
  const entry=normalizePrivateEntry({type:'daily_checkin',label:'Tagescheck',value:'Beobachtung',meta:{emotion:'ruhig',energy:'gut',sleep:'okay',stress:'niedrig',symptoms:'keine'},at:new Date().toISOString()});
  assert.equal(entry.unit,'Beobachtung');
  assert.throws(()=>normalizePrivateEntry({...entry,meta:{...entry.meta,energy:'unbekannt'}}),/energy ist ungültig/);
  assert.equal(normalizePrivateEntries([entry]).length,1);
});
