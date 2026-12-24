// node workout/test.js
const assert = require('assert'), E = require('./engine.js');
const S = E.DEFAULTS;
const sess = (date, over) => Object.assign({ id: 's' + date, at: +E.parse(date), date, type: 'A', items: [] }, over);
const item = (id, slot, target, reps, w, feel) => ({ id, slot, target, planned: reps.length, sets: reps.map(r => ({ r, w })), feel });
const R = (l, s) => E.replay(l, s || {});
const lift = (reps, w, feel, target = 8, over) => R([sess('2027-01-04'), sess('2027-01-05', { items: [item('goblet', 'squat', 8, [8, 8], 16, 'hard')] }), sess('2027-01-07', { items: [item('goblet', 'squat', 8, [8, 8], 16, 'hard')] }), sess('2027-01-11', Object.assign({ items: [item('goblet', 'squat', target, reps, w, feel)] }, over))]).ex.goblet;
const t = (n, f) => { f(); console.log('ok', n); };

t('every slot, ladder and alternative exists', () => {
  for (const k in E.SLOT) assert(E.EX[E.SLOT[k][1]], k);
  for (const k in E.EX) [...E.EX[k].alts, E.EX[k].up, E.EX[k].down].filter(Boolean).forEach(a => assert(E.EX[a], k + '>' + a));
  Object.values(E.TYPES).forEach(T => (T.blocks || []).flat().forEach(s => assert(E.SLOT[s], s)));
});
t('right adds a rep, easy adds two, hard holds', () => {
  assert.equal(lift([8, 8], 16, 'right').r, 9); assert.equal(lift([8, 8], 16, 'easy').r, 10); assert.equal(lift([8, 8], 16, 'hard').r, 8);
});
t('no answer never progresses', () => assert.equal(lift([8, 8], 16, null).r, 8));
t('top of the range adds weight and resets reps', () => { const s = lift([12, 12], 16, 'right', 12); assert.deepEqual([s.w, s.r], [18, 8]); });
t('missing badly drops weight; a rough day does not', () => {
  assert.equal(lift([6, 5], 16, 'hard').w, 14); assert.equal(lift([6, 5], 16, 'hard', 8, { energy: 'rough' }).w, 16);
});
t('pain drops the load', () => assert(lift([8, 8], 16, 'hurt').w < 16));
t('heaviest dumbbell means more reps, not more weight', () => {
  const s = R([sess('2027-01-05', { items: [item('goblet', 'squat', 12, [12, 12], 20, 'right')] })], { max: 20 }).ex.goblet; assert.deepEqual([s.w, s.r], [20, 13]);
});
t('pull-up ladder goes up, and back down', () => {
  const up = [sess('2027-01-06', { type: 'B', items: [item('negative', 'pull', 6, [6, 6], null, 'right')] })];
  assert.equal(R([]).cur.pull, 'negative'); assert.equal(R(up).cur.pull, 'pullup');
  const down = up.concat(['2027-01-13', '2027-01-20'].map(d => sess(d, { type: 'B', items: [item('pullup', 'pull', 3, [2, 1], null, 'hard')] })));
  assert.equal(R(down).cur.pull, 'negative');
});
t('a manual swap wins', () => assert.equal(R([], { swaps: { squat: { id: 'split', at: 1 } } }).cur.squat, 'split'));
t('deleting a session undoes its progress', () => { const l = [sess('2027-01-05', { items: [item('goblet', 'squat', 12, [12, 12], 16, 'right')] })]; assert.equal(R(l).ex.goblet.w, 18); assert.equal(R([]).ex.goblet, undefined); });
t('every session fits its time, all year, however strong', () => {
  let worst = 0;
  for (const type of Object.keys(E.TYPES)) for (const budget of [10, 15, 25, 35]) for (const energy of ['rough', 'ok', 'good']) for (let w = 0; w < 52; w++) for (const top of [0, 1]) {
    if (type === 'rest' || type === 'ride') continue;
    const r = R([]); if (top) { for (const id in E.EX) r.ex[id] = { w: 20, r: E.EX[id].hi }; r.cardio.run = 40; r.cardio.work = 50; }
    const p = E.plan({ type, budget, energy, date: E.addDays(S.start, w * 7), R: r });
    assert(p.steps.length >= 3, type); const m = E.secs(p.steps) / 60;
    assert(m <= budget + 0.01, `${type} ${budget} ${energy} wk${w + 1} top${top}: ${m}`); worst = Math.max(worst, m - budget);
    if (E.TYPES[type].strength) assert(p.steps.some(s => s.k === 'set') && p.steps.some(s => s.phase === 'Stretch'));
  }
});
t('week 4 is easier than week 3', () => {
  const n = w => E.plan({ type: 'A', budget: 35, energy: 'ok', date: E.addDays(S.start, (w - 1) * 7), R: R([]) }).steps.filter(s => s.k === 'set').length;
  assert(n(4) < n(3), n(4) + ' ' + n(3)); console.log('   sets by week', [1, 2, 3, 4, 5].map(n));
});
t('a layoff eases loads', () => {
  const r = R([sess('2027-01-05', { items: [item('goblet', 'squat', 8, [8, 8], 20, 'right')] })]);
  assert.equal(E.plan({ type: 'A', budget: 35, energy: 'ok', date: '2027-01-25', R: r }).steps.find(s => s.id === 'goblet').w, 18);
});
t('runs grow when comfortable and hold when hard', () => {
  const run = feel => R([sess('2027-01-05', { type: 'run', cardio: { min: 15, plan: 15, feel } })]).cardio.run;
  assert.deepEqual([run('easy'), run('right'), run('hard')], [18, 17, 15]);
});
t('clock suggests the length', () => {
  const at = (h, m) => E.suggestBudget(E.timeLeft(new Date(2027, 0, 4, h, m), S));
  assert.deepEqual([at(5, 35), at(5, 50), at(6, 5), at(14, 0)], [35, 25, 15, 35]);
});
t('missed strength is offered on a mobility day', () => {
  assert.equal(E.catchUp(R([sess('2027-01-04')]), '2027-01-07'), 'B'); assert.equal(E.catchUp(R([sess('2027-01-04'), sess('2027-01-06', { type: 'B' })]), '2027-01-07'), null);
});
t('dates and calendar', () => {
  assert.equal(E.dow('2027-01-04'), 0); assert.equal(E.weekNo('2027-01-31', S.start), 4);
  const c = E.ics(S, '2026-12-24', new Date()); assert(c.includes('DTSTART:20270104T053000')); assert(c.includes('DTSTART:20270103T211500')); assert(c.includes('DTSTART:20270109T080000'));
  assert.equal((c.match(/BEGIN:VEVENT/g) || []).length, 7); assert(c.includes('BYDAY=MO,TU,WE,TH,FR,SU'));
});

