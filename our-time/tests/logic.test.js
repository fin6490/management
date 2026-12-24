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

test('workouts block time and count towards the exercise goal', () => {
  const events = L.workoutEvents([{ id: 'workout-a', who: 'a', days: { '2027-01-04': { title: 'Strength', start: '05:30', end: '06:15', done: true }, '2027-01-07': { title: 'Run', start: '19:30', end: '20:10', done: false } } }]);
  assert.deepEqual(L.dayItems('2027-01-04', events, []).map(i => [i.source, i.start, i.end, i.done, i.who]), [['workout', 330, 375, true, 'a']]);
  assert.deepEqual(L.freeSlots(L.dayItems('2027-01-07', events, []), ['a'], 1140, 1260), [[1140, 1170], [1210, 1260]]);
  assert.deepEqual(L.progress('2027-01-06', 'a', { exercise: { times: 3, mins: 45 } }, events).exercise, { target: 3, booked: 2, done: 1 });
  assert.equal(L.progress('2027-01-06', 'b', { exercise: { times: 3, mins: 45 } }, events).exercise.booked, 0);
});

test('things land in the right aisle', () => {
  for (const [item, aisle] of Object.entries({ 'Milk': 'chilled', 'Tomatoes': 'veg', 'Tinned tomatoes': 'cupboard', 'Tomato ketchup': 'cupboard', 'Chicken thighs': 'meat', 'Chicken stock': 'cupboard', 'Burger buns': 'bakery', 'Peanut butter': 'cupboard', 'Butternut squash': 'veg', 'Orange squash': 'cupboard', 'Fish fingers': 'frozen', 'Loo roll': 'home', 'Birthday card': 'other', '500 g beef mince': 'meat', 'Eggs': 'chilled' })) assert.equal(L.guessAisle(item), aisle, item);
});

test('the shopping list never doubles up, and usuals come back', () => {
  assert.deepEqual(L.splitItems(' milk, 2 x  eggs\nbread;'), ['Milk', '2 x eggs', 'Bread']);
  const list = [{ id: 1, title: 'Potatoes', on: true, got: false }, { id: 2, title: 'Milk', on: false, staple: true }, { id: 3, title: 'Apples', on: true, got: true }];
  const change = L.addToList(list, ['potato', 'milk', 'apple', 'Rice', 'rice'], { by: 'a' });
  assert.deepEqual(change.map(i => [i.id, i.title, i.on, i.got]), [[2, 'Milk', true, false], [3, 'Apples', true, false], [undefined, 'Rice', true, false]]);
});

test('two dinners that need an onion need two onions', () => {
  let list = L.addToList([], ['1 onion', 'Mince'], { from: 'Chilli' }).map((i, n) => ({ ...i, id: n }));
  const again = L.addToList(list, ['1 onion', 'Wraps'], { from: 'Fajitas' });
  assert.deepEqual(again.map(i => [i.id, i.title, i.qty, i.from]), [[0, '1 onion', 'x2', 'Chilli, Fajitas'], [undefined, 'Wraps', undefined, 'Fajitas']]);
  assert.equal(L.addToList([again[0]], ['1 onion'], { from: 'Pasta' })[0].qty, 'x3');
  assert.equal(L.addToList(list, ['1 onion'], { from: 'Chilli' }).length, 0, 'saving the same dinner again changes nothing');
  assert.equal(L.addToList(list, ['1 onion']).length, 0);
});

test('the shop falls on the right day', () => {
  assert.equal(L.nextWeekday(6, '2026-12-24'), '2026-12-26');
  assert.equal(L.nextWeekday(4, '2026-12-24'), '2026-12-24');
});

test('meal ideas are checked before they are shown', () => {
  const got = L.cleanMeals({ note: 5, meals: [{ date: '2026-12-26', title: 'Fajitas', ingredients: ['Wraps', 3, ''] }, { date: '2026-12-26', title: 'Twice' }, { date: '2030-01-01', title: 'Wrong day' }, null, { date: '2026-12-25', title: '  Roast  ' }] }, ['2026-12-25', '2026-12-26']);
  assert.deepEqual(got, { note: '', meals: [{ date: '2026-12-25', title: 'Roast', why: '', ingredients: [] }, { date: '2026-12-26', title: 'Fajitas', why: '', ingredients: ['Wraps'] }] });
  assert.deepEqual(L.cleanMeals(null, []), { note: '', meals: [] });
  const brief = L.mealBrief({ days: [{ date: '2026-12-26', busy: true }], dishes: ['Chilli'], planned: [], notes: 'No nuts', extra: '' });
  assert.ok(brief.includes('No nuts') && brief.includes('Chilli'));
});
