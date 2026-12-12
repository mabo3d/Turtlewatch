import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarRows} from '../turtlewatch/static/planning_calendar.js';
test('local calendar groups and sorts without converting to browser timezone',()=>{
 const rows=calendarRows([{at:'2026-12-14T00:05:00+01:00'},{at:'2026-12-13T23:55:00+01:00'},{at:'2026-12-14T00:01:00+01:00'}]);
 assert.deepEqual(rows.map(r=>r.day),['2026-12-13','2026-12-14']);assert.deepEqual(rows[1].items.map(e=>e.index),[2,0]);assert.equal(rows[0].items[0].minute,1435);
});
test('DST fold retains both entries',()=>{const r=calendarRows([{at:'2026-10-25T02:30:00+02:00'},{at:'2026-10-25T02:30:00+01:00'}]);assert.equal(r[0].items.length,2);});
