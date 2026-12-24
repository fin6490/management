import * as L from './logic.js';
import * as S from './store.js';

const $ = sel => document.querySelector(sel);
// Builds elements without innerHTML, so calendar and job text is never treated as markup.
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}

const DEFAULT_GOALS = { exercise: { times: 3, mins: 45 }, me: { times: 2, mins: 60 }, family: { times: 3, mins: 120 }, couple: { times: 1, mins: 90 } };
const config = () => S.settings() || { names: { a: 'Me', b: 'Partner' }, goals: {}, day: { start: '07:00', end: '22:00' } };
const me = () => S.me() || 'a';
const other = () => me() === 'a' ? 'b' : 'a';
const nameOf = who => who === 'both' ? 'Both' : who ? config().names[who] : 'No one yet';
const goalsFor = p => config().goals[p] || DEFAULT_GOALS;
const today = () => L.dateKey(new Date());
const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes();
const fmtDay = (k, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => L.parseDate(k).toLocaleDateString('en-GB', opts);
const dur = m => m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)}h${m % 60 ? ' ' + Math.round(m % 60) + 'm' : ''}`;
const items = day => L.dayItems(day, S.list('event'), S.feeds());
const dayBounds = () => [L.toMin(config().day.start), L.toMin(config().day.end)];

const ui = { tab: 'today', day: today(), view: 'both', week: L.weekStart(today()), jobs: 'all', plan: null, planNext: false };

function toast(msg) {
  const t = h('div', { className: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}

// ---------- shared bits ----------
const chips = (options, value, pick) => h('div', { className: 'chips' },
  options.map(([v, label]) => h('button', { type: 'button', className: v === value ? 'chip on' : 'chip', 'aria-pressed': v === value, onclick: () => pick(v) }, label)));
const who = p => h('span', { className: `pill who-${p || 'none'}` }, nameOf(p));
const stepper = (label, onPrev, onNext, onMiddle) => h('div', { className: 'stepper' },
  h('button', { onclick: onPrev, 'aria-label': 'Previous' }, '‹'),
  h('button', { className: 'title', onclick: onMiddle }, label),
  h('button', { onclick: onNext, 'aria-label': 'Next' }, '›'));

function sheet(title, fields, onSave, extra) {
  const dlg = h('dialog', { className: 'sheet' });
  const close = () => { dlg.close(); dlg.remove(); };
  dlg.append(h('form', {
    onsubmit: e => {
      e.preventDefault();
      const values = Object.fromEntries(new FormData(e.target));
      if (onSave(values) !== false) close();
    },
  },
    h('header', {}, h('h2', {}, title), h('button', { type: 'button', className: 'x', onclick: close, 'aria-label': 'Close' }, '✕')),
    fields,
    h('div', { className: 'actions' }, extra?.(close), h('button', { className: 'primary' }, 'Save'))));
  dlg.addEventListener('cancel', close);
  document.body.append(dlg);
  dlg.showModal();
}
const field = (label, input) => h('label', { className: 'field' }, h('span', {}, label), input);
const input = (name, value, attrs = {}) => h('input', { name, value: value ?? '', ...attrs });
const select = (name, value, options) => h('select', { name },
  options.map(([v, label]) => h('option', { value: v, selected: v === value }, label)));
const people = (extra = []) => [['a', config().names.a], ['b', config().names.b], ...extra];

// ---------- events ----------
function editEvent(ev = {}) {
  const existing = S.list('event').find(e => e.id === ev.id);
  const e = existing || { title: '', type: 'exercise', who: me(), date: ui.day, start: '09:00', end: '10:00', repeat: 'none', ...ev };
  const occurrence = ev.date || ui.day;
  sheet(existing ? 'Edit booking' : 'Add to the calendar', [
    field('What', input('title', e.title, { placeholder: 'e.g. Run, swimming with the kids' })),
    h('div', { className: 'row' },
      field('Type', select('type', e.type, Object.entries(L.TYPES).map(([k, t]) => [k, `${t.icon} ${t.label}`]))),
      field('Who', select('who', e.who, people([['both', 'Both of us']])))),
    field('Date', input('date', e.date, { type: 'date', required: true })),
    h('div', { className: 'row' },
      field('From', input('start', e.start, { type: 'time', required: true })),
      field('To', input('end', e.end, { type: 'time', required: true }))),
    h('div', { className: 'row' },
      field('Repeats', select('repeat', e.repeat, [['none', 'Just once'], ['daily', 'Every day'], ['weekly', 'Every week']])),
      field('Until (optional)', input('until', e.until, { type: 'date' }))),
  ], v => {
    if (v.end <= v.start) { toast('The end time needs to be after the start'); return false; }
    const clash = items(v.date).find(i => !i.allDay && i.id !== e.id && i.start < L.toMin(v.end) && i.end > L.toMin(v.start)
      && (v.who === 'both' || i.who === 'both' || i.who === v.who));
    S.save('event', { ...e, ...v, title: v.title.trim() || L.TYPES[v.type].label });
    if (clash) toast(`Saved, but it overlaps with ${clash.title}`);
  }, close => existing && [
    existing.repeat !== 'none' && h('button', { type: 'button', onclick: () => { S.save('event', { ...existing, skip: { ...existing.skip, [occurrence]: true } }); close(); } }, 'Skip this one'),
    h('button', { type: 'button', className: 'danger', onclick: () => { if (confirm(existing.repeat === 'none' ? 'Delete this?' : 'Delete every repeat of this?')) { S.remove(existing.id); close(); } } }, 'Delete'),
  ]);
}

function tick(id, day) {
  const ev = S.list('event').find(e => e.id === id);
  S.save('event', { ...ev, done: { ...ev.done, [day]: !ev.done?.[day] } });
}

// ---------- jobs ----------
function editJob(job = {}) {
  const j = { title: '', owner: '', due: '', repeat: 'none', mins: 30, notes: '', ...job };
  sheet(job.id ? 'Edit job' : 'New job', [
    field('Job', input('title', j.title, { required: true, placeholder: 'e.g. Book the dentist' })),
    field('Who owns it (notices, plans and does it)', select('owner', j.owner, [['', 'No one yet'], ...people([['both', 'Both of us']])])),
    h('div', { className: 'row' },
      field('Due', input('due', j.due, { type: 'date' })),
      field('Repeats', select('repeat', j.repeat, [['none', 'Just once'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['fortnightly', 'Fortnightly'], ['monthly', 'Monthly']]))),
    field('Roughly how long (minutes)', input('mins', j.mins, { type: 'number', min: 5, step: 5, inputMode: 'numeric' })),
    field('Notes: anything the other one would need to know', h('textarea', { name: 'notes', rows: 3, value: j.notes || '' })),
  ], v => { S.save('job', { ...j, ...v, title: v.title.trim(), mins: Number(v.mins) || 30 }); },
  close => job.id && [
    h('button', { type: 'button', onclick: () => { close(); bookJob(j); } }, 'Find a time'),
    h('button', { type: 'button', className: 'danger', onclick: () => { if (confirm('Delete this job?')) { S.remove(job.id); close(); } } }, 'Delete'),
  ]);
}

function bookJob(job) {
  const owner = job.owner || me();
  const persons = owner === 'both' ? ['a', 'b'] : [owner];
  const [ds, de] = dayBounds();
  const mins = Number(job.mins) || 30;
  for (let i = 0; i < 14; i++) {
    const d = L.addDays(today(), i);
    const found = L.bestStart(L.freeSlots(items(d), persons, i ? ds : Math.max(ds, nowMin() + 15), de, mins, 15), 'other', mins);
    if (found) return editEvent({ title: job.title, type: 'other', who: owner, date: d, start: L.toHM(found.start), end: L.toHM(found.start + mins) });
  }
  toast('No free time found in the next two weeks');
}

function finishJob(j) {
  S.save('job', L.completeJob(j, me(), today()));
  toast(j.repeat === 'none' ? 'Done. Nice one.' : 'Done. It will come round again.');
}

function jobRow(j) {
  const late = j.due && j.due < today() && !j.done;
  return h('li', { className: j.done ? 'job done' : 'job' },
    h('button', { className: 'tick', 'aria-label': j.done ? 'Not done' : `Done: ${j.title}`, onclick: () => j.done ? S.save('job', { ...j, done: false }) : finishJob(j) }, j.done ? '✓' : ''),
    h('button', { className: 'body', onclick: () => editJob(j) },
      h('strong', {}, j.title),
      h('small', { className: late ? 'late' : '' },
        [j.due && (j.due === today() ? 'Due today' : `${late ? 'Overdue' : 'Due'} ${fmtDay(j.due, { weekday: 'short', day: 'numeric', month: 'short' })}`),
          j.repeat !== 'none' && `repeats ${j.repeat}`, dur(j.mins || 30), j.notes && 'has notes'].filter(Boolean).join(' · '))),
    j.owner ? who(j.owner) : h('button', { className: 'claim', onclick: () => S.save('job', { ...j, owner: me() }) }, 'I\'ll own it'));
}
const byDue = (x, y) => (x.due || '9999').localeCompare(y.due || '9999') || x.title.localeCompare(y.title);

// ---------- views ----------
function todayView() {
  const day = ui.day;
  const persons = ui.view === 'both' ? ['a', 'b'] : [ui.view];
  const all = items(day).filter(i => persons.some(p => L.involves(i.who, p)));
  const [ds, de] = dayBounds();
  const from = day === today() ? Math.min(de, Math.max(ds, Math.ceil(nowMin() / 15) * 15)) : ds;
  const gaps = day < today() ? [] : L.freeSlots(all, persons, from, de, 30);
  const timeline = [
    ...all.filter(i => !i.allDay).map(i => ({ ...i, kind: 'item' })),
    ...gaps.map(([start, end]) => ({ kind: 'free', start, end })),
  ].sort((a, b) => a.start - b.start || a.end - b.end);

  const goals = goalsFor(me());
  const prog = L.progress(day, me(), goals, S.list('event'));
  const due = S.list('job').filter(j => !j.done && j.due && j.due <= day && (ui.view === 'both' || !j.owner || L.involves(j.owner, ui.view))).sort(byDue);

  return [
    stepper(day === today() ? `Today · ${fmtDay(day)}` : fmtDay(day),
      () => { ui.day = L.addDays(day, -1); render(); }, () => { ui.day = L.addDays(day, 1); render(); }, () => { ui.day = today(); render(); }),
    chips([['both', 'Both'], ['a', config().names.a], ['b', config().names.b]], ui.view, v => { ui.view = v; render(); }),
    h('div', { className: 'goals' }, Object.entries(prog).filter(([, p]) => p.target > 0).map(([type, p]) =>
      h('button', { className: 'goal', onclick: () => go('plan') },
        h('span', {}, L.TYPES[type].icon), h('b', {}, `${p.done}/${p.target}`), h('small', {}, `${L.TYPES[type].label} · ${p.booked} booked`)))),
    all.filter(i => i.allDay).map(i => h('div', { className: 'allday' }, `${i.title} · ${nameOf(i.who)}`)),
    h('ul', { className: 'timeline' }, timeline.map(i => i.kind === 'free'
      ? h('li', { className: 'free' }, h('button', {
          onclick: () => editEvent({ date: day, start: L.toHM(i.start), end: L.toHM(Math.min(i.end, i.start + 60)), who: ui.view === 'both' ? 'both' : ui.view }),
        }, h('span', {}, `Free ${L.toHM(i.start)}–${L.toHM(i.end)}`), h('small', {}, `${dur(i.end - i.start)} · add something`)))
      : h('li', { className: `block ${i.source === 'calendar' ? 'work' : 't-' + i.type}${i.done ? ' done' : ''}` },
          h('time', {}, L.toHM(i.start), h('br'), L.toHM(i.end % 1440)),
          i.source === 'calendar'
            ? h('div', { className: 'body' }, h('strong', {}, i.title), h('small', {}, 'From linked calendar'))
            : h('button', { className: 'body', onclick: () => editEvent({ id: i.id, date: day }) }, h('strong', {}, `${L.TYPES[i.type].icon} ${i.title}`), h('small', {}, L.TYPES[i.type].label)),
          who(i.who),
          i.source === 'app' && day <= today() && h('button', { className: 'tick', 'aria-label': 'Mark as done', onclick: () => tick(i.id, day) }, i.done ? '✓' : '')))),
    due.length > 0 && [h('h2', {}, 'Jobs to do'), h('ul', { className: 'jobs' }, due.map(jobRow))],
  ];
}

function weekView() {
  const [ds, de] = dayBounds();
  const move = n => { ui.week = L.addDays(ui.week, n); render(); };
  return [
    stepper(`Week of ${fmtDay(ui.week, { day: 'numeric', month: 'long' })}`, () => move(-7), () => move(7), () => { ui.week = L.weekStart(today()); render(); }),
    [0, 1, 2, 3, 4, 5, 6].map(n => {
      const d = L.addDays(ui.week, n);
      const list = items(d);
      const together = L.freeSlots(list, ['a', 'b'], ds, de, 60).reduce((s, [a, b]) => s + b - a, 0);
      return h('button', { className: d === today() ? 'daycard now' : 'daycard', onclick: () => { ui.day = d; go('today'); } },
        h('header', {}, h('strong', {}, fmtDay(d, { weekday: 'short', day: 'numeric' })), h('small', {}, together ? `${dur(together)} free together` : 'No free time together')),
        list.map(i => h('div', { className: `line ${i.source === 'calendar' ? 'work' : 't-' + i.type}` },
          h('span', {}, i.allDay ? 'All day' : `${L.toHM(i.start)}–${L.toHM(i.end % 1440)}`), h('b', {}, i.title), h('em', {}, nameOf(i.who)))));
    }),
  ];
}

function makePlan() {
  const [dayStart, dayEnd] = dayBounds();
  const start = ui.planNext ? L.addDays(L.weekStart(today()), 7) : today();
  ui.plan = L.planWeek({
    today: start, now: start === today() ? nowMin() : 0, person: me(), goals: goalsFor(me()),
    events: S.list('event'), feeds: S.feeds(), dayStart, dayEnd,
  }).map(p => ({ ...p, pick: true }));
  render();
}

function planView() {
  const goals = goalsFor(me());
  const prog = L.progress(ui.planNext ? L.addDays(today(), 7) : today(), me(), goals, S.list('event'));
  const setGoal = (type, patch) => {
    ui.plan = null;
    S.save('settings', { id: 'settings', ...config(), goals: { ...config().goals, [me()]: { ...goals, [type]: { ...goals[type], ...patch } } } });
  };
  const num = (value, opts, onchange) => h('select', { onchange: e => onchange(Number(e.target.value)) },
    opts.map(([v, l]) => h('option', { value: v, selected: v === value }, l)));
  return [
    h('h1', {}, 'Find time'),
    h('p', { className: 'muted' }, `What ${nameOf(me())} wants from a week. The app works around work and everything already booked.`),
    h('div', { className: 'card' }, Object.entries(goals).map(([type, g]) =>
      h('div', { className: 'goalrow' },
        h('span', {}, `${L.TYPES[type].icon} ${L.TYPES[type].label}`, h('small', {}, `${prog[type].booked} of ${g.times} booked`)),
        num(g.times, [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n, `${n}×`]), v => setGoal(type, { times: v })),
        num(g.mins, [15, 30, 45, 60, 90, 120, 180, 240].map(n => [n, dur(n)]), v => setGoal(type, { mins: v }))))),
    chips([[false, 'This week'], [true, 'Next week']], ui.planNext, v => { ui.planNext = v; ui.plan = null; render(); }),
    h('button', { className: 'primary wide', onclick: makePlan }, 'Suggest times'),
    ui.plan && (ui.plan.length === 0
      ? h('p', { className: 'muted' }, 'Nothing to add: your goals are all booked, or there is no gap long enough.')
      : [
        h('ul', { className: 'suggestions' }, ui.plan.map(p => h('li', {}, h('label', {},
          h('input', { type: 'checkbox', checked: p.pick, onchange: e => { p.pick = e.target.checked; } }),
          h('span', {}, h('strong', {}, `${L.TYPES[p.type].icon} ${L.TYPES[p.type].label}`),
            h('small', {}, `${fmtDay(p.date, { weekday: 'long', day: 'numeric', month: 'short' })}, ${p.start}–${p.end} · ${nameOf(p.who)}`)))))),
        h('button', {
          className: 'primary wide', onclick: () => {
            const chosen = ui.plan.filter(p => p.pick);
            ui.plan = null;
            for (const { pick, ...p } of chosen) S.save('event', { ...p, title: L.TYPES[p.type].label, repeat: 'none' });
            render();
            toast(`${chosen.length} added to the calendar`);
          },
        }, 'Add ticked to calendar'),
      ]),
  ];
}

function jobsView() {
  const jobs = S.list('job');
  const split = L.loadSplit(jobs);
  const total = split.a.mins + split.b.mins;
  const filters = { all: () => true, mine: j => L.involves(j.owner, me()), theirs: j => L.involves(j.owner, other()), unclaimed: j => !j.owner };
  const open = jobs.filter(j => !j.done).filter(filters[ui.jobs]).sort(byDue);
  const done = jobs.filter(j => j.done).filter(filters[ui.jobs]).sort((a, b) => (b.lastDone || '').localeCompare(a.lastDone || '')).slice(0, 10);
  return [
    h('h1', {}, 'Jobs'),
    h('form', {
      className: 'quick', onsubmit: e => {
        e.preventDefault();
        const box = e.target.elements.title;
        const title = box.value.trim();
        if (!title) return;
        box.value = '';
        box.blur();
        S.save('job', { title, owner: '', due: '', repeat: 'none', mins: 30, notes: '' });
      },
    }, h('input', { name: 'title', placeholder: 'Get it out of your head…', 'aria-label': 'New job', enterKeyHint: 'done' }), h('button', { className: 'primary' }, 'Add')),
    h('div', { className: 'card' },
      h('strong', {}, 'Who\'s carrying what'),
      h('div', { className: 'bar' }, h('i', { className: 'who-a', style: `width:${total ? split.a.mins / total * 100 : 50}%` }), h('i', { className: 'who-b', style: `width:${total ? split.b.mins / total * 100 : 50}%` })),
      h('div', { className: 'split' }, ['a', 'b'].map(p => h('small', {}, `${config().names[p]}: ${split[p].jobs} job${split[p].jobs === 1 ? '' : 's'}, ${dur(split[p].mins)}`))),
      split.unclaimed > 0 && h('small', { className: 'late' }, `${split.unclaimed} with no owner yet. Sort these together.`)),
    chips([['all', 'All'], ['mine', 'Mine'], ['theirs', `${config().names[other()]}'s`], ['unclaimed', 'Unclaimed']], ui.jobs, v => { ui.jobs = v; render(); }),
    open.length ? h('ul', { className: 'jobs' }, open.map(jobRow)) : h('p', { className: 'muted' }, 'Nothing here.'),
    done.length > 0 && h('details', {}, h('summary', {}, 'Recently done'), h('ul', { className: 'jobs' }, done.map(jobRow))),
  ];
}

