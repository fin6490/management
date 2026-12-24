// Before the kids: this week's seven sessions as seven keys. Same start, week and times as the workout app.
const WAKE = [5, 30], WEEKEND = [8, 0];
const TYPES = {
  A: { name: "Strength A", key: "Str A", about: "Squat, press and row" },
  B: { name: "Strength B", key: "Str B", about: "Lunge, pull-ups and hips" },
  C: { name: "Strength C", key: "Str C", about: "Single-leg, arms and core" },
  run: { name: "Run", key: "Run", about: "Easy enough to talk" },
  mob: { name: "Mobility", key: "Flex", about: "Stretch, top to toe" },
  ride: { name: "Mountain bike", key: "Bike", about: "The long one" },
  rest: { name: "Rest day", key: "Rest", about: "Nothing planned" },
};
const WEEK = ["A", "run", "B", "mob", "C", "ride", "rest"]; // Monday first

const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight;
const K = { ground: P("#930660", "#61073F"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#E7C8DC", "#D3BACA"), box: P("#79014E", "#49022E"), line: P("#BC659C", "#9D6588"), accent: P("#FED2A0", "#FED2A0"), onAccent: P("#61073F", "#61073F"), track: P("#A5307B", "#87436D") };

// DATES, from start.js
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// THE PLAN
const START = dayAt(2027, 1, 4);
const place = day => (partsOf(day).weekday + 6) % 7, monday = day => day - place(day);   // 0 is Monday
const weekFrom = (s, mon) => s.weeks[mon] ?? WEEK, typeOn = (s, day) => weekFrom(s, monday(day))[place(day)];
const heavy = t => t === "A" || t === "B" || t === "C";
// Today's session goes to tomorrow, and weights that would then stand two days running move on a day too.
// The bike ride stays at the weekend: it goes to Sunday, and the day the weights left becomes the rest day.
// A run that can't (it would put weights back to back) trades places with the week's mobility day. null: no room this week.
const shifted = (week, i) => {
  if (i > 5 || week[i] === "rest") return null;
  const w = [...week], swap = (a, b) => { [w[a], w[b]] = [w[b], w[a]]; }, fine = v => !heavy(v[6]) && v.indexOf("ride") > 4 && !v.some((t, j) => heavy(t) && heavy(v[j + 1]));
  const on = j => { if (w[j + 1] === "ride" && w[j + 2] === "rest") w.splice(j, 3, "rest", w[j], "ride"); else swap(j, j + 1); };
  on(i);
  for (let j = i + 1; j < 5; j++) if (heavy(w[j]) && heavy(w[j + 1])) on(j + 1);
  if (fine(w)) return { week: w, to: i + 1 };
  const k = week[i] === "run" ? week.indexOf("mob", i + 1) : -1, v = [...week];
  if (k < 0) return null;
  [v[i], v[k]] = [v[k], v[i]];
  return fine(v) ? { week: v, to: k } : null;
};
const today = ctx => dayOf(ctx.now, ctx.timeZone);
const nextFrom = (s, day) => { let d = Math.max(day, START); while (typeOn(s, d) === "rest") d++; return d; };
const clock = (ctx, day) => { const [h, m] = place(day) > 4 ? WEEKEND : WAKE, mm = String(m).padStart(2, "0"); return ctx.units.hours === 12 ? (h % 12 || 12) + ":" + mm + (h < 12 ? " AM" : " PM") : h + ":" + mm; };
const keep = (map, from) => Object.fromEntries(Object.entries(map).filter(([d]) => +d >= from));
// What today is: "before" the start, a "rest" day, "done" or "open".
const phase = ctx => { const d = today(ctx); return d < START ? "before" : ctx.state.log[d] ? "done" : typeOn(ctx.state, d) === "rest" ? "rest" : "open"; };

// SYSTEM
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28, 20].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : 0.6), 0) * s <= room * 0.92) ?? 17;
const pill = (text, onClick, m, high, icon, side = 12) => Button(m.height(high), { onClick, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: K.accent, contentColor: K.onAccent }), contentPadding: PaddingValues({ start: icon ? 10 : side, end: icon ? 14 : side }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, SemiBold));
const quiet = (text, onClick, m, high) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, 15, SemiBold));
const round = (icon, says, onClick, size) => FilledIconButton(M.size(size), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: K.box, contentColor: K.ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

widget = {
  initialState: { log: {}, weeks: {}, moved: null },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    log(ctx) { const d = today(ctx), s = ctx.state; if (!s.log[d]) s.log = { ...keep(s.log, d - 60), [d]: phase(ctx) === "open" ? typeOn(s, d) : "extra" }; },
    undo(ctx) { const d = today(ctx), { [d]: _, ...rest } = ctx.state.log; ctx.state.log = rest; },
    move(ctx) {
      const d = today(ctx), mon = monday(d), s = ctx.state, was = weekFrom(s, mon), next = phase(ctx) === "open" ? shifted(was, d - mon) : null;
      if (next) { s.moved = { day: d, was }; s.weeks = { ...keep(s.weeks, mon - 28), [mon]: next.week }; }
    },
    unmove(ctx) { const d = today(ctx), s = ctx.state; if (s.moved?.day === d && !s.log[d]) { s.weeks = { ...s.weeks, [monday(d)]: s.moved.was }; s.moved = null; } },
  },
  control: ctx => {
    const p = phase(ctx), d = today(ctx), t = TYPES[typeOn(ctx.state, d)], did = ctx.state.log[d];
    if (did) return { title: "Done", value: did === "extra" ? "Extra session" : t.name, icon: "check", action: "log" };
    return p === "open" ? { title: "Log workout", value: t.name, icon: "add", action: "log" } : { title: p === "rest" ? "Log extra" : "Log a practice", value: p === "rest" ? "Rest day" : "Starts Mon 4 Jan", icon: "add", action: "log" };
  },
  lockScreen: {
    circular: ctx => {
      const d = today(ctx), p = phase(ctx), k = TYPES[typeOn(ctx.state, d)].key;
      return Box(M.fillMaxSize().padding(10).semantics({ contentDescription: p === "before" ? count(START - d, "day") + " to the first workout" : "Workout: " + k + (p === "done" ? ", done" : "") }), { contentAlignment: Alignment.Center },
        Column({ horizontalAlignment: Alignment.CenterHorizontally }, p === "before" ? null : Icon(p === "done" ? "checkCircleFilled" : p === "rest" ? "moon" : "activity", M.size(16)),
          say(p === "before" ? START - d : k, p === "before" ? 18 : 13, Bold), p === "before" ? say(START - d === 1 ? "day" : "days", 11, Normal) : null));
    },
    rectangular: ctx => {
      const s = ctx.state, d = today(ctx), p = phase(ctx), n = nextFrom(s, p === "open" ? d : d + 1);
      return Row(M.fillMaxSize().padding({ start: 22, end: 18 }), { verticalAlignment: Alignment.CenterVertically }, Column(M.weight(1),
        say(p === "open" ? (ctx.width < 150 ? "At " : "Workout ") + clock(ctx, d) : p === "before" ? "First workout" : p === "done" ? "Done. Next" : "Rest. Next", 12, Normal), say(p === "before" ? count(START - d, "day") : TYPES[typeOn(s, n)].key + (p === "open" ? "" : ", " + sayDay(n, ctx.locale, { weekday: "short" })), ctx.width < 150 ? 14 : 17, Bold)));
    },
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, d = today(ctx), p = phase(ctx), E = W < 150 || H < 130 ? 16 : 20, room = W - 2 * E;
    const flat = f === "wide" && H < 160, high = H >= 280, big = f === "large", first = nextFrom(s, p === "open" ? d : d + 1), week = monday(Math.max(d, START));
    const day3 = day => (day === d + 1 ? "Tomorrow" : sayDay(day, ctx.locale, { weekday: "short" })), type = typeOn(s, d);
    // HEAD
    const narrow = room < 130, did = s.log[d], title = p === "before" ? count(START - d, "day") : did === "extra" ? (narrow ? "Extra" : "Extra session") : narrow && type === "ride" ? "Bike ride" : TYPES[type].name;
    const lead = p === "before" ? (narrow ? "First workout" : "To the first workout") : p === "done" ? "Done today" : p === "rest" ? "Today" : narrow ? "At " + clock(ctx, d) : "Today, " + clock(ctx, d);
    const meta = p === "open" ? TYPES[type].about : p === "before" ? (room < 170 ? "" : TYPES[typeOn(s, START)].name + ", ") + sayDay(START, ctx.locale) : (narrow ? "" : "Next: ") + (narrow && typeOn(s, first) === "ride" ? "Bike ride" : TYPES[typeOn(s, first)].name) + ", " + day3(first).toLowerCase().replace(/^./, c => (day3(first) === "Tomorrow" ? c : c.toUpperCase()));
    const head = (w, most, withMeta) => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, say(p === "before" && w < 170 ? "First workout" : lead, w < 130 ? 13 : 15, Normal, K.soft), say(title, heroSize(title, w, most), Bold, K.ink), withMeta ? say(meta, 15, Normal, K.soft, M, { maxLines: 2, lineHeight: 19 }) : null);
    // CONTROLS. The main one stands in the same place in each state.
    const tall = big ? 44 : 40, canMove = p === "open" && s.moved?.day !== d && shifted(weekFrom(s, monday(d)), place(d)), later = canMove ? "Do it " + (canMove.to === place(d) + 1 ? "tomorrow" : sayDay(monday(d) + canMove.to, ctx.locale, { weekday: "short" })) : "", back = s.moved?.day === d && p !== "done";
    const main = m => (did ? quiet(p === "before" && !narrow ? "Undo practice" : "Undo", action("undo"), m, tall) : p === "open" ? pill("Done", action("log"), m, tall, narrow ? null : "check", narrow ? 6 : 12) : pill(p === "rest" ? (room < 170 && back ? "Extra" : "Log extra") : narrow ? "Practice" : "Log practice", action("log"), m, tall, null, narrow ? 8 : 14));
    const words = m => (canMove ? quiet(later, action("move"), m, tall) : back ? quiet("Undo move", action("unmove"), m, tall) : null);
    const sign = canMove ? round("arrowRight", later, action("move"), tall) : back ? round("arrowBendUpLeft", "Undo move", action("unmove"), tall) : null;
    const gap = { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: Alignment.CenterVertically };
    const foot = room >= 280 && (canMove || back) ? Row(M.fillMaxWidth(), gap, main(M.weight(1)), words(M.weight(1))) : Row(M.fillMaxWidth(), gap, main(M.weight(1)), sign);
    // THE SEVEN KEYS: filled when done, ringed today (before the start: the first one).
    const mark = Math.max(d, START), days = Array.from({ length: 7 }, (_, i) => week + i), names = days.map(x => TYPES[typeOn(s, x)]);
    const look = x => { const on = !!s.log[x]; return { on, fill: on ? K.accent : K.track, ink: on ? K.onAccent : K.ink, soft: on ? K.onAccent : K.ink }; };
    const speak = (x, i) => sayDay(x, ctx.locale, { weekday: "long" }) + ", " + names[i].name + (s.log[x] ? ", done" : x === d ? ", today" : "");
    const strip = (w, m, h) => {
      const g = w < 130 ? 3 : w < 230 ? 4 : 6, one = (w - 6 * g) / 7, letter = one >= 16 && h >= 24, full = one >= 38 * Math.min(ctx.fontScale, 1.2) && h >= 48, r = RoundedCornerShape(Math.min(12, one / 3));
      return Row(m.semantics({ contentDescription: days.map(speak).join(". ") }), { horizontalArrangement: Arrangement.spacedBy(g) }, days.map((x, i) => { const c = look(x); return Box(M.weight(1).fillMaxHeight().background(c.fill, r).then(x === mark && !c.on ? M.border(2, K.accent, r) : M), { contentAlignment: Alignment.Center },
        letter ? Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, say(sayDay(x, ctx.locale, { weekday: full ? "short" : "narrow" }), 13, full ? Normal : SemiBold, c.ink), full ? say(names[i].key, 13, SemiBold, c.ink) : null) : null); }));
    };
    // In a high cell each key is a row with the whole name.
    const rows = m => Column(m, { verticalArrangement: Arrangement.spacedBy(4) }, days.map((x, i) => { const c = look(x), r = RoundedCornerShape(10); return Row(M.fillMaxWidth().weight(1).background(c.fill, r).then(x === mark && !c.on ? M.border(2, K.accent, r) : M).padding({ horizontal: 10 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) },
      say(sayDay(x, ctx.locale, { weekday: room < 170 ? "narrow" : "short" }), 13, Normal, c.ink, M.width((room < 170 ? 14 : 30) * Math.min(ctx.fontScale, 1.2))), say(room < 130 ? names[i].key : room < 170 && names[i] === TYPES.ride ? "Bike ride" : names[i].name, 13, SemiBold, c.ink, M.weight(1)), c.on && room >= 130 ? Icon("check", M.size(16), { tint: c.ink, bold: true, contentDescription: "Done" }) : null); }));
    const root = kid => MaterialTheme({ colorScheme: { primary: K.accent, onPrimary: K.onAccent } }, Surface({ color: K.ground, contentColor: K.ink }, kid)), page = M.fillMaxSize().padding(E);

    if (flat) return root(Row(page, { ...gap, horizontalArrangement: Arrangement.spacedBy(12) }, Column(M.weight(1).fillMaxHeight(), head(room - 120, 20, false), Spacer(M.height(8)), strip(room - 120, M.fillMaxWidth().weight(1), 12)), main(M)));
    if (f === "small" || (f === "wide" && room < 280)) return root(Column(page, head(room, H < 180 ? 20 : 28, H >= 230 && room >= 130), Spacer(M.height(8)), strip(room, M.fillMaxWidth().weight(1), H - 2 * E - (H < 180 ? 104 : H >= 230 && room >= 130 ? 156 : 114)), Spacer(M.height(8)), foot));
    if (f === "wide") return root(Column(page, Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Top, horizontalArrangement: Arrangement.spacedBy(8) }, Column(M.weight(1), head(room - 150, 28, H >= 230)), sign, main(M)), Spacer(M.height(12)), strip(room, M.fillMaxWidth().weight(1), H - 2 * E - 76)));

    const top = head(room, 34, true);
    if (!big) return root(Column(page, top, Spacer(M.height(12)), H >= 340 ? rows(M.fillMaxWidth().weight(1)) : strip(room, M.fillMaxWidth().weight(1), 40), Spacer(M.height(12)), foot));
    // LARGE: the keys, the next days with what is in them, and from 480 high four weeks at a glance.
    const done = days.filter((x, i) => s.log[x] && names[i] !== TYPES.rest).length, planned = names.filter(t => t !== TYPES.rest).length, left = H - 2 * E - 44 - 92 - 76 - 36, four = H >= 480, n = Math.max(1, Math.min(4, Math.floor((left - (four ? 118 : 0)) / (46 * Math.min(ctx.fontScale, 1.2)))));
    const coming = []; for (let x = first + (p === "open" || p === "before" ? 1 : 0); coming.length < n; x++) if (typeOn(s, x) !== "rest") coming.push(x);
    const list = Column(M.fillMaxWidth().weight(1), { verticalArrangement: Arrangement.SpaceEvenly }, coming.map(x => Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
      Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(TYPES[typeOn(s, x)].name, 13, SemiBold, K.ink), say(room < 290 ? day3(x) + " " + clock(ctx, x) : TYPES[typeOn(s, x)].about, 13, Normal, K.soft)), room < 290 ? null : say(day3(x) + " " + clock(ctx, x), 13, Normal, K.soft))));
    const from = Math.max(START, week - 21), grid = Array.from({ length: 28 }, (_, i) => from + i).map(x => (s.log[x] ? 1 : typeOn(s, x) === "rest" || x < d ? 0 : 0.3));
    const month = Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) }, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(grid.filter(v => v === 1).length + " done", 20, Bold, K.ink), say(from === START ? "First four weeks" : "Last four weeks", 13, Normal, K.soft, M, { maxLines: 2, lineHeight: 17 })),
      Dots((room < 290 ? M.size(112, 62) : M.size(170, 96)).semantics({ contentDescription: "Four weeks, a row each" }), { data: grid, columns: 7, gap: 0.25, color: K.accent, empty: K.track, ...(d >= from ? { today: d - from } : {}) }));
    return root(Column(page, top, Spacer(M.height(12)), strip(room, M.fillMaxWidth().height(left < 0 ? 32 : 60), left < 0 ? 32 : 60), Spacer(M.height(8)), say("This week: " + done + " of " + planned + " done", 13, Normal, K.soft), Spacer(M.height(8)), left < 40 ? Spacer(M.weight(1)) : list, four ? [Spacer(M.height(8)), month] : null, Spacer(M.height(12)), foot));
  },
};
