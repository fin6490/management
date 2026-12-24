/* Training logic for the dawn workout app. No page code in here: everything is a pure
   function of the saved log and the settings, so it can be tested with Node (test.js).
   Progress is never stored. It is replayed from the log each time, so correcting or
   deleting an old session corrects everything that followed from it. */
(function (root) {
  // kind: load = weighted, reps = bodyweight, time = held for seconds.
  // up / down = the harder / easier version that the app moves you to by itself.
  const EX = {
    goblet:   { name: 'Goblet squat', kind: 'load', unit: 'one dumbbell', lo: 8, hi: 12, cue: 'Hold it at your chest. Sit down between your knees, whole foot flat.', alts: ['split', 'lunge', 'bbsquat'] },
    bbsquat:  { name: 'Barbell back squat', kind: 'load', unit: 'total', bar: 1, lo: 6, hi: 10, cue: 'Only with a rack or stands. Brace, sit down, drive the floor away.', alts: ['goblet', 'split'] },
    split:    { name: 'Bulgarian split squat', kind: 'load', unit: 'each hand', lo: 6, hi: 10, side: 1, cue: 'Back foot on the bench. Drop straight down, front heel stays planted.', alts: ['lunge', 'goblet'] },
    lunge:    { name: 'Reverse lunge', kind: 'load', unit: 'each hand', lo: 8, hi: 12, side: 1, cue: 'Step back softly, knee just above the floor, push through the front heel.', alts: ['split', 'goblet'] },
    bench:    { name: 'Dumbbell bench press', kind: 'load', unit: 'each hand', lo: 8, hi: 12, cue: 'Shoulder blades tucked into the bench. Lower for a slow count of two.', alts: ['bbbench', 'pushup'] },
    bbbench:  { name: 'Barbell bench press', kind: 'load', unit: 'total', bar: 1, lo: 6, hi: 10, cue: 'On your own this early: leave two reps in hand and no collars on the bar.', alts: ['bench', 'pushup'] },
    close:    { name: 'Close-grip dumbbell press', kind: 'load', unit: 'each hand', lo: 8, hi: 12, cue: 'Dumbbells touching, elbows close to your ribs. Triceps do the work.', alts: ['bench', 'pushup'] },
    ohp:      { name: 'Seated shoulder press', kind: 'load', unit: 'each hand', lo: 8, hi: 12, cue: 'Ribs down, press up and slightly back. Stop short of locking out hard.', alts: ['raise', 'pushup'] },
    row:      { name: 'One-arm row', kind: 'load', unit: 'one dumbbell', lo: 8, hi: 12, side: 1, cue: 'Hand and knee on the bench. Pull your elbow to your hip pocket.', alts: ['bentrow'] },
    bentrow:  { name: 'Bent-over row', kind: 'load', unit: 'each hand', lo: 8, hi: 12, cue: 'Hinge until your chest faces the floor. Flat back, pull to your waist.', alts: ['row'] },
    rdl:      { name: 'Romanian deadlift', kind: 'load', unit: 'each hand', lo: 8, hi: 12, cue: 'Push your hips back, weights skim your legs. Stop when hamstrings pull.', alts: ['bbrdl', 'hip'] },
    bbrdl:    { name: 'Barbell Romanian deadlift', kind: 'load', unit: 'total', bar: 1, lo: 6, hi: 10, cue: 'Hips back, bar against your thighs, flat back throughout.', alts: ['rdl', 'hip'] },
    slrdl:    { name: 'Single-leg deadlift', kind: 'load', unit: 'one dumbbell', lo: 6, hi: 10, side: 1, cue: 'Fingertips on the wall if you wobble. Hips stay level.', alts: ['rdl', 'hip'] },
    hip:      { name: 'Hip thrust off the bench', kind: 'load', unit: 'one dumbbell', lo: 10, hi: 15, cue: 'Shoulders on the bench, dumbbell on your hips. Squeeze for one second.', alts: ['rdl'] },
    raise:    { name: 'Lateral raise', kind: 'load', unit: 'each hand', lo: 10, hi: 15, cue: 'Go light. Lead with your elbows, stop at shoulder height.', alts: ['ohp'] },
    curl:     { name: 'Hammer curl', kind: 'load', unit: 'each hand', lo: 8, hi: 12, cue: 'Thumbs up, elbows still, slow on the way down.', alts: ['raise'] },
    pullup:   { name: 'Pull-up', kind: 'reps', lo: 3, hi: 10, down: 'negative', cue: 'From a dead hang, chest towards the bar. No kicking.', alts: ['negative', 'row'] },
    negative: { name: 'Slow-lowering pull-up', kind: 'reps', lo: 3, hi: 6, up: 'pullup', cue: 'Step up from the bench, then take five seconds to lower yourself.', alts: ['pullup', 'row'] },
    pushup:   { name: 'Push-up', kind: 'reps', lo: 6, hi: 15, up: 'raisedpush', down: 'handspush', cue: 'Body in one line, chest to a fist off the floor.', alts: ['handspush', 'raisedpush', 'bench'] },
    handspush:{ name: 'Push-up, hands on the bench', kind: 'reps', lo: 6, hi: 15, up: 'pushup', cue: 'Bench against a wall so it can’t slide. Body in one line.', alts: ['pushup', 'bench'] },
    raisedpush:{ name: 'Push-up, feet on the bench', kind: 'reps', lo: 6, hi: 15, down: 'pushup', cue: 'Tummy tight so your back doesn’t sag.', alts: ['pushup', 'bench'] },
    deadbug:  { name: 'Dead bug', kind: 'reps', lo: 6, hi: 12, side: 1, cue: 'Lower back pressed into the floor. Opposite arm and leg, slowly.', alts: ['sideplank', 'kneeraise'] },
    kneeraise:{ name: 'Hanging knee raise', kind: 'reps', lo: 5, hi: 12, cue: 'Curl your hips up, no swinging.', alts: ['deadbug', 'sideplank'] },
    sideplank:{ name: 'Side plank', kind: 'time', lo: 20, hi: 45, side: 1, cue: 'Elbow under shoulder, hips high. Bottom knee down if you need it.', alts: ['deadbug', 'kneeraise'] }
  };

  const TYPES = {
    A: { name: 'Strength A', sub: 'Squat, press and row', strength: 1, blocks: [['squat', 'press'], ['row', 'hinge'], ['overhead', 'core']], end: 'legs' },
    B: { name: 'Strength B', sub: 'Lunge, pull-ups and hips', strength: 1, blocks: [['lunge', 'pull'], ['hips', 'push'], ['shoulders', 'side']], end: 'upper' },
    C: { name: 'Strength C', sub: 'Single-leg work, arms and core', strength: 1, blocks: [['split', 'back'], ['balance', 'close'], ['arms', 'hang']], end: 'legs' },
    run: { name: 'Run', sub: 'Easy enough to talk', cardio: 1, end: 'cardio' },
    circuit: { name: 'Quiet indoor circuit', sub: 'For dark, wet or home-alone mornings', cardio: 1, end: 'cardio' },
    ride: { name: 'Mountain bike', sub: 'The long one', cardio: 1, end: 'cardio' },
    mobility: { name: 'Mobility', sub: 'Stretch, top to toe' },
    rest: { name: 'Rest', sub: 'Nothing planned' }
  };
  const SLOT = {
    squat: ['Squat', 'goblet'], press: ['Press', 'bench'], row: ['Row', 'row'], hinge: ['Hinge', 'rdl'],
    overhead: ['Overhead', 'ohp'], core: ['Core', 'deadbug'], lunge: ['Lunge', 'lunge'], pull: ['Pull-up', 'pullup'],
    hips: ['Hips', 'hip'], push: ['Push-up', 'pushup'], shoulders: ['Shoulders', 'raise'], side: ['Side core', 'sideplank'],
    split: ['Split squat', 'split'], back: ['Back', 'bentrow'], balance: ['Balance', 'slrdl'], close: ['Triceps', 'close'],
    arms: ['Arms', 'curl'], hang: ['Hanging core', 'kneeraise']
  };

  const WARM = [
    ['March on the spot', 40, 'Knees up, soft feet. No star jumps: the house is asleep.'],
    ['Cat-cow', 40, 'On hands and knees, breathe out as you round up.'],
    ['Squat and reach', 45, 'Slow bodyweight squat, then arms overhead.'],
    ['Hip opener lunge', 30, 'Long lunge, elbow towards your front foot, then rotate up.', 1],
    ['Arm circles', 30, 'Small to big, then the other way.'],
    ['Light first set', 45, 'A few easy reps of your first exercise with a light weight.']
  ];
  const STRETCH = {
    legs: [['Hip flexor stretch', 40, 'Half-kneeling, tuck your tailbone under.', 1], ['Hamstring stretch', 35, 'Heel on the bench, flat back, lean forward.', 1], ['Chest stretch', 45, 'Forearms on a door frame, step through.'], ['Dead hang', 25, 'Hang from the bar and let your shoulders open.']],
    upper: [['Chest stretch', 45, 'Forearms on a door frame, step through.'], ['Child’s pose, reaching', 45, 'Sit back on your heels and walk your hands out.'], ['Figure-four stretch', 40, 'On your back, ankle over knee, pull it in.', 1], ['Dead hang', 25, 'Hang from the bar and let your shoulders open.']],
    cardio: [['Calf stretch', 35, 'Hands on the wall, back heel down.', 1], ['Hip flexor stretch', 40, 'Half-kneeling, tuck your tailbone under.', 1], ['Quad stretch', 30, 'Heel to backside, knees together.', 1]]
  };
  const MOBILITY = [
    ['Cat-cow', 60, 'Move with your breath.'],
    ['Hip flexor stretch', 60, 'Half-kneeling, tuck your tailbone under.', 1],
    ['Hamstring stretch', 60, 'Heel on the bench, flat back, lean forward.', 1],
    ['Open book', 45, 'Lie on your side, open your top arm across and follow it.', 1],
    ['Figure-four stretch', 60, 'On your back, ankle over knee, pull it in.', 1],
    ['Deep squat hold', 60, 'Hold the bench for balance. Heels down.'],
    ['Child’s pose, reaching', 60, 'Sit back on your heels and walk your hands out.'],
    ['Calf stretch', 45, 'Hands on the wall, back heel down.', 1],
    ['Seated hip switches', 60, 'Knees bent, sway both to one side, then the other.'],
    ['Chest stretch', 45, 'Forearms on a door frame, step through.'],
    ['Dead hang', 30, 'Hang from the bar and let your shoulders open.'],
    ['Lie still and breathe', 60, 'In for four, out for six.']
  ];
  const CIRCUIT = [
    ['Shadow boxing', 'Light on your feet, hands back to your chin.'],
    ['Step-ups on the bench', 'Bench against a wall. Whole foot on, step down quietly.'],
    ['Squat to press', 'Light dumbbells, one smooth movement.'],
    ['Slow mountain climbers', 'Knee to chest, place each foot, don’t jump.'],
    ['Bent-over row, light', 'Flat back, quick up, slow down.']
  ];

  const DEFAULTS = {
    start: '2027-01-04', wake: '05:30', kids: '06:30', buffer: 10, weekend: '08:00', evening: '21:15',
    week: ['A', 'run', 'B', 'mobility', 'C', 'ride', 'rest'], // Monday first
    step: 2, max: null, weights: '', pullups: null, sound: true, buzz: true, swaps: {}, over: {}
  };

  // ---- dates: always local, never UTC ----
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const dow = s => (parse(s).getDay() + 6) % 7;
  const monday = s => addDays(s, -dow(s));
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const stampLess = (t, n) => { const m = (mins(t) - n + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  const weekNo = (date, start) => Math.max(1, Math.floor(dayDiff(monday(start), date) / 7) + 1);
  const isEasyWeek = w => w % 4 === 0;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // Weights you can actually pick up: the dumbbells you listed, or steps of a set size.
  const rack = S => [...new Set(String(S.weights || '').split(/[^\d.]+/).map(Number).filter(n => n > 0 && n < 200))].sort((a, b) => a - b);
  const stepFor = (ex, S) => ex.bar ? 2.5 : (Number(S.step) || 2);
  const heavier = (ex, w, S) => {
    const l = ex.bar ? [] : rack(S);
    if (l.length) return l.find(n => n > w) || null;
    const n = Math.round((w + stepFor(ex, S)) * 100) / 100;
    return !ex.bar && S.max && n > S.max ? null : n;
  };
  // At least one step lighter, and by about this share of the weight.
  const lighter = (ex, w, S, share) => {
    const l = ex.bar ? [] : rack(S), step = stepFor(ex, S), to = w * (1 - (share || 0));
    if (l.length) return l.filter(n => n < w && n <= to).pop() || Math.min(w, l[0]);
    return Math.max(step, Math.min(w - step, Math.floor(to / step) * step));
  };
  const amount = (ex, r) => ex.kind === 'time' ? r + 's' : r + (r === 1 ? ' rep' : ' reps');
  const baseFor = (slot, S) => slot === 'pull' && !(S.pullups >= 5) ? 'negative' : SLOT[slot][1];

  // One exercise, one session -> what to do next time, and why.
  function advance(id, prev, e, S, light) {
    const ex = EX[id], st = Object.assign({ w: null, r: ex.lo, fails: 0, n: 0 }, prev);
    const sets = (e.sets || []).filter(s => s && Number(s.r) > 0);
    if (!sets.length) return { st, note: '' };
    const target = Number(e.target) || st.r, low = Math.min(...sets.map(s => Number(s.r)));
    const used = sets.map(s => Number(s.w)).filter(w => w > 0);
    if (ex.kind === 'load' && used.length) st.w = Math.max(...used);
    st.n++;
    const inc = ex.kind === 'time' ? 5 : 1;
    const kg = () => st.w ? ` at ${st.w} kg` : '';
    if (e.feel === 'hurt') {
      st.hurt = true; st.r = ex.lo; st.fails = 0;
      if (st.w) st.w = lighter(ex, st.w, S, 0.2);
      return { st, note: 'It hurt, so it drops back. You’ll be offered a swap next time, and get it looked at if it carries on.' };
    }
    st.hurt = false;
    // A big jump to the next dumbbell has to be earned with a few extra reps first.
    const up = ex.kind === 'load' && st.w ? heavier(ex, st.w, S) : null, top = ex.hi + (up && up > st.w * 1.2 ? 3 : 0);
    if (low >= target) {
      st.fails = 0;
      const enough = sets.length >= Math.min(2, Number(e.planned) || 2);
      if (!e.feel || e.feel === 'hard' || light || !enough) {
        st.r = clamp(target, ex.lo, Math.max(top, target));
        const why = !enough ? 'only part done' : light ? 'it was a lighter day' : 'that was hard enough';
        return { st, note: `Same again: ${amount(ex, st.r)}${kg()}, because ${why}.` };
      }
      const easy = e.feel === 'easy', capped = !up;
      if (ex.kind === 'load' && st.w && !capped && easy && st.n <= 2) {
        st.w = up; st.r = target;
        return { st, note: `Up to ${st.w} kg. Still finding your starting weight.` };
      }
      const next = Math.min(low, Math.max(top, target)) + inc * (easy ? 2 : 1);
      if (next <= top) { st.r = next; return { st, note: `Up to ${amount(ex, next)}${kg()}.` }; }
      if (low < top) { st.r = top; return { st, note: `Up to ${amount(ex, top)}${kg()}.` }; }
      if (ex.kind === 'load') {
        if (!st.w) { st.r = ex.hi; return { st, note: 'Enter the weight you use and it can start going up.' }; }
        if (capped) { st.r = Math.min(ex.hi + 8, next); return { st, note: `That’s your heaviest dumbbell, so ${amount(ex, st.r)} next. Lower for a count of three.` }; }
        st.w = up; st.r = ex.lo;
        return { st, note: `Up to ${st.w} kg, back to ${amount(ex, ex.lo)}.` };
      }
      if (ex.up) { st.r = ex.hi; return { st, move: ex.up, note: `Moving up to: ${EX[ex.up].name.toLowerCase()}.` }; }
      st.r = Math.min(next, ex.hi * 2);
      return { st, note: `Up to ${amount(ex, st.r)}.` };
    }
    if (light) return { st, note: `Same again: ${amount(ex, st.r)}${kg()}. A rough day doesn’t count against you.` };
    st.fails++;
    if (low >= ex.lo && st.fails < 2) { st.r = target; return { st, note: `Same again: ${amount(ex, target)}${kg()}.` }; }
    if (ex.kind === 'load' && st.w > lighter(ex, st.w, S) && (low < ex.lo || st.fails >= 2)) {
      st.w = lighter(ex, st.w, S, 0.1);
      st.r = clamp(low, ex.lo, ex.hi); st.fails = 0;
      return { st, note: `Down to ${st.w} kg so every rep is a good one.` };
    }
    if (ex.down && low < ex.lo && st.fails >= 2) { st.fails = 0; st.r = ex.lo; return { st, move: ex.down, note: `Building up with: ${EX[ex.down].name.toLowerCase()}.` }; }
    st.r = clamp(low, ex.lo, ex.hi);
    return { st, note: `Aim for ${amount(ex, st.r)}${kg()}.` };
  }

  function advanceCardio(type, c, s) {
    const feel = s.cardio && s.cardio.feel, done = Number(s.cardio && s.cardio.min) || 0;
    if (!feel || !done) return '';
    const light = s.energy === 'rough' || s.easyWeek;
    if (type === 'circuit') {
      if (feel === 'easy' && !light) c.work = Math.min(50, c.work + 5);
      if (feel === 'hard' && !light) c.work = Math.max(25, c.work - 5);
      return `Next circuit: ${c.work}s on, ${60 - c.work}s off.`;
    }
    const cap = type === 'run' ? 40 : 150, plus = type === 'run' ? { easy: 3, right: 2 } : { easy: 10, right: 5 };
    const plan = Number(s.cardio.plan) || c[type], was = c[type];
    if (light) return `Next time: about ${was} min.`;
    // A short morning isn't a reason to run further next time: only a full-length one moves it on.
    const full = plan >= was * 0.9;
    if (feel === 'hurt') c[type] = Math.max(10, Math.round(was * 0.7));
    else if (feel === 'hard') { c[type + 'Hard'] = (c[type + 'Hard'] || 0) + 1; if (c[type + 'Hard'] > 1) { c[type] = Math.max(10, was - plus.easy); c[type + 'Hard'] = 0; } }
    else { c[type + 'Hard'] = 0; if (full && done >= plan * 0.9) c[type] = clamp(Math.max(was, Math.min(done, was + plus.easy)) + plus[feel], 10, cap); }
    if (feel === 'hurt') return `Cut to ${c[type]} min. If it still hurts, skip it and get it looked at.`;
    return c[type] > was ? `Next time: ${c[type]} min of it.` : `Next time: stay at ${c[type]} min.`;
  }

  // Replay the whole log, oldest first.
  function replay(sessions, settings) {
    const S = Object.assign({}, DEFAULTS, settings), ex = {}, cur = {}, notes = {}, first = {};
    const cardio = { run: 15, ride: 45, circuit: 0, work: 35 };
    for (const k in SLOT) cur[k] = baseFor(k, S);
    const swaps = Object.entries(S.swaps || {}).filter(([k, v]) => SLOT[k] && v && EX[v.id]).sort((a, b) => a[1].at - b[1].at);
    let si = 0;
    const applySwaps = t => { while (si < swaps.length && swaps[si][1].at <= t) { cur[swaps[si][0]] = swaps[si][1].id; si++; } };
    const list = sessions.slice().sort((a, b) => a.at - b.at);
    for (const s of list) {
      applySwaps(s.at);
      const out = notes[s.id] = [], light = s.energy === 'rough' || !!s.easyWeek;
      for (const e of s.items || []) {
        if (!EX[e.id]) continue;
        const r = advance(e.id, ex[e.id], e, S, light);
        if (!r.note) continue;
        ex[e.id] = r.st; r.st.date = s.date;
        if (!first[e.id]) first[e.id] = { w: Math.max(0, ...e.sets.map(x => Number(x.w) || 0)), r: Math.max(0, ...e.sets.map(x => Number(x.r) || 0)), date: s.date };
        if (r.move && cur[e.slot] === e.id) cur[e.slot] = r.move;
        out.push({ name: EX[e.id].name, note: r.note });
      }
      if (s.cardio && TYPES[s.type]) { const n = advanceCardio(s.type, cardio, s); if (n) out.push({ name: TYPES[s.type].name, note: n }); }
    }
    applySwaps(Infinity);
    return { S, ex, cur, cardio, notes, first, list };
  }

  const move = (phase, m) => m[3]
    ? [{ k: 'timed', phase, name: m[0], side: 'Left side', cue: m[2], sec: m[1] }, { k: 'timed', phase, name: m[0], side: 'Right side', cue: m[2], sec: m[1] }]
    : [{ k: 'timed', phase, name: m[0], cue: m[2], sec: m[1] }];
  const secs = steps => steps.reduce((t, s) => t + (s.k === 'set' ? s.est : s.sec || 0) + (s.k === 'timed' && s.phase !== 'Main' ? 4 : 0), 0);
  const fit = (list, phase, budget) => { // whole moves only, in order, until the time is used
    const out = []; let t = 0;
    for (const m of list) { const st = move(phase, m), n = secs(st); if (t + n <= budget) { out.push(...st); t += n; } }
    return out;
  };

  // The last day before a break of ten days or more, if the break is recent enough to matter.
  function breakBefore(R, date) {
    const days = R.list.filter(s => s.date <= date && TYPES[s.type] && TYPES[s.type].strength).map(s => s.date).concat(date);
    for (let i = days.length - 1; i > 0; i--) { if (dayDiff(days[i], date) > 14) return null; if (dayDiff(days[i - 1], days[i]) >= 10) return days[i - 1]; }
    return null;
  }
  // What to aim for on one exercise today. Anything not done since a break starts lighter.
  function aim(R, id, date) {
    const ex = EX[id], st = R.ex[id], off = breakBefore(R, date);
    if (!st) return { w: null, target: ex.lo };
    const ease = off && st.date <= off;
    return { w: ex.kind !== 'load' || !st.w ? null : ease ? lighter(ex, st.w, R.S, 0.1) : st.w, target: ease ? ex.lo : st.r };
  }
  const setTime = (id, target) => Math.round((EX[id].kind === 'time' ? target : target * 3.2) * (EX[id].side ? 2 : 1) + 18);
  // Every fourth week is easier, but only if you've trained enough for it to be earned.
  const isEasy = (R, date) => { const m = monday(date); return isEasyWeek(weekNo(date, R.S.start)) && R.list.filter(s => s.date < m && dayDiff(s.date, m) <= 21).length >= 6; };

  // Build one session that fits the time and the morning you are having.
  function plan(o) {
    const { type, budget, energy, date, R } = o, S = R.S, T = TYPES[type];
    const week = weekNo(date, S.start), easyWeek = isEasy(R, date), notes = [];
    const past = R.list.filter(s => s.date <= date), last = past[past.length - 1];
    const strength = past.filter(s => TYPES[s.type] && TYPES[s.type].strength);
    const lastS = strength[strength.length - 1];
    const wiped = past.length > 1 && past.slice(-2).every(s => s.feel === 'wiped');
    const gap = lastS ? dayDiff(lastS.date, date) : 0;
    const rough = energy === 'rough' || (wiped && energy !== 'good');
    let steps = [], planned = 0;
    if (easyWeek) notes.push('Easier week, on purpose: every fourth week you do less and come back stronger.');
    if (energy === 'rough') notes.push('Rough night, so this is a lighter version. Weights hold where they are.');
    else if (wiped && rough) notes.push('The last two wiped you out, so this one is lighter.');

    if (T.strength) {
      if (gap >= 10) notes.push(`${gap} days since your last weights session, so loads start a little lighter.`);
      const short = budget <= 15, warm = fit(WARM, 'Warm-up', budget <= 10 ? 90 : short ? 125 : 270);
      const stretch = fit(STRETCH[T.end], 'Stretch', budget <= 10 ? 50 : short ? 90 : 230);
      const early = strength.length < 5, base = early || easyWeek || rough ? 2 : 3;
      if (early) notes.push('Your first five weights sessions are two sets of each. Stop with a few reps left in you.');
      let blocks = T.blocks.map(b => ({ slots: b, sets: base }));
      if (rough && budget > 15) blocks.length = 2;
      const build = () => {
        const out = [];
        blocks.forEach((b, bi) => {
          for (let n = 1; n <= b.sets; n++) {
            b.slots.forEach(slot => {
              const id = R.cur[slot], t = aim(R, id, date);
              out.push({ k: 'set', phase: 'Main', slot, id, n, of: b.sets, target: t.target, w: t.w, est: setTime(id, t.target) });
            });
            if (n < b.sets || bi < blocks.length - 1) out.push({ k: 'rest', phase: 'Main', sec: (bi === 0 ? 60 : 45) + (rough ? 15 : 0) });
          }
        });
        return out;
      };
      const room = budget * 60 - secs(warm) - secs(stretch);
      let main = build();
      while (secs(main) > room) {
        const i = blocks.length - 1, trim = blocks.map(b => b.sets).lastIndexOf(3);
        if (trim >= 0) blocks[trim].sets = 2;
        else if (blocks.length > 1) blocks.pop();
        else if (blocks[i].sets > 1) blocks[i].sets--;
        else break;
        main = build();
      }
      steps = [...warm, ...main, ...stretch];
    } else if (type === 'run') {
      const end = fit(STRETCH.cardio, 'Stretch', budget <= 10 ? 0 : budget <= 15 ? 80 : 230);
      const room = Math.floor((budget * 60 - secs(end)) / 60) - 5;
      planned = Math.max(5, Math.min(rough || easyWeek ? Math.round(R.cardio.run * 0.8) : R.cardio.run, room));
      const runs = past.filter(s => s.type === 'run').length, quick = runs >= 3 && runs % 2 === 1 && !rough && planned >= 12;
      steps.push({ k: 'timed', phase: 'Main', go: 1, name: 'Brisk walk', cue: 'Lights on, hi-vis on. Let your breathing settle.', sec: 180 });
      if (quick) {
        const n = Math.min(8, 3 + Math.floor(runs / 3)), lead = Math.max(4, Math.floor((planned - n * 2) / 2) + 2), reps = Math.min(n, Math.floor((planned - lead) / 2));
        steps.push({ k: 'timed', phase: 'Main', go: 1, name: 'Easy run', cue: 'You should be able to talk in full sentences.', sec: lead * 60 });
        for (let i = 1; i <= reps; i++) steps.push({ k: 'timed', phase: 'Main', go: 1, name: `Quicker minute, ${i} of ${reps}`, cue: 'Strong, not flat out.', sec: 60 }, { k: 'timed', phase: 'Main', go: 1, name: 'Ease off', cue: 'Jog or walk until it’s comfortable again.', sec: 60 });
        const left = planned - lead - reps * 2;
        if (left > 0) steps.push({ k: 'timed', phase: 'Main', go: 1, name: 'Easy run home', cue: 'Bring it down.', sec: left * 60 });
      } else steps.push({ k: 'timed', phase: 'Main', go: 1, name: 'Easy run', cue: runs < 3 ? 'Slower than feels right. Walk a minute whenever you need to.' : 'You should be able to talk in full sentences.', sec: planned * 60 });
      steps.push({ k: 'timed', phase: 'Main', go: 1, name: 'Walk it off', cue: 'Nearly home.', sec: 120 }, ...end);
    } else if (type === 'circuit') {
      const warm = fit(WARM.slice(0, 5), 'Warm-up', budget <= 15 ? 85 : 200), end = fit(STRETCH.cardio, 'Stretch', budget <= 15 ? 80 : 230);
      let rounds = Math.floor((budget * 60 - secs(warm) - secs(end)) / 300);
      rounds = clamp(rounds, 1, rough || easyWeek || past.length < 5 ? 3 : 5);
      const work = rough ? Math.max(25, R.cardio.work - 10) : R.cardio.work;
      planned = rounds * 5; steps.push(...warm);
      for (let r = 1; r <= rounds; r++) CIRCUIT.forEach(m => steps.push({ k: 'timed', phase: 'Main', name: m[0], side: `Round ${r} of ${rounds}`, cue: m[1], sec: work }, { k: 'rest', phase: 'Main', sec: 60 - work }));
      steps.push(...end);
    } else if (type === 'ride') {
      planned = rough || easyWeek ? Math.round(R.cardio.ride * 0.8 / 5) * 5 : R.cardio.ride;
      steps = [{ k: 'timed', phase: 'Main', go: 1, name: 'Ride', cue: 'Mostly easy, and enjoy the climbs. Tyres, brakes, helmet, tell someone your route.', sec: planned * 60 }, ...fit(STRETCH.cardio, 'Stretch', 230)];
    } else if (type === 'mobility') steps = fit(MOBILITY, 'Stretch', Math.min(budget, 20) * 60);

    // Which set is the last of its exercise? That's when the app asks how it felt.
    const seen = {}; steps.forEach((s, i) => { if (s.k === 'set') seen[s.slot] = i; });
    Object.values(seen).forEach(i => { steps[i].last = true; });
    // Anything that hurt last time comes with something to swap it for.
    const used = steps.map(s => s.id), hurt = Object.keys(seen).filter(k => (R.ex[R.cur[k]] || {}).hurt).map(slot => ({ slot, id: R.cur[slot], to: allowed(R, slot).find(id => !EX[id].bar && !used.includes(id) && !(R.ex[id] || {}).hurt) })).filter(h => h.to);
    return { type, steps, planned, notes, hurt, week, easyWeek, light: rough || easyWeek, mins: Math.round(secs(steps) / 60), last };
  }

  // Split a session into its phases, for the picture of the hour.
  function phases(steps) {
    const out = [];
    steps.forEach(s => { const l = out[out.length - 1]; if (l && l.name === s.phase) l.sec += secs([s]); else out.push({ name: s.phase, sec: secs([s]) }); });
    return out;
  }

  // Minutes you have before the kids are up, less the buffer. Null outside the early window.
  function timeLeft(now, S) {
    const n = now.getHours() * 60 + now.getMinutes(), k = mins(S.kids);
    return n >= k - 150 && n < k ? k - n - S.buffer : null;
  }
  const suggestBudget = left => left == null ? 35 : left >= 34 ? 35 : left >= 24 ? 25 : left >= 14 ? 15 : 10;

  // Plain-English feedback on the last seven days or so.
  function review(R, body, today) {
    const out = [], wk = monday(today), S = R.S;
    const inWeek = m => R.list.filter(s => monday(s.date) === m), now = inWeek(wk), before = inWeek(addDays(wk, -7));
    const sessions = n => n + (n === 1 ? ' session' : ' sessions');
    if (now.length || before.length) {
      const n = now.length;
      out.push(n >= 4 ? `${sessions(n)} this week. That’s a full week’s work.` : n === 3 ? 'Three sessions this week. That’s the number that changes things.' : dow(today) < 4 ? `${sessions(n)} so far this week, ${before.length} last week.` : `${sessions(n)} this week. Even a 15-minute one counts.`);
    }
    const month = R.list.filter(s => dayDiff(s.date, today) <= 28);
    const rough = month.filter(s => s.energy === 'rough').length;
    if (month.length >= 6 && rough / month.length > 0.4) out.push('A lot of rough mornings lately. Going to bed half an hour earlier will do more than another session.');
    const hurt = Object.keys(R.ex).filter(id => R.ex[id].hurt);
    if (hurt.length) out.push(`${EX[hurt[0]].name} hurt last time. You’ll be offered a swap next time it comes up.`);
    const ws = body.filter(b => b.kg).sort((a, b) => a.date < b.date ? -1 : 1);
    if (ws.length >= 3) {
      const a = ws.filter(b => dayDiff(b.date, today) <= 35), f = a[0], l = a[a.length - 1];
      if (f && l && dayDiff(f.date, l.date) >= 14) {
        const rate = (l.kg - f.kg) / dayDiff(f.date, l.date) * 7;
        if (rate < -1) out.push(`You’re losing about ${(-rate).toFixed(1)} kg a week, which is fast. Eat a bit more, protein especially, so you keep the muscle.`);
        else if (rate < -0.1) out.push(`You’re losing about ${(-rate).toFixed(1)} kg a week. That’s a steady pace you can keep up.`);
        else out.push('Your weight is steady. If you want it to drop, food is the lever: smaller portions and fewer snacks do more than extra training.');
      }
    }
    return out;
  }

  // Your normal week, unless that date has been changed.
  const typeOn = (S, date) => ((S.over || {})[date] || {}).type || S.week[dow(date)];
  function weekView(R, today) {
    const m = monday(today), done = R.list.filter(s => monday(s.date) === m);
    return R.S.week.map((_, i) => { const date = addDays(m, i), type = typeOn(R.S, date); return { date, type, today: date === today, done: done.filter(s => s.date === date) }; });
  }
  // A strength day missed earlier this week, if today has room for it.
  function catchUp(R, today) {
    const d = weekView(R, today), t = d.find(x => x.today);
    if (TYPES[t.type].strength || TYPES[t.type].cardio || t.done.length) return null;
    const doneTypes = d.flatMap(x => x.done.map(s => s.type));
    const y = d.find(x => x.date < today && x.date >= R.S.start && TYPES[x.type].strength && !doneTypes.includes(x.type));
    return y ? y.type : null;
  }

  // ---- when life changes the plan ----
  // Every change, from a button or from Claude, is the same small object:
  // { reply, today: {type, minutes, energy, time}, days: [{date, type}], swaps: [{slot, id}] }
  // Fit missed strength and cardio into what's left of the week. Stretching gives way first.
  function reflow(R, today) {
    const d = weekView(R, today), did = d.flatMap(x => x.done.map(s => s.type)), left = d.filter(x => x.date >= today && !x.done.length).map(x => ({ date: x.date, type: x.type, was: x.type }));
    const coming = left.map(x => x.type), hard = t => TYPES[t].strength;
    const missed = d.filter(x => x.date < today && x.date >= R.S.start && !x.done.length && (hard(x.type) || TYPES[x.type].cardio)).map(x => x.type).filter(t => !did.includes(t) && !coming.includes(t)).sort((a, b) => (hard(b) || 0) - (hard(a) || 0));
    const lost = [];
    // How many neighbouring days have weights. Two means three days running, which is never offered.
    const beside = date => [-1, 1].filter(n => { const y = addDays(date, n), l = left.find(x => x.date === y), w = d.find(x => x.date === y); return l ? hard(l.type) : w ? w.done.some(s => hard(s.type)) : y > today && hard(typeOn(R.S, y)); }).length;
    const spare = () => left.filter(x => x.type === 'mobility');
    missed.forEach(t => {
      if (!hard(t)) { const x = spare()[0]; if (x) x.type = t; else lost.push(t); return; }
      // A run can give up its day if there's a stretching day for it to move to. Rest days are left alone.
      const spots = left.filter(x => x.type === 'mobility' || ((x.type === 'run' || x.type === 'circuit') && spare().length)).filter(x => beside(x.date) < 2)
        .sort((p, q) => beside(p.date) - beside(q.date) || (q.type === 'mobility') - (p.type === 'mobility') || (p.date < q.date ? -1 : 1));
      const x = spots[0]; if (!x) return lost.push(t);
      const was = x.type; x.type = t; if (was !== 'mobility') spare()[0].type = was;
    });
    return { days: left.filter(x => x.type !== x.was).map(({ date, type }) => ({ date, type })), missed, lost };
  }
  function quick(kind, R, today, time) {
    const type = typeOn(R.S, today), T = TYPES[type], tomorrow = addDays(today, 1);
    if (kind === 'weather') {
      if (type !== 'run' && type !== 'ride') return { reply: `${T.name} is indoors anyway, so nothing needs to change today.` };
      if (type === 'ride' && typeOn(R.S, tomorrow) === 'rest') return { reply: 'Swap the days: rest now and ride tomorrow. If tomorrow is no better, use the indoor circuit.', today: { type: 'rest' }, days: [{ date: tomorrow, type: 'ride' }] };
      return { reply: 'The indoor circuit does the same job for your fitness, and it’s quiet.', today: { type: 'circuit' } };
    }
    if (kind === 'sleep') return { reply: 'Fewer sets, longer rests, and it won’t count against you. If you feel ill, go back to bed.', today: { energy: 'rough', minutes: 25 } };
    if (kind === 'ten') return { reply: 'Ten minutes still counts. It keeps the main exercises and drops the rest.', today: { minutes: 10 } };
    if (kind === 'later') return { reply: 'Same session, later. Try to finish two hours before bed so it doesn’t cost you sleep.', today: { time: time || '19:45' } };
    const f = reflow(R, today), n = t => TYPES[t].name;
    if (!f.missed.length) return { reply: 'You haven’t missed any strength or cardio this week.' };
    if (!f.days.length) return { reply: `There’s no sensible gap left this week for ${f.missed.map(n).join(' or ')}. Let it go and carry on as planned. Cramming it in would make the next one worse.` };
    return { reply: `${f.missed.filter(t => !f.lost.includes(t)).map(n).join(' and ')} still fits this week.${f.lost.length ? ` Let ${f.lost.map(n).join(' and ')} go.` : ''}`, days: f.days };
  }
  // Claude's answer is only a suggestion: keep the parts that are real sessions, dates and exercises.
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  function clean(raw, R, today) {
    const o = raw && typeof raw === 'object' ? raw : {}, out = { reply: String(o.reply || '').slice(0, 700), days: [], swaps: [], week: [] }, t = o.today;
    if (t && typeof t === 'object') {
      const x = {};
      if (has(TYPES, t.type) && t.type !== typeOn(R.S, today)) x.type = t.type;
      if ([10, 15, 25, 35].includes(Number(t.minutes))) x.minutes = Number(t.minutes);
      if (['rough', 'ok', 'good'].includes(t.energy)) x.energy = t.energy;
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)) x.time = t.time;
      if (Object.keys(x).length) out.today = x;
    }
    (Array.isArray(o.days) ? o.days : []).forEach(d => { if (d && /^\d{4}-\d\d-\d\d$/.test(d.date) && has(TYPES, d.type) && d.date > today && dayDiff(today, d.date) <= 14 && typeOn(R.S, d.date) !== d.type && !out.days.some(y => y.date === d.date)) out.days.push({ date: d.date, type: d.type }); });
    (Array.isArray(o.swaps) ? o.swaps : []).forEach(w => { if (w && has(SLOT, w.slot) && has(EX, w.id) && R.cur[w.slot] !== w.id && allowed(R, w.slot).includes(w.id)) out.swaps.push({ slot: w.slot, id: w.id }); });
    (Array.isArray(o.week) ? o.week : []).forEach(d => { const i = d ? BY.indexOf(d.day) : -1; if (i >= 0 && has(TYPES, d.type) && R.S.week[i] !== d.type && !out.week.some(y => y.i === i)) out.week.push({ i, type: d.type }); });
    return out;
  }
  const allowed = (R, slot) => { const id = R.cur[slot], base = SLOT[slot][1]; return [...new Set([id, base, ...EX[base].alts, ...EX[id].alts])]; };
  const changes = c => !!(c.today || (c.days || []).length || (c.swaps || []).length || (c.week || []).length);
  // The settings that result from accepting a change.
  function apply(c, S, today, at) {
    const over = {}; Object.entries(S.over || {}).forEach(([d, v]) => { if (dayDiff(d, today) <= 7) over[d] = v; });
    if (c.today) { const { minutes, ...x } = c.today; over[today] = { ...over[today], ...x, ...(minutes ? { budget: minutes } : {}) }; }
    (c.days || []).forEach(d => { over[d.date] = d.date === today ? { ...over[d.date], type: d.type } : { type: d.type }; });
    const swaps = { ...S.swaps }; (c.swaps || []).forEach(w => { swaps[w.slot] = { id: w.id, at }; });
    const week = S.week.slice(); (c.week || []).forEach(d => { week[d.i] = d.type; });
    return { over, swaps, week };
  }
  // What Claude is told: the plan, the rules and recent training. Weight and waist stay out of it.
  function brief(R, today, now, said) {
    const S = R.S, days = Array.from({ length: 10 }, (_, i) => { const d = addDays(today, i); return `${d} ${BY[dow(d)]}: ${d < S.start && !(S.over || {})[d] ? 'not started yet' : typeOn(S, d)}`; });
    const lifts = Object.keys(R.ex).map(id => `${EX[id].name} ${R.ex[id].w ? R.ex[id].w + ' kg × ' : ''}${amount(EX[id], R.ex[id].r)}${R.ex[id].hurt ? ' (hurt last time)' : ''}`);
    const recent = R.list.slice(-10).map(s => ({ date: s.date, type: s.type, minutes: s.mins, sleep: s.energy, after: s.feel, cutShort: !!s.cut, hurt: (s.items || []).filter(i => i.feel === 'hurt').map(i => i.id), note: s.note || undefined }));
    return `You are the coach inside someone's personal workout app. Goals: more flexible, fitter, lose weight, tone up. Kit: dumbbells, bench, pull-up bar, running shoes, mountain bike. They train before work at ${S.wake}; their two kids are up at ${S.kids}. Programme starts ${S.start}.
Now: ${today} ${pad(now.getHours())}:${pad(now.getMinutes())}. Usual bedtime reminder ${S.evening}.
Session types: ${Object.entries(TYPES).map(([k, t]) => `${k} = ${t.name} (${t.sub})`).join('; ')}.
Usual week: ${S.week.map((t, i) => BY[i] + ' ' + t).join(', ')}.
Next days: ${days.join(', ')}.${today < S.start ? ' The programme has not started, so today is optional practice.' : ''}
Next targets: ${lifts.join('; ') || 'no weights logged yet'}.
Recent sessions: ${JSON.stringify(recent)}
Current exercise per slot, with allowed swaps: ${JSON.stringify(Object.fromEntries(Object.keys(SLOT).map(k => [k, allowed(R, k)])))} (first is current).

They say: ${JSON.stringify(said)}

Change as little as possible. Guidelines: keep strength A, B, C to about three a week, not on back-to-back days if you can avoid it; keep at least one rest day; bad weather means circuit instead of run or ride, or move it; poor sleep means energy "rough" and fewer minutes; a missed session is moved if there is a sensible gap, otherwise let go without guilt; for a daytime or evening slot set today.time, and avoid hard sessions within two hours of bed; running needs another adult home if the kids are asleep. The app picks the weights and reps itself, so don't prescribe them. For chest pain, fainting, a serious injury or illness: change today to rest and tell them to get medical help. If they only ask a question, answer it and change nothing.
Reply with only JSON: {"reply": "one to three short, plain, friendly sentences in British English, no pep talk", "today": {"type": "...", "minutes": 10|15|25|35, "energy": "rough|ok|good", "time": "HH:MM"} or null, "days": [{"date": "YYYY-MM-DD", "type": "..."}], "swaps": [{"slot": "...", "id": "..."}], "week": [{"day": "MO|TU|WE|TH|FR|SA|SU", "type": "..."}]}
Leave out any field in "today" that isn't changing. "days" is for one-off changes after today. "week" changes the usual week for good: use it only when they say something is permanent.`;
  }

  // ---- calendar reminders ----
  const BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const stamp = (date, t, add) => { const d = parse(date), m = mins(t) + (add || 0); d.setHours(0, m, 0, 0); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`; };
  function events(S, today) {
    const from = S.start > today ? S.start : addDays(today, 1), out = [];
    // One repeating event for work days and one for weekends: fewer to add, and still right when a day's session changes.
    [[0, 1, 2, 3, 4], [5, 6]].forEach((days, wkend) => {
      const on = days.filter(i => S.week[i] !== 'rest'); if (!on.length) return;
      let d = from; while (!on.includes(dow(d))) d = addDays(d, 1);
      out.push({ uid: wkend ? 'weekend' : 'weekday', title: wkend && on.every(i => S.week[i] === 'ride') ? 'Mountain bike' : 'Workout before the kids', date: d, time: wkend ? S.weekend : S.wake, len: wkend ? 90 : 45, by: on.map(i => BY[i]) });
    });
    const eves = S.week.map((t, i) => t !== 'rest' ? (i + 6) % 7 : null).filter(x => x !== null).sort();
    if (eves.length) {
      const d0 = addDays(from, -1) >= today ? addDays(from, -1) : from; let d = d0; while (!eves.includes(dow(d))) d = addDays(d, 1);
      out.push({ uid: 'eve', eve: 1, title: 'Kit out, then bed', date: d, time: S.evening, len: 15, by: eves.map(i => BY[i]) });
    }
    return out;
  }
  function ics(S, today, now, only) {
    const z = now.toISOString().replace(/[-:]|\.\d+/g, ''), esc = s => s.replace(/([,;\\])/g, '\\$1');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Before the kids//EN', 'CALSCALE:GREGORIAN'];
    (only || events(S, today)).forEach(e => L.push('BEGIN:VEVENT', `UID:${e.uid}@before-the-kids`, `DTSTAMP:${z}`, `DTSTART:${stamp(e.date, e.time)}`, `DTEND:${stamp(e.date, e.time, e.len)}`,
      ...(e.by ? [`RRULE:FREQ=WEEKLY;BYDAY=${e.by.join(',')}`] : []), `SUMMARY:${esc(e.title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'));
    return L.concat('END:VCALENDAR', '').join('\r\n');
  }
  const googleLink = e => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + stamp(e.date, e.time) + '/' + stamp(e.date, e.time, e.len) + (e.by ? '&recur=' + encodeURIComponent('RRULE:FREQ=WEEKLY;BYDAY=' + e.by.join(',')) : '');
  const oneOff = (S, date, time) => ({ uid: 'once' + date, title: TYPES[typeOn(S, date)].name, date, time, len: 40 });

  const api = { EX, TYPES, SLOT, DEFAULTS, ymd, parse, addDays, dayDiff, dow, monday, mins, stampLess, weekNo, isEasyWeek, isEasy, clamp, stepFor, rack, heavier, lighter, aim, setTime, amount, advance, replay, plan, phases, secs, timeLeft, suggestBudget, review, weekView, catchUp, typeOn, reflow, quick, clean, allowed, changes, apply, brief, oneOff, events, ics, googleLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
