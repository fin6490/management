// Pure scheduling rules. No DOM, no storage, so they can be tested with node.
// Dates are 'YYYY-MM-DD', times are minutes after local midnight.

export const TYPES = {
  exercise: { label: 'Exercise', icon: '🏃', prefer: [[420, 600], [720, 840], [1020, 1200]] },
  me:       { label: 'Me time', icon: '🌿', prefer: [[1140, 1320], [720, 1020]] },
  family:   { label: 'Family',  icon: '👨‍👩‍👧', prefer: [[600, 1020], [1020, 1140]] },
  couple:   { label: 'Us two',  icon: '❤️', prefer: [[1170, 1320], [600, 900]] },
  other:    { label: 'Other',   icon: '📌', prefer: [[540, 1200]] },
};

export const pad = n => String(n).padStart(2, '0');
export const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parseDate(k); d.setDate(d.getDate() + n); return dateKey(d); };
export const weekStart = k => addDays(k, -((parseDate(k).getDay() + 6) % 7));
export const toMin = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
export const toHM = min => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

export const involves = (who, person) => who === 'both' || who === person;

export function occursOn(ev, day) {
  if (day < ev.date || (ev.until && day > ev.until) || ev.skip?.[day]) return false;
  if (ev.repeat === 'daily') return true;
  if (ev.repeat === 'weekly') return parseDate(day).getDay() === parseDate(ev.date).getDay();
  return day === ev.date;
}

// Everything happening on a day: the app's own events plus blocks from linked calendars.
export function dayItems(day, events, feeds) {
  const out = [];
  for (const ev of events) {
    if (!occursOn(ev, day)) continue;
    out.push({
      source: ev.source || 'app', id: ev.id, title: ev.title, type: ev.type, who: ev.who,
      start: toMin(ev.start), end: toMin(ev.end), done: !!ev.done?.[day], allDay: false,
    });
  }
  const from = parseDate(day), to = parseDate(addDays(day, 1));
  for (const feed of feeds) {
    for (const b of feed.blocks || []) {
      if (b.allDay) {
        if (day >= b.start && day < b.end) out.push({ source: 'calendar', title: b.title, who: feed.who, allDay: true, start: 0, end: 0 });
        continue;
      }
      const s = new Date(b.start), e = new Date(b.end);
      if (e <= from || s >= to) continue;
      out.push({
        source: 'calendar', title: b.title, who: feed.who, allDay: false,
        start: s <= from ? 0 : s.getHours() * 60 + s.getMinutes(),
        end: e >= to ? 1440 : e.getHours() * 60 + e.getMinutes(),
      });
    }
  }
  return out.sort((a, b) => b.allDay - a.allDay || a.start - b.start || a.end - b.end);
}

// Workout sessions, shared as nothing but a name, a time and whether they are done, turned into bookings.
export const workoutEvents = plans => plans.flatMap(p => Object.entries(p.days || {}).map(([date, d]) => ({
  id: p.id, source: 'workout', type: 'exercise', who: p.who, date, title: d.title, start: d.start, end: d.end, repeat: 'none', done: { [date]: !!d.done },
})));

// Gaps in [from, to] when everyone in `people` is free, keeping `buffer` minutes clear around bookings.
export function freeSlots(items, people, from, to, minLength = 30, buffer = 0) {
  const busy = items
    .filter(i => !i.allDay && people.some(p => involves(i.who, p)))
    .map(i => [i.start - buffer, i.end + buffer])
    .sort((a, b) => a[0] - b[0]);
  const gaps = [];
  let at = from;
  for (const [s, e] of busy) {
    if (s - at >= minLength && at < to) gaps.push([at, Math.min(s, to)]);
    at = Math.max(at, e);
  }
  if (to - at >= minLength) gaps.push([at, to]);
  return gaps.filter(([s, e]) => e - s >= minLength);
}

const roundUp = m => Math.ceil(m / 15) * 15;

// Best start time for a `mins` long activity of this type, or null. Lower rank = better time of day.
export function bestStart(gaps, type, mins) {
  const windows = TYPES[type].prefer;
  for (let rank = 0; rank < windows.length; rank++) {
    const [ws, we] = windows[rank];
    for (const [s, e] of gaps) {
      const start = roundUp(Math.max(s, ws));
      if (start < we && start + mins <= e) return { start, rank };
    }
  }
  for (const [s, e] of gaps) if (roundUp(s) + mins <= e) return { start: roundUp(s), rank: windows.length };
  return null;
}

export const peopleFor = (type, person) => (type === 'family' || type === 'couple') ? ['a', 'b'] : [person];