const busy = fn => async e => {
  const btn = e.submitter || e.currentTarget.querySelector?.('button') || e.currentTarget;
  e.preventDefault();
  btn.disabled = true;
  try { await fn(e); } catch (err) { toast(err.message); }
  btn.disabled = false;
};

function sharingCard() {
  if (!S.cloudReady()) return h('div', { className: 'card' }, h('strong', {}, 'Sharing is not switched on yet'),
    h('p', { className: 'muted' }, 'Everything is saved on this phone only. Sharing and calendar links start working once the shared database is connected.'));
  const code = S.familyCode();
  if (!code) return h('div', { className: 'card' }, h('strong', {}, 'Share with each other'),
    h('button', { className: 'primary wide', onclick: busy(async () => { await S.createFamily(); render(); }) }, 'Start our family space'),
    h('form', { className: 'quick', onsubmit: busy(async e => { await S.joinFamily(e.target.elements.code.value); toast('Joined'); pickMe(); }) },
      h('input', { name: 'code', placeholder: 'Or paste a family link', 'aria-label': 'Family link' }), h('button', {}, 'Join')));
  const link = `${location.origin}${location.pathname}#join=${code}`;
  return h('div', { className: 'card' }, h('strong', {}, 'Sharing is on'),
    h('p', { className: 'muted' }, 'Send this link to your partner only. Anyone who has it can see and change everything. On iPhone: add Our Time to the Home Screen first, open it from there, then paste the link on the first screen.'),
    h('button', {
      className: 'primary wide', onclick: async () => {
        try { navigator.share ? await navigator.share({ title: 'Our Time', url: link }) : (await navigator.clipboard.writeText(link), toast('Link copied')); }
        catch { /* share sheet closed */ }
      },
    }, 'Send invite link'));
}

