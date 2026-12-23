// Level 1: starting out, saves, every table, the slots, poker
const top = p => p.evaluate(() => { const m = [...document.querySelectorAll('.modal-bg')].pop(); if (!m) return null; const r = m.querySelector('.modal') || m; return { text: m.innerText.replace(/\s+/g, ' ').slice(0, 200), wide: r.scrollWidth > r.clientWidth + 2 }; });
for (const phone of [true, false]) exports['a new player gets into the town ' + (phone ? '(phone)' : '(desktop)')] = async t => {
  const p = await t.open({ phone, start: false }); await p.waitForTimeout(500); await p.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent === 'New Career').click()); const seen = [];
  for (let i = 0; i < 45; i++) { await p.waitForTimeout(300); const m = await top(p); if (!m) { if (seen.length > 3) break; continue; } if (!seen.includes(m.text)) { seen.push(m.text); t.ok('box fits: ' + m.text.slice(0, 40), !m.wide); }
    await p.evaluate(() => { const m = [...document.querySelectorAll('.modal-bg')].pop(); (m.querySelector('.modal-f .btn.primary') || m.querySelector('.btn.primary') || m.querySelector('button')).click(); }); }
  t.ok('ends up in the town', await p.evaluate(() => Router.screen === 'world' && !document.querySelector('.modal-bg')), seen);
};
exports['saves keep money straight'] = async t => {
  const p = await t.open({ state: 's.bank=5000;s.day=9;' }), slot = i => p.evaluate(i => JSON.parse(localStorage.getItem(App.slotKey(i)) || 'null'), i);
  await p.evaluate(() => { App.state.venue = 'spur'; Router.openTable('bj'); }); await p.waitForTimeout(400); await p.click('.spot.main'); await p.waitForTimeout(200);
  t.ok('a chip is down', await p.evaluate(() => Router.table.totalOn() > 0)); await p.evaluate(() => App.save()); t.ok('the save counts chips not yet played', (await slot(1)).bank === 5000, (await slot(1)).bank);
  await p.evaluate(() => App.saveCopy(2)); t.ok('so does a copy', (await slot(2)).bank === 5000);
  await p.evaluate(() => { Chat.setKey('sk-test-never-in-a-save'); App.save(); }); t.ok('an API key is never in a save', !(await p.evaluate(() => [1, 2, 3].map(i => localStorage.getItem(App.slotKey(i))).join())).includes('sk-test')); await p.evaluate(() => Chat.setKey(''));
  await p.evaluate(() => { App.save(); Router.go('title'); }); await p.evaluate(() => App.deleteSlot(2)); await p.reload(); await p.waitForTimeout(400); t.ok('a deleted slot stays deleted', (await slot(2)) === null);
};
// play a table at random; the bankroll must move by exactly what the rounds say. (Achievements pay cash, so they're all given first.)
const table = game => async t => {
  const p = await t.open({ mode: 'free' }), r = await p.evaluate(async g => {
    const st = App.state, S = st.stats; for (const a of ACHIEVEMENTS) st.achievements[a.id] = 1; st.bank = 5e7; st.venue = Object.keys(VENUES)[0]; await Router.openTable(g); if (!Router.table) return null;
    const b0 = App.bank, r0 = S.returned - S.wagered, n0 = S.rounds, t0 = Date.now(); let last = '', since = Date.now(), stuck = '';
    const boxes = any => document.querySelectorAll('.modal-bg').forEach(m => { const b = m.querySelectorAll('.modal-f .btn'); if (b.length) b[any ? Math.random() * b.length | 0 : 0].click(); }), press = () => { const a = (Router.table.actions || []).filter(a => a && !a.disabled && a.btn && !a.btn.disabled && a.label !== 'Clear'); if (a.length) a[Math.random() * a.length | 0].btn.click(); };
    while (Date.now() - t0 < 7000 && S.rounds - n0 < 60) { const T = Router.table; boxes(1); for (const s of Object.values(T.spots)) if (!s.locked && !s.o.passive && !s.amount && Math.random() < .35) s.click({}); press(); await W(25); const sig = S.rounds + '|' + App.bank; if (sig !== last) { last = sig; since = Date.now(); } else if (Date.now() - since > 4000) { stuck = T.msgEl.textContent; break; } }
    const T = Router.table; for (let i = 0; i < 500 && (T.busy || (T.game.canLeave && T.game.canLeave())); i++) { boxes(); press(); await W(25); }
    Router.teardownTable(); return { rounds: S.rounds - n0, drift: +(App.bank - b0 - (S.returned - S.wagered - r0)).toFixed(2), stuck };
  }, game);
  t.ok('the table opens', !!r); if (!r) return; t.ok('rounds get played', r.rounds > 0, r); t.ok('it never gets stuck', !r.stuck, r.stuck); t.ok('the money adds up', r.drift === 0, r);
};
for (const g of ['bj', 'uth', 'ms', 'tcp', 'lir', 'war', 'bac', 'craps', 'roulette', 'c4']) exports['table: ' + g] = table(g);
exports['every game has a table test'] = async t => { const p = await t.open({ mode: 'free' }), g = await p.evaluate(() => Object.keys(GAMES)); t.ok('none missing', g.every(k => exports['table: ' + k]), g.filter(k => !exports['table: ' + k])); };
for (const v of ['spur', 'riverboat', 'palace', 'salon']) exports['slots at the ' + v + ' spin and never stick (phone)'] = async t => {
  const p = await t.open({ mode: 'free', phone: true }); { const r = await p.evaluate(async v => { App.state.venue = v; App.state.bank = 1e7; Router.go('slots', v); const s0 = App.state.slots.spins, t0 = Date.now(); let last = '', since = Date.now(), stuck = '';
    while (Date.now() - t0 < 8000) { const c = [...document.querySelectorAll('.modal-bg button, .sl-over button, .sl-over [role=button], .sl-over .pick, .sl-spin, .sl-respin, .sl-gamble')].filter(x => !x.disabled && !x.hidden && x.offsetParent && !/Leave/.test(x.textContent)); if (c.length) c[Math.random() * c.length | 0].click(); await W(40); const sig = App.state.slots.spins + document.querySelector('.sl-msg').textContent + document.querySelector('.sl-over').innerHTML.length; if (sig !== last) { last = sig; since = Date.now(); } if (Date.now() - since > 5000) { stuck = document.querySelector('.sl-msg').textContent || 'stuck'; break; } }
    return { spins: App.state.slots.spins - s0, stuck, bank: App.bank }; }, v); t.ok(v + ' spins', r.spins > 0, r); t.ok(v + ' never sticks', !r.stuck, r.stuck); t.ok(v + ' bank is a number', isFinite(r.bank)); }
};
exports['a poker tournament plays through'] = async t => {
  const p = await t.open({ state: "s.bank=1e6;s.flags.pokerRoom=true;s.chapter=4;s.ending='justice';" }), r = await p.evaluate(async () => { const key = Object.keys(Holdem.TOURNEYS).find(k => !Holdem.TOURNEYS[k].l2); Holdem.startL2(key); let last = '', since = Date.now(), moves = 0, bad = 0; const t0 = Date.now();
    while (Date.now() - t0 < 45000) { await W(15); const T = Holdem._T(), H = Holdem._H(); if (!T) return { over: 1, moves, bad }; const c = [...document.querySelectorAll('.modal-bg .modal-f .btn, .pk-ctl button, .pk-actions button, main button')].filter(x => !x.disabled && x.offsetParent && !/Leave|Talk|Chat|💬|☰|Concede/.test(x.textContent) && !x.closest('header')); if (c.length) c[Math.random() * c.length | 0].click(); const sig = (H && H.n || '') + T.log[0] + T.log.length; if (sig !== last) { last = sig; since = Date.now(); moves++; } if (Date.now() - since > 6000) return { stuck: T.log[0], moves, bad }; if (T.seats.some(x => x && (x.stack < 0 || !isFinite(x.stack)))) bad++; } return { moves, bad }; });
  t.ok('it moves along', r.moves > 5, r); t.ok('never stuck', !r.stuck, r.stuck); t.ok('no stack goes below nothing', !r.bad, r);
};
exports['changing the board mid-round never changes what it pays'] = async t => {
  const p = await t.open({ state: 's.bank=1e5;' });
  const r = await p.evaluate(async () => { const m = document.createElement('div'); document.body.append(m); Originals.screen(m, 'plinko'); await W(100); const rows = [...m.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === '16')), pr = Originals.session.play(100, true); await W(50); const locked = rows.disabled; rows.value = '8'; rows.dispatchEvent(new Event('change')); await pr; return { locked, bank: App.state.bank }; });
  t.ok('the board is locked while a ball falls', r.locked, r); t.ok('the bank stays a number', Number.isFinite(r.bank), r);
};
exports['closing the app in a tournament cashes you out'] = async t => {
  const p = await t.open({ state: "s.bank=1e5;s.flags.pokerRoom=true;s.chapter=4;" });
  const r = await p.evaluate(async () => { App.state.tourney = { name: 'Test', share: 100 }; App.save(); const s = JSON.parse(localStorage.getItem(App.slotKey(1))), b = s.bank; App.start(s, 1); return { got: App.state.bank - b, again: !!App.state.tourney }; });
  t.ok('the share is paid once', r.got === 100 && !r.again, r);
};
