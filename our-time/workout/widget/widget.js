// Before the kids: this week's seven sessions as seven keys, shared with the workout app through one small file in Google Drive.
const FILE = "DRIVE_FILE_ID"; // filled in when the artifact is updated
// One letter for each session, as the app writes them.
const TYPES = {
  A: { name: "Strength A", key: "Str A", about: "Squat, press and row" },
  B: { name: "Strength B", key: "Str B", about: "Lunge, pull-ups and hips" },
  C: { name: "Strength C", key: "Str C", about: "Single-leg, arms and core" },
  r: { name: "Run", key: "Run", about: "Easy enough to talk" },
  q: { name: "Indoor circuit", key: "Circ", about: "Quiet, no weights" },
  m: { name: "Mobility", key: "Flex", about: "Stretch, top to toe" },
  b: { name: "Mountain bike", key: "Bike", about: "The long one" },
  x: { name: "Rest day", key: "Rest", about: "Nothing planned" },
};
const WEEK = "ArBmCbx"; // Monday first, until the app has sent its own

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

// THE PLAN: what the app wrote, with the taps that it has not taken in yet laid over it.
const place = day => (partsOf(day).weekday + 6) % 7, monday = day => day - place(day);   // 0 is Monday
const iso = day => new Date(day * DAY).toISOString().slice(0, 10), known = c => (TYPES[c] ? c : "x");
const today = ctx => dayOf(ctx.now, ctx.timeZone);
const heavy = t => t === "A" || t === "B" || t === "C";
const view = ctx => {
  const { app, ops } = ctx.state, mon = app ? dayOf(app.mon) : 0, set = {}, log = {}, tick = {};
  if (app) [...app.done].forEach((c, i) => { if (TYPES[c]) { log[mon + i] = c; tick[mon + i] = app.tick[i] === "1"; } });
  ops.forEach(o => { const d = o.d ? dayOf(o.d) : 0; if (o.k === "done" && !log[d]) { log[d] = known(o.t); tick[d] = true; } else if (o.k === "undo" && tick[d]) { delete log[d]; delete tick[d]; } else if (o.k === "plan") Object.entries(o.set).forEach(([x, t]) => { set[dayOf(x)] = known(t); }); });
  const type = day => set[day] ?? known(app ? app.plan[day - mon] ?? app.plan.slice(-7)[place(day)] : WEEK[place(day)]);
  const start = app ? dayOf(app.start) : dayAt(2027, 1, 4), d = today(ctx), next = day => { let x = Math.max(day, start), n = 0; while (type(x) === "x" && n++ < 60) x++; return x; };
  const time = day => { const [h, m] = (app?.times?.[iso(day)] ?? (place(day) > 4 ? app?.weekend ?? "08:00" : app?.wake ?? "05:30")).split(":").map(Number); return ctx.units.hours === 12 ? (h % 12 || 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? " AM" : " PM") : h + ":" + String(m).padStart(2, "0"); };
  const about = c => { const x = app && typeof app.about === "string" ? app.about.split("|")["ABC".indexOf(c)] : null; return typeof x === "string" && x && x.length <= 28 ? x : TYPES[c].about; };
  return { d, start, type, log, tick, next, time, about, phase: d < start ? "before" : log[d] ? "done" : type(d) === "x" ? "rest" : "open" };
};
// Today's session goes to tomorrow, and weights that would then stand two days running move on a day too.
// The bike ride stays at the weekend: it goes to Sunday, and the day the weights left becomes the rest day.
// A run that can't (it would put weights back to back) trades places with the week's mobility day. null: no room this week.
const shifted = (week, i, after) => {
  if (i > 5 || week[i] === "x") return null;
  const w = [...week], pairs = v => [...v, after].filter((t, j, a) => heavy(t) && heavy(a[j + 1])).length, early = v => v.slice(0, 5).filter(t => t === "b").length, fine = v => pairs(v) <= pairs(week) && early(v) <= early(week);
  const on = j => { if (w[j + 1] === "b" && w[j + 2] === "x") w.splice(j, 3, "x", w[j], "b"); else [w[j], w[j + 1]] = [w[j + 1], w[j]]; };
  on(i);
  for (let j = i + 1; j < 5; j++) if (heavy(w[j]) && heavy(w[j + 1])) on(j + 1);
  if (fine(w)) return { week: w, to: i + 1 };
  const k = week[i] === "r" || week[i] === "q" ? week.indexOf("m", i + 1) : -1, v = [...week];
  if (k < 0) return null;
  [v[i], v[k]] = [v[k], v[i]];
  return fine(v) ? { week: v, to: k } : null;
};
const move = v => { const mon = monday(v.d), week = Array.from({ length: 7 }, (_, i) => v.type(mon + i)), to = v.phase === "open" ? shifted(week, place(v.d), v.type(mon + 7)) : null; return to && { ...to, mon, was: week }; };

