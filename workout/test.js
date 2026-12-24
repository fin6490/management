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
  const log = Array.from({ length: 35 }, (_, i) => i).filter(i => S.week[i % 7] !== 'rest').map(i => sess(E.addDays(S.start, i), { type: S.week[i % 7] }));
  const n = (w, l = log) => E.plan({ type: 'A', budget: 35, energy: 'ok', date: E.addDays(S.start, (w - 1) * 7), R: R(l.filter(s => s.date < E.addDays(S.start, (w - 1) * 7))) }).steps.filter(s => s.k === 'set').length;
  assert(n(4) < n(3), n(4) + ' ' + n(3)); const easy = l => E.isEasy(R(l), E.addDays(S.start, 21)); assert(easy(log.filter(s => s.date < E.addDays(S.start, 21)))); assert(!easy(log.slice(0, 5)), 'an easy week has to be earned'); console.log('   sets by week', [1, 2, 3, 4, 5].map(w => n(w)));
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
  assert.equal((c.match(/BEGIN:VEVENT/g) || []).length, 3); assert(c.includes('BYDAY=MO,TU,WE,TH,FR\r')); assert(c.includes('BYDAY=SA\r')); assert(c.includes('BYDAY=MO,TU,WE,TH,FR,SU'));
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
  assert.deepEqual(E.clean(null, R([]), '2027-01-07'), { reply: '', days: [], swaps: [], week: [], tune: [], sessions: [], exercises: [] });
  assert(!/waist|body.?weight|tape|scales/i.test(E.brief(R([]), '2027-01-07', new Date(), 'hi'))); assert(!/brief\([^)]*body/.test(E.brief.toString()), 'the body log is never passed in');
  assert(!E.ics(S, '2027-01-04', new Date(), [E.oneOff(S, '2027-01-04', '19:45')]).includes('RRULE'));
});
t('only ever suggests dumbbells you own', () => {
  const W = { weights: '5, 7.5, 10 15,20kg' }, go = (reps, w, target, feel) => R([sess('2027-01-05', { items: [item('goblet', 'squat', target, reps, w, 'hard')] }), sess('2027-01-07', { items: [item('goblet', 'squat', target, reps, w, 'hard')] }), sess('2027-01-11', { items: [item('goblet', 'squat', target, reps, w, feel)] })], W).ex.goblet;
  assert.deepEqual(E.rack(W), [5, 7.5, 10, 15, 20]);
  assert.deepEqual([go([12, 12], 10, 12, 'right').w, go([12, 12], 10, 12, 'right').r], [10, 13]); // 10 to 15 is a big jump, so more reps first
  assert.deepEqual([go([15, 15], 10, 15, 'right').w, go([15, 15], 10, 15, 'right').r], [15, 8]);
  assert.equal(go([5, 5], 20, 8, 'hard').w, 15); assert.equal(go([20, 20], 20, 20, 'right').w, 20);
  for (const w of [5, 7.5, 10, 15, 20]) for (const share of [0, .1, .2]) assert(E.rack(W).includes(E.lighter(E.EX.goblet, w, W, share)));
});
t('a short run doesn’t make the next one longer', () => {
  const run = (plan, min) => R([sess('2027-01-05', { type: 'run', cardio: { min, plan, feel: 'easy' } })]).cardio.run;
  assert.equal(run(8, 8), 15); assert.equal(run(15, 15), 18);
});
t('after a break every exercise restarts lighter, not just the first day’s', () => {
  const l = [sess('2027-01-05', { items: [item('goblet', 'squat', 10, [10, 10], 20, 'right')] }), sess('2027-01-06', { type: 'B', items: [item('hip', 'hips', 12, [12, 12], 20, 'right')] }), sess('2027-01-20', { items: [item('goblet', 'squat', 8, [8, 8], 18, 'right')] })];
  assert.equal(E.aim(R(l), 'goblet', '2027-01-22').w, 18); assert.equal(E.aim(R(l), 'hip', '2027-01-22').w, 18); assert.equal(E.aim(R(l.slice(0, 2)), 'hip', '2027-01-13').w, 20);
});
t('something that hurt comes with a swap', () => {
  const p = E.plan({ type: 'A', budget: 35, energy: 'ok', date: '2027-01-11', R: R([sess('2027-01-05', { items: [item('goblet', 'squat', 8, [8, 8], 16, 'hurt')] })]) });
  assert.equal(p.hurt[0].id, 'goblet'); assert(p.hurt[0].to && p.hurt[0].to !== 'goblet' && !p.steps.some(s => s.id === p.hurt[0].to));
});
t('Claude can change the usual week for good', () => {
  const c = E.clean({ week: [{ day: 'WE', type: 'rest' }, { day: 'XX', type: 'A' }, { day: 'TH', type: 'nope' }] }, R([]), '2026-12-24');
  assert.deepEqual(c.week, [{ i: 2, type: 'rest' }]); assert.equal(E.apply(c, S, '2026-12-24', 1).week[2], 'rest'); assert(E.brief(R([]), '2026-12-24', new Date(), 'x').includes('not started'));
});
t('whatever hurts, the swap is never a barbell lift, and there is always one', () => {
  for (const type of ['A', 'B', 'C']) for (const slot of E.TYPES[type].blocks.flat()) {
    const id = R([]).cur[slot], r = R([sess('2027-01-05', { type, items: [item(id, slot, 8, [8, 8], 10, 'hurt')] })]);
    const h = E.plan({ type, budget: 35, energy: 'ok', date: '2027-01-12', R: r }).hurt; assert.equal(h.length, 1, slot); assert(!E.EX[h[0].to].bar, slot);
  }
});
t('app and widget share the plan, ticks and moves', () => {
  const day = '2027-01-06', r = R([sess('2027-01-04'), sess('2027-01-05', { id: 's-9', type: 'run', tick: true })], { linkLast: 10, over: { '2027-01-07': { type: 'circuit', time: '19:30' } } }), o = E.linkOut(r, day), i = E.dayDiff(o.mon, day);
  assert.equal(o.plan.slice(i - 2, i + 5), 'ArBqCbx'); assert.equal(o.done.slice(i - 2, i + 1), 'Ar.'); assert.equal(o.tick.slice(i - 2, i + 1), '.1.'); assert.equal(o.times['2027-01-07'], '19:30'); assert.equal(o.plan.length, 49);
  assert(!/weight|note|kg/.test(JSON.stringify(o)));
  const got = E.linkIn(r, [{ id: 12, k: 'plan', set: { '2027-01-07': 'B', '2027-01-06': 'm', '2027-01-01': 'A', 'x': 'A', '2027-01-08': '<b>' } }, { id: 11, k: 'done', d: day, t: 'B' }, { id: 9, k: 'done', d: '2027-01-03', t: 'A' }, null, { id: 'x' }], day);
  assert.deepEqual(got.over, { '2027-01-07': 'B', '2027-01-06': 'mobility' }); assert.deepEqual(Object.keys(got.put), ['s-11']); assert.equal(got.last, 12);
  assert.deepEqual(E.linkIn(R([got.put['s-11']], { linkLast: 12 }), [{ id: 11, k: 'done', d: day, t: 'B' }], day).put, {}, 'an op is used once');
});
t('undoing a tick never removes a real session', () => {
  const r = R([sess('2027-01-05', { id: 'real' }), sess('2027-01-05', { id: 'tick', type: 'run', tick: true })]);
  assert.deepEqual(E.linkIn(r, [{ id: 5, k: 'undo', d: '2027-01-05' }], '2027-01-05').drop, ['tick']);
  assert.deepEqual(E.linkIn(r, [{ id: 5, k: 'done', d: '2027-01-06', t: 'B' }, { id: 6, k: 'undo', d: '2027-01-06' }], '2027-01-06').put, {});
  assert.deepEqual(E.linkIn(r, [{ id: 5, k: 'done', d: '2027-01-05', t: 'A' }], '2027-01-05').put, {}, 'already logged in the app');
});
t('a tick keeps your place but never changes a lift', () => {
  const a = R([sess('2027-01-04', { items: [item('goblet', 'squat', 8, [8, 8], 12, 'right')] })]), p = E.linkIn(a, [{ id: Date.parse('2027-01-05T06:00:00Z'), k: 'done', d: '2027-01-05', t: 'r' }], '2027-01-05').put, b = R([sess('2027-01-04', { items: [item('goblet', 'squat', 8, [8, 8], 12, 'right')] }), ...Object.values(p)]);
  assert.deepEqual(b.ex, a.ex); assert.deepEqual(b.cardio, a.cardio); assert.equal(b.list.length, 2);
});
t('Claude can develop the training, and removing a change puts it all back', () => {
  const log = Array.from({ length: 6 }, (_, i) => sess(E.addDays('2027-01-04', i * 2), { type: 'A', items: [item('goblet', 'squat', 8, [8, 8], 12, 'right')] })), day = '2027-01-18', r = R(log), plain = JSON.stringify([r.ex, r.cur]);
  const c = E.clean({ reply: 'More legs.', tune: [{ slot: 'press', sets: 4, lo: 5, hi: 8 }, { slot: 'squat', kg: 14 }], sessions: [{ type: 'A', slots: ['squat', 'press', 'row', 'core', 'nope'] }], exercises: [{ slot: 'core', name: 'Hollow hold', kind: 'time', lo: 20, hi: 40, cue: 'Lower back down.' }], cardio: { run: 18 }, about: 'Wants stronger legs.' }, r, day);
  assert.equal(c.tune.length, 2); assert.deepEqual(c.sessions[0].slots, ['squat', 'press', 'row', 'core']); assert.equal(E.words(c, r).length, 5); assert(E.words(c, r).some(w => w.includes('Hollow hold')));
  const at = +E.parse(day), S2 = E.apply(c, r.S, day, at), n = E.replay(log, { ...r.S, ...S2 });
  assert.equal(S2.about, 'Wants stronger legs.'); assert.equal(n.ex.goblet.w, 14); assert.equal(n.cardio.run, 18); assert.equal(E.EX.bench.lo, 5);
  const p = E.plan({ type: 'A', budget: 35, energy: 'ok', date: day, R: n }), sets = k => p.steps.filter(x => x.slot === k).length;
  assert.deepEqual([...new Set(p.steps.filter(x => x.slot).map(x => x.slot))].sort(), ['core', 'press', 'row', 'squat']); assert.equal(sets('press'), 4); assert.equal(sets('row'), 3); assert(p.steps.some(x => x.id && E.EX[x.id].name === 'Hollow hold'));
  const back = E.replay(log, { ...r.S, ...S2, coach: [] }); assert.equal(JSON.stringify([back.ex, back.cur]), plain); assert.equal(E.EX.bench.lo, 8); assert.equal(E.TYPES.A.blocks.flat().length, 6); assert(!Object.values(E.EX).some(x => x.own));
});
t('a coaching change can’t be silly, unsafe or broken', () => {
  const r = R([sess('2027-01-05', { items: [item('goblet', 'squat', 8, [8, 8], 12, 'right')] })], { weights: '5, 10, 12, 15, 20' }), c = o => E.clean(o, r, '2027-01-06');
  assert.equal(c({ tune: [{ slot: 'squat', kg: 100 }] }).tune[0].w, 15); assert.equal(c({ tune: [{ slot: 'press', kg: 100 }] }).tune[0].w, 15); assert.equal(c({ tune: [{ slot: 'squat', sets: 99 }] }).tune[0].sets, 5);
  assert.deepEqual(c({ tune: [{ slot: '__proto__', sets: 3 }, { slot: 'press', lo: 'x' }, null, 4], sessions: [{ type: 'A', slots: ['squat'] }, { type: 'run', slots: ['squat', 'press', 'row'] }], exercises: [{ slot: 'squat', name: 'Goblet squat', kind: 'load', lo: 8, hi: 12 }, { slot: 'core', name: 'x', kind: 'time' }, { slot: 'core', name: 'Thing', kind: 'magic', lo: 5 }], cardio: 'lots' }), { reply: '', days: [], swaps: [], week: [], tune: [], sessions: [], exercises: [] });
  assert.equal(c({ cardio: { run: 500 } }).cardio.run, 20); assert(!c({ exercises: [{ slot: 'core', name: '<img src=x onerror=1>', kind: 'time', lo: 20 }] }).exercises.some(x => /[<>]/.test(x.name)));
});
t('every shape Claude can give a session still fits its time', () => {
  const day = '2027-03-10', log = Array.from({ length: 8 }, (_, i) => sess(E.addDays('2027-02-15', i * 2)));
  for (const k of [3, 4, 5, 6, 7, 8]) for (const sets of [1, 2, 3, 4, 5]) for (const budget of [15, 25, 35]) for (const energy of ['ok', 'rough']) {
    const slots = Object.keys(E.SLOT).slice(0, k), n = E.replay(log, { coach: [{ at: +E.parse(day), sessions: [{ type: 'A', slots }], tune: slots.map(slot => ({ slot, sets })) }] }), p = E.plan({ type: 'A', budget, energy, date: day, R: n });
    assert(E.secs(p.steps) <= budget * 60 + 60, [k, sets, budget, energy, E.secs(p.steps)].join()); assert(p.steps.some(x => x.k === 'set')); p.steps.filter(x => x.k === 'set').forEach(x => assert(x.n <= x.of));
  }
});
t('the brief carries what was said and remembered, never weight or waist', () => {
  const b = E.brief(R([sess('2027-01-05', { note: 'left knee sore', items: [item('goblet', 'squat', 8, [8, 7], 12, 'hard')] })], { about: 'Bad left knee.', weights: '5,10' }), '2027-01-06', new Date('2027-01-06T06:00'), 'Make it harder', [{ said: 'hello', reply: 'hi', ok: true }]);
  for (const x of ['left knee sore', 'Bad left knee.', '5, 10 kg only', '12kg×8', 'Make it harder', '"hello"']) assert(b.includes(x), x); assert(b.length < 14000, b.length);
});
