import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarRows} from '../turtlewatch/static/planning_calendar.js';
test('local calendar groups and sorts without converting to browser timezone',()=>{
 const rows=calendarRows([{at:'2026-12-14T00:05:00+01:00'},{at:'2026-12-13T23:55:00+01:00'},{at:'2026-12-14T00:01:00+01:00'}]);
 assert.deepEqual(rows.map(r=>r.day),['2026-12-13','2026-12-14']);assert.deepEqual(rows[1].items.map(e=>e.index),[2,0]);assert.equal(rows[0].items[0].minute,1435);
});
test('DST fold retains both entries',()=>{const r=calendarRows([{at:'2026-10-25T02:30:00+02:00'},{at:'2026-10-25T02:30:00+01:00'}]);assert.equal(r[0].items.length,2);});
import {weekRows} from '../turtlewatch/static/planning_calendar.js';
test('seven days include empty days and year transition',()=>{
 const r=weekRows([{at:'2026-12-31T12:00:00+01:00'}],'2026-12-28');
 assert.equal(r.length,7);assert.equal(r[3].items.length,1);assert.equal(r[6].day,'2027-01-03');assert.equal(r[0].items.length,0);
 assert.deepEqual(weekRows([],'2026-12-29'),[]);
});
import {modelCalendarTime} from '../turtlewatch/static/planning_calendar.js';
test('planning calendar time follows elapsed UTC through DST',()=>{
 assert.match(modelCalendarTime('2026-03-29T00:30:00+00:00',1,'Europe/Berlin'),/03:30/);
 assert.match(modelCalendarTime('2026-10-25T00:30:00+00:00',1,'Europe/Berlin'),/02:30/);
});