// THE SHARED FILE. The app owns "app". This widget only adds taps to "ops", and the app takes them in the next time it opens.
const unsent = s => s.ops.some(o => !s.sent.includes(o.id));
const armed = ctx => !!ctx.state.armed && ctx.state.armed.until > ctx.now;
const goodApp = a => a && typeof a.plan === "string" && a.plan.length >= 7 && typeof a.done === "string" && typeof a.tick === "string" && [a.mon, a.start].every(d => /^\d{4}-\d\d-\d\d$/.test(d)) && [a.wake, a.weekend].every(t => /^\d\d:\d\d$/.test(t));
async function read(ctx) {
  const s = ctx.state, r = await connector.call("get_file_metadata", { fileId: FILE, excludeContentSnippets: true });
  if (!r.text && !r.data) return;   // the phone's own check sends nothing
  let f = r.data; if (r.text) try { f = JSON.parse(r.text); } catch { /* keep data */ }
  if (f?.id !== FILE) throw new Error("not the shared file");
  const file = f.description ? JSON.parse(f.description) : {}, app = goodApp(file.app) ? file.app : null, last = Number(app?.last) || 0;
  const theirs = (Array.isArray(file.ops) ? file.ops : []).filter(o => o && Number.isSafeInteger(o.id) && (o.k === "plan" ? o.set && typeof o.set === "object" : typeof o.d === "string"));
  s.ops = [...theirs, ...s.ops.filter(o => !theirs.some(t => t.id === o.id))].filter(o => o.id > last).sort((a, b) => a.id - b.id).slice(-30);
  s.sent = theirs.map(o => o.id); s.app = app; s.etag = typeof f.etag === "string" ? f.etag : null; s.loaded = true;
}
// Never throws: the tap stays on the widget, and "Save to app" sends it again.
async function send(ctx) {
  const s = ctx.state;
  if (!unsent(s)) return;
  try {
    if (!armed(ctx)) await read(ctx);
    if (!unsent(s)) { s.armed = null; return; }
    await connector.call("update_file", { fileId: FILE, description: JSON.stringify({ v: 1, app: s.app, ops: s.ops }), ...(s.etag ? { etag: s.etag } : {}) });
    s.sent = s.ops.map(o => o.id); s.etag = null; s.armed = null;
  } catch (e) { s.armed = e.confirm ? { until: ctx.now + 20000 } : null; }
}
const add = (ctx, op) => { const s = ctx.state, id = Math.max(ctx.now, 1 + (Number(s.app?.last) || 0), ...s.ops.map(o => o.id + 1)); s.ops = [...s.ops, { id, ...op }]; return id; };

