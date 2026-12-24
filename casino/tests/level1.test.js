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
exports['closing the app mid-round neither dodges a loss nor loses a win'] = async t => {
  const p = await t.open({ state: 's.bank=1e5;' });
  const r = await p.evaluate(async () => {
    const out = {}, rnd = Math.random, reload = () => { const s = JSON.parse(JSON.stringify(App.state)), b = s.bank; App.start(s, 1); return [Math.round((App.state.bank - b) * 100) / 100, !App.state.origOpen && !App.state.slotOpen]; };
    const live = App.state, m = document.createElement('div'); document.body.append(m);
    const go = async (game, rv, auto) => { App.start(JSON.parse(JSON.stringify(live)), 1); Originals.screen(m, game); await W(80); if (rv != null) Math.random = () => rv; Originals.session.play(100, auto); Math.random = rnd; const o = { ...App.state.origOpen }; const got = reload(); delete App.state.origOpen; Originals.unmount(); m.innerHTML = ''; await W(60); return { o, got }; };
    out.crash = await go('crash', .5, false); out.lose = await go('dice', .9999, true); out.win = await go('dice', .0001, true); out.plinko = await go('plinko', .1, true); out.mines = await go('mines', null, false);
    App.start(JSON.parse(JSON.stringify(live)), 1); Originals.screen(m, 'plinko'); await W(80); const b0 = App.state.bank; Originals.session.play(100, false); const o = { ...App.state.origOpen }; Originals.unmount(); out.leave = [App.state.bank - b0, o.pay - o.bet, !App.state.origOpen];
    App.state.slotOpen = 250; out.slot = reload(); out.twice = reload(); return out; });
  t.ok('a crash bet you close on is lost', r.crash.got[0] === -100 && r.crash.got[1], r.crash);
  const dice = [r.lose, r.win]; t.ok('dice end as they were rolled', dice.every(d => d.got[0] === Math.round((d.o.pay - d.o.bet) * 100) / 100) && dice.some(d => d.got[0] === -100) && dice.some(d => d.got[0] > 0), dice);
  t.ok('a falling ball pays its slot', Math.abs(r.plinko.got[0] - (r.plinko.o.pay - 100)) < .01, r.plinko); t.ok('an untouched Mines board costs nothing', r.mines.got[0] === 0, r.mines);
  t.ok('leaving the game settles it the same way', Math.abs(r.leave[0] - r.leave[1]) < .01 && r.leave[2], r.leave); t.ok('a slot win is paid once', r.slot[0] === 250 && r.twice[0] === 0, [r.slot, r.twice]);
};
// ---- getting about: tap to walk, the gold arrow, the map ----
const quiet = p => p.evaluate(async () => { for (let i = 0; i < 40; i++) { const m = [...document.querySelectorAll('.modal-bg')].pop(); if (!m) { await W(120); if (!document.querySelector('.modal-bg')) return; continue; } (m.querySelector('.btn.primary') || m.querySelector('button')).click(); await W(60); } });
const spot = (p, x, y) => p.evaluate(([x, y]) => { const S = World._S, r = S.cv.getBoundingClientRect(), k = r.width / S.cv.width; return [r.left + (S.cam.ox + x * S.cam.TS) * k, r.top + (S.cam.oy + y * S.cam.TS) * k]; }, [x, y]);
exports['a tap walks you there, up to people and in at doors'] = async t => {
  const p = await t.open({ phone: true, state: 's.stats.rounds=3;' }); await quiet(p); await p.waitForTimeout(300);
  await p.evaluate(() => World.enter('town', 5, 31, 'down')); await p.waitForTimeout(500);
  let [x, y] = await spot(p, 8.5, 31.5); await p.touchscreen.tap(x, y); await p.waitForTimeout(1500);
  t.ok('bare ground: you end up on it', (await p.evaluate(() => [World._S.p.x, World._S.p.y].join())) === '8,31', await p.evaluate(() => [World._S.p.x, World._S.p.y].join()));
  [x, y] = await spot(p, 9.5, 29.5); await p.touchscreen.tap(x, y); await p.waitForFunction(() => document.querySelector('.modal-bg'), null, { timeout: 5000 }).catch(() => { });
  t.ok('the phone booth: you walk up and use it', await p.evaluate(() => !!document.querySelector('.modal-bg'))); await p.evaluate(() => document.querySelectorAll('.modal-bg').forEach(m => m.remove())); await p.waitForTimeout(2700);
  [x, y] = await spot(p, 5, 26); await p.touchscreen.tap(x, y); await p.waitForFunction(() => World._S.m.id === 'r:motel', null, { timeout: 9000 }).catch(() => { });
  t.ok('a building: you go in at its door', (await p.evaluate(() => World._S.m.id)) === 'r:motel', await p.evaluate(() => World._S.m.id)); await quiet(p); await p.waitForTimeout(400);
  const door = await p.evaluate(() => { const S = World._S; return Object.keys(S.m.doors)[0].split(',').map(Number); }); [x, y] = await spot(p, door[0] + .5, door[1] + .4); await p.touchscreen.tap(x, y); await p.waitForFunction(() => World._S.m.id === 'town', null, { timeout: 6000 }).catch(() => { });
  t.ok('and out again by the mat', (await p.evaluate(() => World._S.m.id)) === 'town');
  await p.waitForTimeout(500); t.ok('sets off on a long walk', await p.evaluate(() => World.walkTo({ x: 20, y: 31 }) && !!World._S.path)); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(500); await p.keyboard.up('ArrowLeft');
  t.ok('an arrow key takes over from it', await p.evaluate(() => !World._S.path));
  const lost = await p.evaluate(async () => { const S = World._S, out = []; for (let i = 0; i < 60 && (S.busy || S.p.moving); i++) await W(60); for (const k in S.m.doors) if (!World.walkTo({ door: k })) out.push(S.m.doors[k].label); S.path = null; return out; }); t.ok('every place in town can be walked to', !lost.length, lost);
};
exports['every table, bar and way out in every casino and room can be tapped'] = async t => {
  const p = await t.open({ mode: 'free' }); await quiet(p);
  const bad = await p.evaluate(async () => { const out = []; for (const id of ['v:spur', 'v:riverboat', 'v:palace', 'v:salon', 'r:diner', 'r:store', 'r:motel', 'r:pawn', 'r:shop', 'r:grand', 'r:apts', 'r:steak', 'r:office', 'r:cellar', 'r:club']) {
    const S = World._S; for (let i = 0; i < 60 && S.m.id !== id; i++) { if (i % 20 === 0) World.enter(id); await W(50); } if (S.m.id !== id) { out.push('never got into ' + id); continue; } S.busy = false; for (const k in S.m.acts) { const [x, y] = k.split(',').map(Number), a = S.m.acts[k]; if (!World.walkTo(World.under(x + .5, y + .5))) out.push(id + ' ' + (a.label || a.table || k)); } for (const tb of S.m.tables) { World.walkTo(World.under(tb.x + 1, tb.y + .5)); if (!S.path || !S.path.end.act) out.push(id + ' table ' + tb.game); }
    for (const n of S.m.npcs) if (!n.dealer && !World.walkTo(World.under(n.x + .5, n.y + .5))) out.push(id + ' ' + (n.name || n.who || 'someone')); for (const k in S.m.doors) if (!World.walkTo({ door: k })) out.push(id + ' door'); S.path = null; } return [...new Set(out)]; });
  t.ok('nothing out of reach', !bad.length, bad);
};
exports['the gold arrow and the map point at what is next'] = async t => {
  const p = await t.open({ phone: true }); await quiet(p); const L = f => p.evaluate(f + '; (World.lead() || ["nowhere"])[0]');
  t.ok('first, a hand at the Spur', (await L('App.state.clock = 700')) === 'spur');
  t.ok('then no nagging while you build a stake', (await L('App.state.stats.rounds = 5; App.state.bank = 700')) === 'nowhere');
  t.ok('Vinnie, once you can pay him', (await L('App.state.bank = 1600')) === 'pawn');
  t.ok('not when his shop is shut', (await L('App.state.clock = 1400')) === 'nowhere');
  t.ok('a suit, for the boat', (await L('App.state.clock = 800; App.state.chapter = 1; App.state.loans[0].paidWeek = 1e6; App.state.bank = 9000')) === 'shop');
  t.ok('then the boat', (await L('App.state.items.suit = 1')) === 'riverboat');
  await p.evaluate(() => { World.enter('town', 5, 31, 'down'); }); await p.waitForTimeout(400); await p.evaluate(() => World.townMap()); await p.waitForTimeout(300);
  t.ok('the map says so', /Next: The Riverboat/.test(await p.evaluate(() => document.querySelector('.modal-bg').innerText)));
  const b = await (await p.$('.town-map')).boundingBox(); await p.touchscreen.tap(b.x + b.width * 13.5 / 56, b.y + b.height * (14 - 7) / (42 - 7)); await p.waitForFunction(() => World._S.m.id === 'r:diner', null, { timeout: 15000 }).catch(() => { });
  t.ok('tap a place on the map and you walk there', (await p.evaluate(() => World._S.m.id)) === 'r:diner', await p.evaluate(() => World._S.m.id));
  await p.evaluate(() => { World.enter('town', 5, 31, 'down'); }); await p.waitForTimeout(400); await p.evaluate(() => World.townMap()); await p.waitForTimeout(300);
  t.ok('every place has a button on a phone', (await p.evaluate(() => document.querySelectorAll('.town-go .btn').length)) === 12);
  await p.evaluate(() => [...document.querySelectorAll('.town-go .btn')].find(b => b.textContent === "Mel's Diner").click()); await p.waitForFunction(() => World._S.m.id === 'r:diner', null, { timeout: 15000 }).catch(() => { });
  t.ok('and the button walks you there', (await p.evaluate(() => World._S.m.id)) === 'r:diner', await p.evaluate(() => World._S.m.id));
};
exports['craps: one side of the line at a time'] = async t => {
  const p = await t.open({ mode: 'free' }), r = await p.evaluate(async () => {
    App.state.bank = 1e5; App.state.venue = Object.keys(VENUES)[0]; await Router.openTable('craps'); const S = Router.table.spots, out = {};
    S.pass.click({}); out.pass = S.pass.amount > 0; S.dp.click({}); out.blocked = !S.dp.amount; S.pass.clear(); S.pass.o.onChange(S.pass); S.dp.click({}); out.dp = S.dp.amount > 0; S.pass.click({}); out.blocked2 = !S.pass.amount; out.more = (S.dp.click({}), S.dp.amount); Router.teardownTable(); return out;
  });
  t.ok('pass goes down', r.pass); t.ok('and shuts don\'t pass', r.blocked); t.ok('taken off, don\'t pass opens', r.dp); t.ok('and shuts pass', r.blocked2); t.ok('you can still add to your own side', r.more > 0, r.more);
};
