// Everything is saved on the phone first, then shared through Supabase when a family code is set.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const SLOT = 'our-time-v1';
// key: the family's code. mine: the code to this person's private space, which never leaves this phone
// except in the link they make to set up another phone of their own. start: a one-time setup code.
let state = { items: {}, dirty: [], key: null, me: null, mine: null, start: null, workout: false };
try { state = { ...state, ...JSON.parse(localStorage.getItem(SLOT)) }; } catch { /* first run */ }

let onChange = () => {};
export const subscribe = fn => { onChange = fn; };
const persist = () => localStorage.setItem(SLOT, JSON.stringify(state));

export const cloudReady = () => !!(SUPABASE_URL && SUPABASE_KEY);
export const familyCode = () => state.key;
export const me = () => state.me;
export const setMe = p => { state.me = p; persist(); };
export const myCode = () => state.mine;
export const hasWorkout = () => state.workout;
export const setWorkout = on => { state.workout = on; persist(); };
export const startCode = () => state.start;
export const setStart = code => { state.start = code; persist(); };
export const list = kind => Object.values(state.items).filter(i => i.kind === kind && !i.deleted).map(i => ({ ...i.data, id: i.id }));
export const feeds = () => list('busy');
export const settings = () => state.items.settings?.data || null;

export function save(kind, data) {
  const { id = crypto.randomUUID(), ...rest } = data;
  state.items[id] = { id, kind, data: rest, updated: Date.now(), deleted: false };
  if (!state.dirty.includes(id)) state.dirty.push(id);
  persist(); onChange(); sync();
  return id;
}

export function remove(id) {
  const item = state.items[id];
  if (!item) return;
  Object.assign(item, { deleted: true, updated: Date.now() });
  if (!state.dirty.includes(id)) state.dirty.push(id);
  persist(); onChange(); sync();
}

const fail = (message, code) => Object.assign(new Error(message), { code });
async function call(path, body, signal) {
  let res, json;
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal,
    });
    const text = await res.text();
    json = text ? JSON.parse(text) : null;
  } catch (e) {
    throw e.name === 'AbortError' ? fail('Stopped', 'cancelled') : fail('Could not connect. Check your signal and try again.', 'unavailable');
  }
  if (!res.ok) throw fail(json?.error || json?.message || 'Something went wrong. Try again in a moment.', json?.code || 'error');
  return json;
}
const rpc = (name, body) => call(`/rest/v1/rpc/${name}`, body);
export const calendar = async body => {
  await call('/functions/v1/fam-calendar', { key: state.key, ...body });
  await sync();
};

let running = null, again = false;
export function sync() {
  if (!cloudReady() || !state.key) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    do {
      again = false;
      const key = state.key;
      const sending = state.dirty.map(id => state.items[id]).filter(Boolean).slice(0, 400);
      if (sending.length) {
        await rpc('fam_save', { p_key: key, p_items: sending });
        // Keep anything edited again while it was being sent.
        state.dirty = state.dirty.filter(id => !sending.some(s => s.id === id && s.updated === state.items[id].updated));
      }
      const remote = await rpc('fam_pull', { p_key: key });
      if (key !== state.key) return;
      let changed = false;
      const there = new Set(remote.map(r => r.id));
      for (const id of Object.keys(state.items)) { // long-deleted things eventually go from the database too
        if (!there.has(id) && !state.dirty.includes(id)) { changed ||= !state.items[id].deleted; delete state.items[id]; }
      }
      for (const r of remote) {
        const mine = state.items[r.id];
        if (state.dirty.includes(r.id) && mine.updated > r.updated) continue;
        if (!mine || mine.updated !== r.updated || mine.deleted !== r.deleted) { state.items[r.id] = r; changed = true; }
      }
      persist();
      if (changed) onChange();
    } while (again || state.dirty.length);
  })().catch(() => { /* offline: try again later */ }).finally(() => { running = null; });
  return running;
}

export async function createFamily(code) {
  state.key = await rpc('fam_create', { p_code: code });
  state.start = null;
  state.dirty = Object.values(state.items).filter(i => i.kind !== 'busy').map(i => i.id);
  persist(); await sync();
}

// A family link carries the family's code. A link for your own other phone also carries your private one.
export function readLink(text) {
  const find = (name, re) => (text.match(new RegExp(`\\b${name}=(${re})(?![0-9a-z])`, 'i')) || [])[1]?.toLowerCase() || null;
  return {
    key: find('join', '[0-9a-f]{64}') || (text.trim().match(/^[0-9a-f]{64}$/i) || [])[0]?.toLowerCase() || null,
    mine: find('mine', '[0-9a-f]{64}'), me: find('me', '[ab]'), start: find('start', '[0-9a-f]{32}'),
  };
}
export async function joinFamily(link) {
  if (!link.key) throw new Error('That does not look like a family link');
  const remote = await rpc('fam_pull', { p_key: link.key }); // fails on a wrong code, leaving this phone as it was
  const same = link.key === state.key;
  state = { ...state, key: link.key, start: null, mine: link.mine || (same ? state.mine : null), me: link.me || (same ? state.me : null),
    workout: !!link.mine || (same && state.workout), dirty: [], items: Object.fromEntries(remote.map(r => [r.id, r])) };
  persist(); onChange();
}

// ---------- one person's private space, for the workout log ----------
export async function openPrivate() {
  if (!state.mine) { state.mine = await rpc('fam_create_private', { p_key: state.key }); persist(); }
  const key = state.mine;
  let writes = 0;
  const write = async item => {
    writes++;
    try { await rpc('fam_save', { p_key: key, p_items: [{ kind: 'private', updated: Date.now(), ...item }] }); } finally { writes++; }
  };
  return {
    set: (id, data) => write({ id, data, deleted: false }),
    remove: id => write({ id, data: {}, deleted: true }),
    async all() {
      for (;;) {
        const at = writes;
        const rows = await rpc('fam_pull', { p_key: key });
        if (at === writes) return rows.filter(r => !r.deleted); // otherwise something was saved meanwhile: read again
      }
    },
  };
}

// Asks Claude through the family's own server function. `kind` is 'workout' or 'meals'.
export const askClaude = async (kind, prompt, signal) =>
  (await call('/functions/v1/fam-coach', { key: kind === 'workout' ? state.mine : state.key, kind, prompt }, signal)).data;