// SYSTEM
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28, 20].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : 0.6), 0) * s <= room * 0.92) ?? 17;
const pill = (text, onClick, m, high, icon, side = 12) => Button(m.height(high), { onClick, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: K.accent, contentColor: K.onAccent }), contentPadding: PaddingValues({ start: icon ? 10 : side, end: icon ? 14 : side }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, SemiBold));
const quiet = (text, onClick, m, high, size = 15, side = 10) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: side }) }, say(text, size, SemiBold));
const round = (icon, says, onClick, size) => FilledIconButton(M.size(size), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: K.box, contentColor: K.ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

widget = {
  initialState: { app: null, ops: [], sent: [], etag: null, armed: null, undo: null, loaded: false, byTap: false },
  refreshMinutes: 30,
  timeline(ctx) { const a = ctx.state.armed; return [...(armed(ctx) ? [{ at: a.until, state: { armed: null } }] : []), ...midnights(ctx.now)].sort((x, y) => x.at - y.at); },
  async load(ctx) {
    if (ctx.state.byTap || armed(ctx)) return;
    try { await read(ctx); } catch (e) { if (!String(e.message).includes("changes things")) throw e; ctx.state.byTap = true; }
  },
  actions: {
    async refresh(ctx) { try { await read(ctx); ctx.state.byTap = false; } catch (e) { if (!e.confirm && !e.declined) throw e; } },
    // Ticks today off. When it is ticked already, it only sends what has not been sent.
    async log(ctx) {
      const v = view(ctx);
      if (v.phase === "open") { const id = add(ctx, { k: "done", d: iso(v.d), t: v.type(v.d) }); ctx.state.undo = { day: v.d, id, op: { k: "undo", d: iso(v.d) } }; ctx.state.armed = null; }
      await send(ctx);
    },
    async move(ctx) {
      const v = view(ctx), m = move(v);
      if (!m) return;
      const days = m.week.map((t, i) => i).filter(i => m.week[i] !== m.was[i]), set = w => Object.fromEntries(days.map(i => [iso(m.mon + i), w[i]]));
      const id = add(ctx, { k: "plan", set: set(m.week) }); ctx.state.undo = { day: v.d, id, op: { k: "plan", set: set(m.was) } }; ctx.state.armed = null;
      await send(ctx);
    },
    async undo(ctx) {
      const s = ctx.state, u = s.undo;
      if (!u || u.day !== today(ctx)) return;
      if (s.ops.some(o => o.id === u.id) && !s.sent.includes(u.id) && !s.armed) s.ops = s.ops.filter(o => o.id !== u.id); else add(ctx, u.op);
      s.undo = null; s.armed = null;
      await send(ctx);
    },
  },
  leftOut: { small: ["move", "undo"] },
  control: ctx => {
    const v = view(ctx), t = TYPES[v.phase === "done" ? v.log[v.d] : v.type(v.d)];
    if (unsent(ctx.state)) return { title: armed(ctx) ? "Tap again" : "Save to app", value: t.name, icon: "upload", action: "log" };
    return v.phase === "open" ? { title: "Log workout", value: t.name, icon: "add", action: "log" } : v.phase === "done" ? { title: "Done", value: t.name, icon: "check", action: "refresh" }
      : v.phase === "rest" ? { title: "Refresh", value: "Rest day", icon: "arrowClockwise", action: "refresh" } : { title: "Refresh", value: "Not started yet", icon: "arrowClockwise", action: "refresh" };
  },
  lockScreen: {
    circular: ctx => {
      const v = view(ctx), d = v.d, p = v.phase, k = TYPES[p === "done" ? v.log[d] : v.type(d)].key;
      return Box(M.fillMaxSize().padding(10).semantics({ contentDescription: p === "before" ? count(v.start - d, "day") + " to the first workout" : "Workout: " + k + (p === "done" ? ", done" : "") }), { contentAlignment: Alignment.Center },
        Column({ horizontalAlignment: Alignment.CenterHorizontally }, p === "before" ? null : Icon(p === "done" ? "checkCircleFilled" : p === "rest" ? "moon" : "activity", M.size(16)),
          say(p === "before" ? v.start - d : k, p === "before" ? 18 : 13, Bold), p === "before" ? say(v.start - d === 1 ? "day" : "days", 11, Normal) : null));
    },
    rectangular: ctx => {
      const v = view(ctx), d = v.d, p = v.phase, n = v.next(p === "open" ? d : d + 1);
      return Row(M.fillMaxSize().padding({ start: 22, end: 18 }), { verticalAlignment: Alignment.CenterVertically }, Column(M.weight(1),
        say(p === "open" ? (ctx.width < 150 ? "At " : "Workout ") + v.time(d) : p === "before" ? "First workout" : p === "done" ? "Done. Next" : "Rest. Next", 12, Normal), say(p === "before" ? count(v.start - d, "day") : TYPES[v.type(n)].key + (p === "open" ? "" : ", " + sayDay(n, ctx.locale, { weekday: "short" })), ctx.width < 150 ? 14 : 17, Bold)));
    },
  },
  render(ctx) {
    const s = ctx.state, v = view(ctx), { d, start, log } = v, p = v.phase, W = ctx.width, H = ctx.height, f = ctx.size, E = W < 150 || H < 130 ? 16 : 20, room = W - 2 * E;
    const flat = f === "wide" && H < 160, big = f === "large", narrow = room < 130, first = v.next(p === "open" ? d : d + 1), week = monday(Math.max(d, start)), type = p === "done" ? log[d] : v.type(d);
    const day3 = day => (day === d + 1 ? "tomorrow" : sayDay(day, ctx.locale, { weekday: "short" })), short = t => (room < 170 ? { b: "Bike ride", q: "Circuit" }[t] : null) ?? TYPES[t].name;
    // HEAD
    const title = p === "before" ? count(start - d, "day") : short(type), wait = unsent(s), arm = armed(ctx);
    const lead = p === "before" ? (narrow ? "Starts in" : room < 170 ? "First workout" : "To the first workout") : p === "done" ? "Done today" : p === "rest" ? "Today" : narrow ? "At " + v.time(d) : "Today, " + v.time(d);
    const meta = p === "open" ? v.about(type) : p === "before" ? (room < 170 ? "" : TYPES[v.type(start)].name + ", ") + sayDay(start, ctx.locale) : (narrow ? "" : "Next: ") + short(v.type(first)) + ", " + day3(first);
    const label = say(lead, room < 130 ? 13 : 15, Normal, K.soft, M.weight(1)), name = (w, most) => say(title, heroSize(title, w, most), Bold, K.ink), under = say(meta, 15, Normal, K.soft, M, { maxLines: 2, lineHeight: 19 });
    // CONTROLS. The main one stands in the same place in each state.
    const tall = big ? 44 : 40, m = move(v), canUndo = s.undo?.day === d && !arm, gap = { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: Alignment.CenterVertically };
    const main = x => (wait ? pill(arm ? "Tap again" : room < 170 ? "Save" : "Save to app", action("log"), x, tall, null, 8) : p === "open" ? pill("Done", action("log"), x, tall, narrow ? null : "check", narrow ? 6 : 12) : quiet("Refresh", action("refresh"), x, tall));
    // Beside Done stands the move, or Refresh where the week has no room for one. Its place stays while a tap is being sent.
    const act = p === "open" || wait, later = m && !wait, second = later ? quiet("Move to " + sayDay(m.mon + m.to, ctx.locale, { weekday: "short" }), action("move"), M.fillMaxWidth(), tall, room < 280 ? 13 : 15, 6) : act ? quiet("Refresh", action("refresh"), M.fillMaxWidth(), tall, room < 280 ? 13 : 15, 6) : null;
    const fresh = IconButton(M.size(20).requiredSize(32), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.soft, contentDescription: "Refresh" }));
    const back = canUndo ? quiet("Undo", action("undo"), M, 32, 13) : null, top = Row(M.fillMaxWidth().height(32), gap, label, room >= 170 ? back : null, later ? fresh : null);
    const foot = room >= 200 ? Row(M.fillMaxWidth(), gap, main(M.weight(1)), second ? Box(M.weight(1), second) : null) : Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(8) }, main(M.fillMaxWidth()), second);
    // THE SEVEN KEYS: filled when done, ringed today (before the start: the first one).
    const mark = Math.max(d, start), days = Array.from({ length: 7 }, (_, i) => week + i), names = days.map(x => TYPES[log[x] ?? v.type(x)]);
    const look = x => (log[x] ? { on: true, fill: K.accent, ink: K.onAccent } : { on: false, fill: K.track, ink: K.ink }), ring = (x, c, r) => (x === mark && !c.on ? M.border(2, K.accent, r) : M);
    const speak = (x, i) => sayDay(x, ctx.locale, { weekday: "long" }) + ", " + names[i].name + (log[x] ? ", done" : x === d ? ", today" : "");
    const strip = (w, box, h) => {
      const g = w < 130 ? 3 : w < 230 ? 4 : 6, one = (w - 6 * g) / 7, letter = one >= 16 && h >= 24, full = one >= 38 * Math.min(ctx.fontScale, 1.2) && h >= 42, r = RoundedCornerShape(Math.min(12, one / 3));
      return Row(box.semantics({ contentDescription: days.map(speak).join(". ") }), { horizontalArrangement: Arrangement.spacedBy(g) }, days.map((x, i) => { const c = look(x); return Box(M.weight(1).fillMaxHeight().background(c.fill, r).then(ring(x, c, r)), { contentAlignment: Alignment.Center },
        letter ? Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, say(sayDay(x, ctx.locale, { weekday: full ? "short" : "narrow" }), 13, full ? Normal : SemiBold, c.ink), full ? say(names[i].key, 13, SemiBold, c.ink) : null) : null); }));
    };
    // In a high cell each key is a row with the whole name.
    const rows = box => Column(box, { verticalArrangement: Arrangement.spacedBy(4) }, days.map((x, i) => { const c = look(x), r = RoundedCornerShape(10); return Row(M.fillMaxWidth().weight(1).background(c.fill, r).then(ring(x, c, r)).padding({ horizontal: 10 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) },
      say(sayDay(x, ctx.locale, { weekday: room < 170 ? "narrow" : "short" }), 13, Normal, c.ink, M.width((room < 170 ? 14 : 30) * Math.min(ctx.fontScale, 1.2))), say(narrow ? names[i].key : short(log[x] ?? v.type(x)), 13, SemiBold, c.ink, M.weight(1)), c.on && !narrow ? Icon("check", M.size(16), { tint: c.ink, bold: true, contentDescription: "Done" }) : null); }));
    const root = kid => MaterialTheme({ colorScheme: { primary: K.accent, onPrimary: K.onAccent } }, Surface({ color: K.ground, contentColor: K.ink }, kid)), page = M.fillMaxSize().padding(E), air = h => Spacer(M.height(h));

    if (flat) return root(Row(page, { ...gap, horizontalArrangement: Arrangement.spacedBy(12) }, Column(M.weight(1).fillMaxHeight(), Row(M.fillMaxWidth(), label), air(4), name(room - 140, 20), air(8), strip(room - 140, M.fillMaxWidth().weight(1), 12)), main(M)));
    if (f === "small") return root(Column(page, Row(M.fillMaxWidth(), label), air(4), name(room, H < 180 ? 20 : 28), H >= 230 && !narrow ? [air(4), under] : null, air(8), strip(room, M.fillMaxWidth().weight(1), H - 2 * E - (H < 180 ? 104 : H >= 230 && !narrow ? 156 : 114)), air(8),
      Row(M.fillMaxWidth(), gap, main(M.weight(1)), act && !narrow ? round("arrowClockwise", "Refresh", action("refresh"), tall) : null)));
    if (f === "wide") return root(Column(page, top, name(room, H < 180 ? 20 : 28), H >= 250 ? [air(4), under] : null, air(8), strip(room, M.fillMaxWidth().weight(1), H - 2 * E - (H < 180 ? 112 : H >= 250 ? 164 : 122)), air(8), foot));

    const listed = H >= 370, slot = room < 170 && back ? back : listed && room < 200 && p === "open" ? null : under;
    if (!big) return root(Column(page, top, name(room, 34), slot ? [air(4), slot] : null, air(12), listed ? rows(M.fillMaxWidth().weight(1)) : strip(room, M.fillMaxWidth().weight(1), H - 2 * E - 200), air(12), foot));
    // LARGE: the keys, the next days with what is in them, and from 480 high four weeks at a glance.
    const done = days.filter((x, i) => log[x] && v.type(x) !== "x").length, planned = days.filter(x => v.type(x) !== "x").length, left = H - 2 * E - 44 - 104 - 76 - 36, four = H >= 480, n = Math.max(1, Math.min(4, Math.floor((left - (four ? 118 : 0)) / (46 * Math.min(ctx.fontScale, 1.2)))));
    const coming = []; for (let x = first + (p === "open" || p === "before" ? 1 : 0), k = 0; coming.length < n && k < 60; x++, k++) if (v.type(x) !== "x") coming.push(x);
    const list = Column(M.fillMaxWidth().weight(1), { verticalArrangement: Arrangement.SpaceEvenly }, coming.map(x => { const t = TYPES[v.type(x)], what = v.about(v.type(x)), when = day3(x).replace(/^./, c => c.toUpperCase()) + " " + v.time(x); return Row(M.fillMaxWidth(), gap,
      Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(t.name, 13, SemiBold, K.ink), say(room < 290 ? when : what, 13, Normal, K.soft)), room < 290 ? null : say(when, 13, Normal, K.soft)); }));
    const from = Math.max(monday(start), week - 21), grid = Array.from({ length: 28 }, (_, i) => from + i).map(x => (log[x] ? 1 : v.type(x) === "x" || x < d ? 0 : 0.3));
    const month = Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) }, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(grid.filter(x => x === 1).length + " done", 20, Bold, K.ink), say(from === monday(start) ? "First four weeks" : "Last four weeks", 13, Normal, K.soft, M, { maxLines: 2, lineHeight: 17 })),
      Dots((room < 290 ? M.size(112, 62) : M.size(170, 96)).semantics({ contentDescription: "Four weeks, a row each" }), { data: grid, columns: 7, gap: 0.25, color: K.accent, empty: K.track, ...(d >= from ? { today: d - from } : {}) }));
    const key = left < 0 ? 32 : 60;
    return root(Column(page, top, name(room, 34), air(4), under, air(12), strip(room, M.fillMaxWidth().height(key), key), air(8), say("This week: " + done + " of " + planned + " done", 13, Normal, K.soft), air(8), left < 40 ? Spacer(M.weight(1)) : list, four ? [air(8), month] : null, air(12), foot));
  },
};