function calendarCard() {
  if (!S.cloudReady() || !S.familyCode()) return null;
  return h('div', { className: 'card' }, h('strong', {}, 'Linked calendars'),
    h('p', { className: 'muted' }, 'Read only: nothing is ever written to your work or Google calendar.'),
    S.feeds().map(f => h('div', { className: 'feed' },
      h('span', {}, `${nameOf(f.who)}: ${f.blocks.length} bookings`, h('small', {}, `updated ${new Date(f.syncedAt).toLocaleString('en-GB')}`)),
      h('button', { className: 'danger', onclick: busy(async () => { if (confirm('Unlink this calendar?')) await S.calendar({ action: 'remove', feedId: f.id.replace('busy-', '') }); }) }, 'Unlink'))),
    h('button', { onclick: busy(async () => { await S.calendar({ action: 'force' }); toast('Calendars updated'); }) }, 'Update now'),
    h('form', {
      onsubmit: busy(async e => {
        const f = e.target.elements;
        await S.calendar({ action: 'add', url: f.url.value, who: f.who.value, showTitles: f.titles.checked });
        toast('Calendar linked');
        render();
      }),
    },
      field('Secret calendar address (ends in .ics)', input('url', '', { required: true, type: 'url', autocomplete: 'off' })),
      field('Whose calendar', select('who', me(), people())),
      h('label', { className: 'check' }, h('input', { type: 'checkbox', name: 'titles', checked: true }), ' Show event names (untick to show only "Busy")'),
      h('button', { className: 'primary wide' }, 'Link calendar'),
      h('details', {}, h('summary', {}, 'Where do I find the address?'),
        h('p', {}, 'Google: on a computer, open Google Calendar → Settings → click your calendar on the left → "Integrate calendar" → copy "Secret address in iCal format".'),
        h('p', {}, 'Outlook: Settings → Calendar → Shared calendars → Publish a calendar → copy the ICS link.'),
        h('p', {}, 'Keep it private. If a work calendar has no such option, your employer has turned it off.'))));
}