// How many sessions of each goal are booked (and ticked off) in the week containing `day`.
export function progress(day, person, goals, events) {
  const start = weekStart(day);
  const out = {};
  for (const type of Object.keys(goals)) out[type] = { target: goals[type].times, booked: 0, done: 0 };
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    for (const it of dayItems(d, events, [])) {
      if (!out[it.type] || !involves(it.who, person)) continue;
      out[it.type].booked++;
      if (it.done) out[it.type].done++;
    }
  }
  return out;
}

// Suggest slots for whatever is still missing from this person's goals between `today` and Sunday.
export function planWeek({ today, now = 0, person, goals, events, feeds, dayStart, dayEnd, buffer = 15 }) {
  const days = [];
  for (let d = today; d <= addDays(weekStart(today), 6); d = addDays(d, 1)) days.push(d);
  const have = progress(today, person, goals, events);
  const planned = [];
  const items = new Map(days.map(d => [d, dayItems(d, events, feeds)]));
  const need = Object.keys(goals).map(type => ({ type, left: Math.max(0, goals[type].times - have[type].booked), mins: goals[type].mins }));

  // Take turns between goals so one can't swallow all the good slots.
  while (need.some(n => n.left > 0)) {
    for (const n of need.filter(n => n.left > 0)) {
      const people = peopleFor(n.type, person);
      let best = null;
      for (const d of days) {
        const list = items.get(d);
        if (list.some(i => i.type === n.type && involves(i.who, person))) continue; // one of each per day
        const from = d === today ? Math.max(dayStart, now + 15) : dayStart;
        const found = bestStart(freeSlots(list, people, from, dayEnd, n.mins, buffer), n.type, n.mins);
        if (!found) continue;
        const load = planned.filter(p => p.date === d).length;
        const score = found.rank * 10 + load * 4;
        if (!best || score < best.score) best = { score, date: d, start: found.start };
      }
      if (!best) { n.left = 0; continue; }
      const plan = {
        type: n.type, who: people.length > 1 ? 'both' : person, date: best.date,
        start: toHM(best.start), end: toHM(best.start + n.mins),
      };
      planned.push(plan);
      items.get(best.date).push({ ...plan, start: best.start, end: best.start + n.mins, allDay: false, source: 'app' });
      n.left--;
    }
  }
  return planned.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export function nextDue(due, repeat, today) {
  const step = k => {
    if (repeat === 'daily') return addDays(k, 1);
    if (repeat === 'weekly') return addDays(k, 7);
    if (repeat === 'fortnightly') return addDays(k, 14);
    const d = parseDate(k);
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(d.getDate(), last));
    return dateKey(next);
  };
  let k = step(due || today);
  while (k <= today) k = step(k);
  return k;
}

export function completeJob(job, by, today) {
  if (job.repeat && job.repeat !== 'none') {
    return { ...job, due: nextDue(job.due, job.repeat, today), lastDone: today, lastDoneBy: by };
  }
  return { ...job, done: true, lastDone: today, lastDoneBy: by };
}

// Who is carrying what: open jobs owned, and how long they take, per person.
export function loadSplit(jobs) {
  const out = { a: { jobs: 0, mins: 0 }, b: { jobs: 0, mins: 0 }, unclaimed: 0 };
  for (const j of jobs.filter(j => !j.done)) {
    if (!j.owner) { out.unclaimed++; continue; }
    const owners = j.owner === 'both' ? ['a', 'b'] : [j.owner];
    for (const p of owners) { out[p].jobs += 1; out[p].mins += (Number(j.mins) || 0) / owners.length; }
  }
  return out;
}

// ---------- food ----------
export const AISLES = [
  ['veg', 'Fruit and veg', /\b(apple|banana|grape|berr|orange|lemon|lime|pear|plum|melon|mango|satsuma|avocado|potato|onion|garlic|ginger|carrot|pepper|tomato|cucumber|lettuce|salad|spinach|broccoli|cauliflower|courgette|mushroom|celery|leek|cabbage|kale|sweetcorn|bean sprout|green bean|parsnip|squash|aubergine|herb|coriander|basil|parsley|veg|fruit)/],
  ['frozen', 'Frozen', /\b(frozen|ice cream|ice lol|fish finger|oven chip|pizza|waffle)/],
  ['cupboard', 'Cupboard', /\b(tinned|tin of|chopped tomato|passata|pasta|spaghetti|noodle|rice|flour|sugar|cereal|oat|porridge|weetabix|baked bean|kidney bean|chickpea|lentil|soup|stock|sauce|ketchup|mayo|oil|vinegar|spice|curry|paste|gravy|honey|jam|peanut|nutella|marmite|biscuit|crisp|chocolate|sweets|tea|coffee|cous|taco|fajita kit|coconut milk|tuna|nuts|raisin|snack)|\b(orange|lemon|blackcurrant) squash/],
  ['meat', 'Meat and fish', /\b(chicken|beef|mince|pork|lamb|turkey|bacon|sausage|ham|salami|steak|fish|salmon|cod|haddock|prawn|burger|gammon)/],
  ['chilled', 'Dairy and chilled', /\b(milk|cheese|cheddar|mozzarella|parmesan|butter\b|spread|yog|cream|egg|hummus|juice|tofu|quorn)/],
  ['bakery', 'Bread and bakery', /\b(bread|loaf|roll|bun|wrap|pitta|bagel|crumpet|croissant|tortilla|naan|cake|muffin)/],
  ['home', 'Household', /\b(loo roll|toilet|kitchen roll|bin bag|washing|dishwasher|bleach|cleaner|spray|sponge|foil|cling|nappies|nappy|wipes|shampoo|conditioner|soap|shower|toothpaste|toothbrush|deodorant|plaster|calpol|batter(y|ies)|cat food|dog food)/],
  ['other', 'Everything else', /$^/],
];
// The most particular word wins: "tinned tomatoes" is a tin, "tomatoes" is veg, "tomato ketchup" is a sauce.
const ORDER = ['home', 'frozen', 'cupboard', 'bakery', 'meat', 'chilled', 'veg'];
export const guessAisle = title => ORDER.find(k => AISLES.find(a => a[0] === k)[2].test(title.toLowerCase())) || 'other';

