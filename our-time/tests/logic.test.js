import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

const ev = o => ({ id: 'x', title: 't', type: 'other', who: 'a', date: '2026-12-21', start: '09:00', end: '10:00', repeat: 'none', ...o });

test('weeks start on Monday', () => {
  assert.equal(L.weekStart('2026-12-27'), '2026-12-21');
  assert.equal(L.weekStart('2026-12-21'), '2026-12-21');
});

test('repeating events honour skip and until', () => {
  const weekly = ev({ repeat: 'weekly', until: '2027-01-04', skip: { '2026-12-28': true } });
  assert.equal(L.occursOn(weekly, '2026-12-28'), false);
  assert.equal(L.occursOn(weekly, '2027-01-04'), true);
  assert.equal(L.occursOn(weekly, '2027-01-11'), false);
  assert.equal(L.occursOn(weekly, '2026-12-22'), false);
});

test('free time skips what the person is doing, not what the other is doing', () => {
  const items = [{ start: 540, end: 600, who: 'a' }, { start: 700, end: 800, who: 'b' }, { start: 0, end: 0, who: 'a', allDay: true }];
  assert.deepEqual(L.freeSlots(items, ['a'], 420, 900), [[420, 540], [600, 900]]);
  assert.deepEqual(L.freeSlots(items, ['a', 'b'], 420, 900, 30, 15), [[420, 525], [615, 685], [815, 900]]);
});

test('calendar blocks land on the right day and clip at midnight', () => {
  const feeds = [{ who: 'a', blocks: [{ title: 'Trip', start: new Date(2026, 11, 21, 22).toISOString(), end: new Date(2026, 11, 22, 7).toISOString() }] }];
  assert.deepEqual(L.dayItems('2026-12-21', [], feeds).map(i => [i.start, i.end]), [[1320, 1440]]);
  assert.deepEqual(L.dayItems('2026-12-22', [], feeds).map(i => [i.start, i.end]), [[0, 420]]);
});

test('the planner fills goals without clashing with work', () => {
  const work = [0, 1, 2, 3, 4].map(i => ({
    start: new Date(2027, 0, 4 + i, 8).toISOString(), end: new Date(2027, 0, 4 + i, 17).toISOString(), title: 'Work',
  }));
  const goals = { exercise: { times: 3, mins: 45 }, family: { times: 2, mins: 120 } };
  const plan = L.planWeek({ today: '2027-01-04', person: 'a', goals, events: [], feeds: [{ who: 'a', blocks: work }], dayStart: 420, dayEnd: 1320 });
  assert.equal(plan.filter(p => p.type === 'exercise').length, 3);
  assert.equal(plan.filter(p => p.type === 'family').length, 2);
  for (const p of plan) {
    const day = Number(p.date.slice(-2));
    if (day <= 8) assert.ok(L.toMin(p.end) <= 465 || L.toMin(p.start) >= 1035, `${p.date} ${p.start} clashes with work`);
    if (p.type === 'family') assert.equal(p.who, 'both');
  }
  assert.ok(plan.filter(p => p.type === 'family').every(p => p.date >= '2027-01-09'), 'family time prefers the weekend');
});

test('the planner only tops up what is missing', () => {
  const booked = ev({ type: 'exercise', date: '2026-12-21' });
  const plan = L.planWeek({ today: '2026-12-23', person: 'a', goals: { exercise: { times: 2, mins: 30 } }, events: [booked], feeds: [], dayStart: 420, dayEnd: 1320 });
  assert.equal(plan.length, 1);
  assert.ok(plan[0].date >= '2026-12-23');
});

test('repeating jobs move on instead of finishing', () => {
  const j = L.completeJob({ due: '2026-12-01', repeat: 'weekly' }, 'b', '2026-12-23');
  assert.equal(j.due, '2026-12-29');
  assert.ok(!j.done);
  assert.equal(L.nextDue('2027-01-31', 'monthly', '2027-01-31'), '2027-02-28');
  assert.ok(L.completeJob({ repeat: 'none' }, 'a', '2026-12-23').done);
});

test('load is split between owners', () => {
  const s = L.loadSplit([{ owner: 'a', mins: 30 }, { owner: 'both', mins: 60 }, { owner: '' }, { owner: 'b', done: true }]);
  assert.deepEqual([s.a, s.b, s.unclaimed], [{ jobs: 2, mins: 60 }, { jobs: 1, mins: 30 }, 1]);
});