function settingsView() {
  const c = config();
  return [
    h('h1', {}, 'Us'),
    sharingCard(),
    calendarCard(),
    h('form', {
      className: 'card', onsubmit: e => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        if (v.end <= v.start) return toast('The day needs to end after it starts');
        S.setMe(v.me);
        S.save('settings', { id: 'settings', ...c, names: { a: v.a.trim() || 'Me', b: v.b.trim() || 'Partner' }, day: { start: v.start, end: v.end } });
        toast('Saved');
      },
    },
      h('strong', {}, 'Names and hours'),
      h('div', { className: 'row' }, field('First person', input('a', c.names.a)), field('Second person', input('b', c.names.b))),
      field('This phone belongs to', select('me', me(), people())),
      h('div', { className: 'row' }, field('Day starts', input('start', c.day.start, { type: 'time' })), field('Day ends', input('end', c.day.end, { type: 'time' }))),
      h('button', { className: 'primary wide' }, 'Save')),
  ];
}

// ---------- shell ----------
const TABS = { today: ['☀️', 'Today', todayView], week: ['🗓️', 'Week', weekView], plan: ['✨', 'Find time', planView], jobs: ['✅', 'Jobs', jobsView], us: ['👫', 'Us', settingsView] };

function go(tab) { ui.tab = tab; render(); window.scrollTo(0, 0); }