export const splitItems = text => text.split(/[\n,;]+/).map(t => t.trim().replace(/\s+/g, ' ')).filter(Boolean)
  .map(t => t.slice(0, 80)).map(t => t[0].toUpperCase() + t.slice(1));
const plain = t => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/oes$/, 'o').replace(/s$/, '');
export const sameItem = (a, b) => plain(a) === plain(b);
export const wanted = items => items.filter(i => i.on !== false);

// What has to change on the list to add these. Something already on it isn't added twice, and a usual that is off comes
// back. When a second dinner needs the same thing, the list says so: "1 onion, x2, for Chilli, Fajitas".
export function addToList(items, titles, { from = '', ...extra } = {}) {
  const out = [];
  for (const title of titles) {
    const i = out.findIndex(o => sameItem(o.title, title));
    const old = i >= 0 ? out[i] : items.find(o => sameItem(o.title, title));
    if (old && old.on !== false && !old.got) {
      const dinners = (old.from || '').split(', ').filter(Boolean);
      if (!from || dinners.includes(from)) continue;
      const times = !dinners.length ? old.qty : !old.qty ? 'x2' : old.qty.replace(/^x(\d+)$/, (_, n) => `x${Number(n) + 1}`);
      const next = { ...old, from: [...dinners, from].join(', '), qty: times || '' };
      if (i >= 0) out[i] = next; else out.push(next);
    } else out.push(old ? { ...old, ...extra, from, qty: old.staple ? old.qty : '', on: true, got: false }
      : { title, aisle: guessAisle(title), on: true, got: false, staple: false, from, ...extra });
  }
  return out;
}
export const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'dish';

// The next date that falls on this weekday (0 = Sunday), today included.
export const nextWeekday = (day, today) => addDays(today, (day - parseDate(today).getDay() + 7) % 7);

// Is anyone out over dinner? Used to suggest something quick.
export const busyDinner = items => items.some(i => !i.allDay && i.start < 1140 && i.end > 1020);

export function mealBrief({ days, dishes, planned, notes, extra }) {
  return `Suggest dinners for a family with children in the UK.
Allergies, dislikes and anything else to know (follow it strictly): ${JSON.stringify(notes || 'nothing noted')}
Dinners they already make: ${JSON.stringify(dishes.slice(0, 60))}
Already planned: ${JSON.stringify(planned)}
Suggest one dinner for each of these dates: ${JSON.stringify(days)}. "busy" means someone is out or working around dinner time, so make it quick or something that can be made ahead.
What they asked for this time: ${JSON.stringify(extra || 'nothing in particular')}

About half should be things they already make, if they have listed enough. Keep it cheap, ordinary and child friendly, use ingredients across more than one dinner to avoid waste, and don't repeat a main ingredient two nights running.
Reply with only JSON: {"note": "one short sentence, only if something matters, such as an allergy you worked around", "meals": [{"date": "YYYY-MM-DD", "title": "two to five words", "why": "a few words, such as quick or uses up the chicken", "ingredients": ["what to buy, short, with an amount, no salt, pepper or water"]}]}`;
}
export function cleanMeals(raw, dates) {
  const text = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const seen = new Set();
  return {
    note: text(raw?.note, 240),
    meals: (Array.isArray(raw?.meals) ? raw.meals : []).filter(m => m && dates.includes(m.date) && text(m.title, 60) && !seen.has(m.date) && seen.add(m.date))
      .map(m => ({ date: m.date, title: text(m.title, 60), why: text(m.why, 80), ingredients: (Array.isArray(m.ingredients) ? m.ingredients : []).map(i => text(i, 60)).filter(Boolean).slice(0, 20) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}