t('changed days: weather, later, missed, and Claude’s answer is checked', () => {
  const over = (c, d) => E.apply(c, S, d, 1);
  assert.equal(E.quick('weather', R([]), '2027-01-05').today.type, 'circuit');
  assert(!E.changes(E.quick('weather', R([]), '2027-01-04')));
  const sat = E.quick('weather', R([]), '2027-01-09'); assert.deepEqual([sat.today.type, sat.days[0].type], ['rest', 'ride']);
  assert.equal(over(E.quick('later', R([]), '2027-01-04', '20:00'), '2027-01-04').over['2027-01-04'].time, '20:00');
  const wed = E.quick('missed', R([sess('2027-01-04')]), '2027-01-07'); assert.deepEqual(wed.days, [{ date: '2027-01-07', type: 'B' }]);
  assert.deepEqual(E.reflow(R([]), '2027-01-05').days, [{ date: '2027-01-05', type: 'A' }, { date: '2027-01-07', type: 'run' }]);
  // Whatever was missed, on any day: the rest day survives and weights never run three days in a row because of a move.
  for (let m = 0; m < 64; m++) for (let day = 1; day < 7; day++) {
    const log = S.week.slice(0, day).map((type, i) => m >> i & 1 ? sess(E.addDays(S.start, i), { type }) : null).filter(Boolean), now = E.addDays(S.start, day), f = E.reflow(R(log), now), s2 = Object.assign({}, S, E.apply(f, S, now, 1));
    assert.equal(E.typeOn(s2, '2027-01-10'), 'rest');
    f.days.filter(x => E.TYPES[x.type].strength).forEach(x => { const w = n => { const y = E.addDays(x.date, n), g = log.find(l => l.date === y); return y < now ? g && E.TYPES[g.type].strength : E.TYPES[E.typeOn(s2, y)].strength; }; assert(!(w(-1) && w(1)), `${m} ${day} ${x.date}`); });
  }
  assert.equal(E.reflow(R([sess('2027-01-04'), sess('2027-01-05', { type: 'run' }), sess('2027-01-06', { type: 'B' })]), '2027-01-07').days.length, 0);
  const c = E.clean({ reply: 'x', today: { type: 'swim', minutes: 500, energy: 'rough', time: '25:99' }, days: [{ date: '2027-01-08', type: 'mobility' }, { date: '2020-01-01', type: 'A' }, { date: '2027-01-09', type: '<b>' }], swaps: [{ slot: 'squat', id: 'split' }, { slot: 'squat', id: 'curl' }, { slot: '__proto__', id: 'curl' }] }, R([]), '2027-01-07');
  assert.deepEqual(c.today, { energy: 'rough' }); assert.deepEqual(c.days, [{ date: '2027-01-08', type: 'mobility' }]); assert.deepEqual(c.swaps, [{ slot: 'squat', id: 'split' }]);
  const s2 = Object.assign({}, S, E.apply(c, S, '2027-01-07', 5)); assert.equal(E.typeOn(s2, '2027-01-08'), 'mobility'); assert.equal(E.typeOn(s2, '2027-01-15'), 'C'); assert.equal(E.replay([], s2).cur.squat, 'split');
  assert.deepEqual(E.clean(null, R([]), '2027-01-07'), { reply: '', days: [], swaps: [] });
  assert(!/kg|waist/.test(E.brief(R([]), '2027-01-07', new Date(), 'hi').replace(/Recent[^\n]*/, '')));
  assert(!E.ics(S, '2027-01-04', new Date(), [E.oneOff(S, '2027-01-04', '19:45')]).includes('RRULE'));
});