function render() {
  if (!S.settings()) return welcome();
  $('#view').replaceChildren(...[TABS[ui.tab][2]()].flat(3).filter(Boolean));
  $('#nav').replaceChildren(...Object.entries(TABS).map(([k, [icon, label]]) =>
    h('button', { className: k === ui.tab ? 'on' : '', 'aria-current': k === ui.tab ? 'page' : null, onclick: () => go(k) }, h('span', {}, icon), label)));
  $('#add').hidden = !['today', 'week', 'jobs'].includes(ui.tab);
}

function pickMe() {
  sheet('Who are you?', [field('This phone belongs to', select('me', 'b', people()))], v => { S.setMe(v.me); render(); });
}

function welcome() {
  $('#nav').replaceChildren();
  $('#add').hidden = true;
  $('#view').replaceChildren(
    h('h1', {}, 'Our Time'),
    h('p', {}, 'Make room for exercise, each other and the family, and share the list in your heads.'),
    h('form', {
      className: 'card', onsubmit: e => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        S.setMe('a');
        S.save('settings', { id: 'settings', names: { a: v.a.trim(), b: v.b.trim() }, goals: {}, day: { start: '07:00', end: '22:00' } });
      },
    }, field('Your name', input('a', '', { required: true, autocomplete: 'given-name' })), field('Your partner\'s name', input('b', '', { required: true })),
      h('button', { className: 'primary wide' }, 'Get started')),
    S.cloudReady() && h('form', { className: 'card', onsubmit: busy(async e => { await S.joinFamily(e.target.elements.code.value); pickMe(); }) },
      field('Been sent a family link?', input('code', inviteCode || '', { placeholder: 'Paste it here', required: true })),
      h('button', { className: 'wide' }, 'Join')) || '');
}

const inviteCode = (location.hash.match(/join=([0-9a-f]{64})/i) || [])[1];
if (inviteCode) history.replaceState(null, '', location.pathname);

$('#add').addEventListener('click', () => ui.tab === 'jobs' ? editJob() : editEvent({ date: ui.tab === 'week' ? ui.week : ui.day }));

// Don't redraw underneath someone who is typing.
let stale = false;
const typing = () => $('#view').contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox';
S.subscribe(() => { if (typing()) stale = true; else render(); });
$('#view').addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) { stale = false; render(); } }, 150));
render();

async function refresh() {
  if (!S.cloudReady() || !S.familyCode()) return;
  await S.sync();
  S.calendar({ action: 'sync' }).catch(() => {});
}
if (inviteCode && S.cloudReady() && inviteCode !== S.familyCode() && confirm('Join this family space? What is on this phone now will be replaced.')) {
  S.joinFamily(inviteCode).then(pickMe).catch(e => toast(e.message));
}
refresh();
setInterval(() => { if (!document.hidden) S.sync(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
