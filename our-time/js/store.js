// Everything is saved on the phone first, then shared through Supabase when a family code is set.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const SLOT = 'our-time-v1';
let state = { items: {}, dirty: [], key: null, me: null };
try { state = { ...state, ...JSON.parse(localStorage.getItem(SLOT)) }; } catch { /* first run */ }

let onChange = () => {};
export const subscribe = fn => { onChange = fn; };
const persist = () => localStorage.setItem(SLOT, JSON.stringify(state));

export const cloudReady = () => !!(SUPABASE_URL && SUPABASE_KEY);
export const familyCode = () => state.key;
export const me = () => state.me;
export const setMe = p => { state.me = p; persist(); };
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

async function call(path, body) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(json?.error || json?.message || 'Could not connect');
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

export async function createFamily() {
  state.key = await rpc('fam_create', {});
  state.dirty = Object.values(state.items).filter(i => i.kind !== 'busy').map(i => i.id);
  persist(); await sync();
}

export async function joinFamily(input) {
  const key = (input.match(/[0-9a-f]{64}/i) || [])[0]?.toLowerCase();
  if (!key) throw new Error('That does not look like a family link');
  const remote = await rpc('fam_pull', { p_key: key }); // fails on a wrong code, leaving this phone as it was
  state = { ...state, key, dirty: [], items: Object.fromEntries(remote.map(r => [r.id, r])) };
  persist(); onChange();
}
