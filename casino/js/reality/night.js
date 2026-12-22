/* The long night: what makes the waking city dangerous. The Barman (demon.js draws and voices him) isn't
   only what happens when the craving screams (bottle.js): once you start asking questions he walks the
   streets, and he is waiting in every dark place the story takes you.
   - He has senses. He sees you if nothing's in the way: further if you're standing in light, running or
     carrying a lit torch, hardly at all behind his back. He hears running. The chip under your bars says
     how much he knows: near, listening, seen.
   - Chased, you can break his line of sight, get into a lit public place, take a cab, or hide. Hidden, he
     searches close by: hold your breath while he's near. If he saw you climb in, he pulls you out.
   - He hates light, but it only buys you time: a lamp he stands under bursts.
   - A thrown bottle sends him to the noise.
   - The night gets later with every big piece of the case you find (not with the clock on your wall), and
     the later it is, the more streetlights are dead and the more often he walks.
   Three catches and you don't get up; a proper sleep, the circle at St Brigid's or your ring each take one
   back. If you never drank in the dream he is slower, blinder and rarer. Sober, he can't see you at all. */
const L2Night = (() => {
  const S = () => L2.state, clue = k => !!S().clues[k];
  const quiet = () => L2Bottle.quiet(), sober = () => L2Bottle.path() === 'sober';
  const rnd = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- how late it is ---------- */
  const BIG = ['delia', 'lanyard', 'cctv', 'confession', 'ledger', 'rabbit', 'drive', 'photo'];
  const HOURS = ['9:17 PM', '10:02 PM', '10:40 PM', '11:26 PM', '12:17 AM', '1:05 AM', '2:11 AM', '3:17 AM', '4:12 AM'];
  const stage = () => BIG.filter(clue).length;
  const hour = () => HOURS[stage()];
  // called when a clue is found
  const LATER = ['', 'A streetlamp on Harbour Road fizzes and goes out.', 'The buses have stopped.', 'Half the windows on Meridian Avenue are dark now.', 'Midnight has been and gone. He walks more openly now.', 'Last orders were a long time ago.', 'The city is holding its breath.', 'The dead hour. Almost nothing is lit.', 'The hour the coroner always writes down.'];
  function later() { const s = S(), n = stage(); if (n > (s.hourSaid || 0)) { s.hourSaid = n; App.save(); setTimeout(() => L2.toast(`🕰️ ${HOURS[n]}. ${LATER[n]}`), 2600); dimStreets(); } }

  /* ---------- the ground, as he sees it ---------- */
  let G = null; // which tiles he can stand on, worked out once per place
  function grid() {
    const M = R3.map; if (G && G.M === M) return G;
    const b = new Uint8Array(M.w * M.h);
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) b[y * M.w + x] = M.blocked(x, y) || !R3.free(x + .5, y + .5, .2) ? 1 : 0;
    return (G = { M, w: M.w, h: M.h, b });
  }
  const open = (x, y) => { const g = grid(); x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < g.w && y < g.h && !g.b[y * g.w + x]; };
  function nearest(x, y) { for (let r = 0; r <= 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && open(x + i, y + j)) return [Math.floor(x + i), Math.floor(y + j)]; return null; }
  // the shortest way from a to b (flood fill from b): a list of tile centres, or null
  function route(ax, ay, bx, by) {
    const g = grid(), a = nearest(ax, ay), b = nearest(bx, by); if (!a || !b) return null;
    const s = a[1] * g.w + a[0], e = b[1] * g.w + b[0], prev = new Int32Array(g.w * g.h).fill(-1), q = [e]; prev[e] = e;
    for (let i = 0; i < q.length && prev[s] < 0; i++) { const c = q[i], x = c % g.w, y = (c / g.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (!open(nx, ny) || (dx && dy && (!open(x + dx, y) || !open(x, y + dy)))) continue; const n = ny * g.w + nx; if (prev[n] < 0) { prev[n] = c; q.push(n); } } }
    if (prev[s] < 0) return null;
    const out = []; let c = s; while (c !== e) { c = prev[c]; out.push([c % g.w + .5, ((c / g.w) | 0) + .5]); } return out;
  }
  // is there anything solid between two points? (low furniture doesn't count)
  function sight(ax, ay, bx, by) { const M = R3.map, n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3); for (let i = 1; i < n; i++) { const u = i / n; if (M.blocked(Math.floor(ax + (bx - ax) * u), Math.floor(ay + (by - ay) * u))) return false; } return true; }
  const litAt = (x, y) => R3.map.lights.some(l => (l.i || 0) > .35 && Math.hypot(l.x - x, l.y - y) < l.r * .42);

  /* ---------- him ---------- */
  // states: walk (a beat, or wandering near you), look (gone to see what a noise was), chase, search, gone
  let R = null, hid = null, cool = 22, taught = false;
  const PLACES = ['garage', 'service', 'house', 'upstairs', 'corridor']; // dark places he follows you into
  const on = () => !!R && R.state !== 'gone', chasing = () => on() && R.state === 'chase';
  function spawn(x, y, o = {}) {
    if (R) drop();
    const g = L2Demon.make(); g.x = x; g.y = y; g.mode = o.chase ? 'stalk' : 'walk'; g.fade = 0;
    R = { g, state: 'walk', aware: 0, path: null, re: 0, pause: 0, life: o.life || 90, t: 0, beat: 0, lost: 0, last: [x, y], pts: [], area: R3.area, set: !!o.set, near: o.near || 11, stuck: 0, had: false };
    const me = R; R3.api.every((t, dt) => { if (R === me) step(t, dt); });
    if (o.chase) startChase();
    chip(); return R;
  }
  function drop() { if (!R) return; const g = R.g; R = null; L2Demon.remove(g); L2Demon.quiet(); document.body.classList.remove('l2-hunted'); chip(); }
  // he loses interest, goes up in smoke
  function leave(how) {
    if (!on()) return; const was = R; const chased = was.state === 'chase' || was.had;
    was.state = 'gone'; was.g.mode = 'vanish'; L2Demon.quiet(); document.body.classList.remove('l2-hunted');
    cool = rnd(70, 120) * (quiet() ? 1.8 : 1) * (L2Money.owns('medal') ? 1.4 : 1) * (1.2 - stage() * .06);
    setTimeout(() => { if (R === was) drop(); }, 900); chip();
    if (chased && how === 'lost') { App.count('l2_outran'); L2Life.lift(4, 'you lost it'); L2.toast('🍸 It stands in the rain a while with its head on one side. Then it isn\'t there. You lost it.'); Career.checkAchievements(); }
    if (how === 'door' && chased) L2.toast('🍸 Light, voices, people. It stops at the door as if there were glass in it.');
  }
  // go and see what that was
  function lure(x, y, loud = 12) {
    if (!on() || Math.hypot(R.g.x - x, R.g.y - y) > loud) return false;
    if (R.state === 'chase' && !hid && sight(R.g.x, R.g.y, R3.player.x, R3.player.y)) return false; // he can see you: a noise won't fool him
    R.state = 'look'; R.path = route(R.g.x, R.g.y, x, y); R.pause = 0; R.dwell = 3.5; R.aware = Math.max(R.aware, .35); document.body.classList.remove('l2-hunted'); chip(); return true;
  }
  function startChase() {
    if (!on()) return; if (R.state !== 'chase') { L2Demon.sting(); if (!R.had) { App.count('l2_hunted'); L2Life.lift(-4, 'it saw you'); const d = L2Bottle.state; d.hunts = (d.hunts || 0) + 1; } }
    R.state = 'chase'; R.had = true; R.g.mode = 'stalk'; R.lost = 0; R.re = 0; R.aware = 1; document.body.classList.add('l2-hunted'); chip();
    if (!L2.has('chaseTold')) { L2.set('chaseTold'); L2.toast(`👁️ It sees you. ${R3.touch ? 'Drag further, or tap 🏃, to run' : 'Hold Shift to run'}. Get out of its sight and hide, get indoors where there are people, or throw a bottle once it's lost you.`); }
  }
  function walkTo(x, y) { R.path = route(R.g.x, R.g.y, x, y); return !!(R.path && R.path.length); }
  // somewhere to wander to: never far from you, so he crosses your path rather than haunting an empty street
  function wander(near) {
    const P = R3.player; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = rnd(3.5, near), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (open(x, y) && Math.hypot(x - R.g.x, y - R.g.y) > 3 && walkTo(x, y)) return true; }
    return false;
  }
  function step(t, dt) {
    if (R.state === 'gone') { R.g.update(t, dt, 9); return; }
    if (R3.busy && !hid) return; // a conversation, a puzzle: he waits
    const P = R3.player, g = R.g; R.t += dt; R.life -= dt;
    const dx = P.x - g.x, dy = P.y - g.y, dist = Math.hypot(dx, dy) || .01;
    g.update(t, dt, dist);
    /* what he knows */
    const los = dist < 14 && sight(g.x, g.y, P.x, P.y), speed = Math.hypot(P.vx, P.vy), run = speed > 2.7, torch = L2Money.torchOn();
    const front = (g.vx || 0) * dx + (g.vy || 0) * dy >= -.2 * dist, playerLit = litAt(P.x, P.y);
    const range = (4.6 + stage() * .18 + (playerLit ? 2.2 : 0) + (torch ? 1.2 : 0) + (run ? 1.6 : 0)) * (quiet() ? .75 : 1) * (front ? 1 : .4);
    R.los = !hid && los && (dist < range || (R.state === 'chase' && dist < 13));
    if (R.state !== 'chase') {
      if (R.los) R.aware = Math.min(1, R.aware + dt * (.55 + 2.2 * (1 - dist / range))); else R.aware = Math.max(0, R.aware - dt * .22);
      if (!hid && run && dist < (R3.map.info.rain ? 6.5 : 8.5) * (quiet() ? .7 : 1) && R.state === 'walk') { R.aware = Math.max(R.aware, .4); lure(P.x, P.y, 20); }
      if (!hid && dist < 1.1) R.aware = 1;
      if (R.aware >= 1) startChase();
    }
    if (hid) hiding(dt, dist); if (!R || R.state === 'gone') return;
    /* what he does about it */
    const lit = lampNear(g, dt), lampSlow = lit ? .6 : 1, torchSlow = torch && los && dist < 4.5 && !hid ? .78 : 1;
    let sp = 0;
    if (R.state === 'chase') {
      R.lost = R.los ? 0 : R.lost + dt; if (!hid && (R.los || R.lost < 1.1)) R.last = [P.x, P.y];
      R.re -= dt; if (R.re <= 0) { R.re = .3; R.path = route(g.x, g.y, R.last[0], R.last[1]); }
      sp = Math.min(4.15, 3.35 + stage() * .09) * (quiet() ? .88 : 1) * lampSlow * torchSlow * (Math.sin(R.t * 5.5) > -.55 ? 1.12 : .55); // he lurches
      if (!hid && dist < .75) return got();
      if (R.lost > .4 && (!R.path || !R.path.length || R.lost > 6)) { startSearch(); }
    } else if (R.state === 'look' || R.state === 'search' || R.state === 'walk') {
      sp = (R.state === 'walk' ? 1.25 + stage() * .05 : 2.1) * lampSlow;
      if (!R.path || !R.path.length) {
        if (R.pause > 0) R.pause -= dt;
        else if (R.state === 'look') { if (R.dwell > 0) { R.pause = R.dwell; R.dwell = 0; } else R.state = 'walk'; }
        else if (R.state === 'search') { const n = R.pts.shift(); if (n) { walkTo(n[0], n[1]); R.pause = rnd(1, 1.9); } else { if (!R.set) return leave('lost'); R.state = 'walk'; R.had = false; App.count('l2_outran'); chip(); } }
        else { if (R.life <= 0 && !R.set) return leave('bored'); R.pause = rnd(.6, 2.4); wander(R.near); }
      }
      g.mode = R.aware > .55 ? 'stand2' : 'walk';
      if (R.aware > .55 && R.los) sp *= .25; // he stops, and turns his head
    }
    if (R.path && R.path.length && !(R.pause > 0 && R.state === 'walk')) {
      const [nx, ny] = R.path[0], ax = nx - g.x, ay = ny - g.y, d = Math.hypot(ax, ay);
      if (d < .18) R.path.shift(); else { g.vx = ax / d * sp; g.vy = ay / d * sp; const m = Math.min(1, d / Math.max(.001, sp * dt)); g.x += g.vx * dt * m; g.y += g.vy * dt * m; g.dir = ax - ay >= 0 ? 1 : -1; }
    } else if (R.state === 'chase' && !hid && R.los) { g.vx = dx / dist * sp; g.vy = dy / dist * sp; g.x += g.vx * dt; g.y += g.vy * dt; }
    /* what you hear */
    const v = Math.max(0, 1 - dist / 13) * (R.state === 'chase' ? 1 : .6); L2Demon.tick(dt, v);
    R.beat -= dt; if (R.beat <= 0 && v > .05) { R.beat = .32 + (1 - v) * .8; L2Bottle.thump(Math.max(.12, v)); }
    if ((R.chipT = (R.chipT || 0) - dt) <= 0) { R.chipT = .2; chip(dist); }
  }
  function startSearch() {
    const [lx, ly] = R.last, pts = []; const add = (r0, r1) => { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283, r = rnd(r0, r1), x = lx + Math.cos(a) * r, y = ly + Math.sin(a) * r; if (open(x, y)) return pts.push([x, y]); } };
    if (hid) pts.push([R3.player.x + rnd(-1.4, 1.4), R3.player.y + rnd(-1.4, 1.4)]); else add(1, 3);
    add(3.5, 6); add(4, 7); if (hid && Math.random() < .25 + stage() * .05) pts.splice(2, 0, [R3.player.x + rnd(-1.5, 1.5), R3.player.y + rnd(-1.5, 1.5)]);
    R.state = 'search'; R.pts = pts; R.path = null; R.pause = .3; R.aware = .3; R.g.mode = 'walk'; document.body.classList.remove('l2-hunted'); chip();
  }
  // a lamp over his head: it slows him, stutters, and bursts
  function lampNear(g, dt) {
    let near = false;
    for (const l of R3.map.lights) {
      if (!(l.i > .1) || (R3.area === 'city' && !l.lamp) || Math.hypot(l.x - g.x, l.y - g.y) > l.r * .45) continue;
      near = true; l._heat = (l._heat || 0) + dt * (R.state === 'chase' ? 1.7 : 1); if (l._heat > 1.2) l.flicker = .8;
      if (l._heat > 4.2) { l.i = l.base = 0; l.flicker = 0; l.dead = true; smash(.5); if (Math.hypot(l.x - R3.player.x, l.y - R3.player.y) < 9) L2.toast('💡 The lamp over it bursts.'); }
    }
    return near;
  }
  async function got() {
    const area = R3.area, set = R && R.set; if (hid) hid.out('got'); drop(); cool = 120 * (quiet() ? 1.6 : 1);
    await L2Bottle.caught();
    if (L2.has('done') || S().ending === 'death') return;
    if (set && R3.area === area && area !== 'garage') { const sp = R3.map.info.spawn; R3.player.x = sp[0]; R3.player.y = sp[1]; }
    if (set) setTimeout(() => { if (R3.area === area && !R) lurk(); }, 9000);
  }

  /* ---------- hiding ---------- */
  // a place to hide: only offered when there's something to hide from
  function hide(A, x, y, label, o = {}) { A.use(x, y, label, () => climbIn(label), { r: o.r || 1.4, when: () => on() && !sober() }); }
  function climbIn(label) {
    return new Promise(res => {
      const P = R3.player, saw = chasing() && R.lost < .8 && Math.hypot(R.g.x - P.x, R.g.y - P.y) < 9;
      const lungs = L2Bottle.path() || L2Bottle.state.crave < 80 ? 5.5 : 3.8;
      const air = h('i'), msg = h('p', saw ? 'It saw you.' : 'Keep still.'), hold = h('button.l2-btn.go', 'Hold your breath'), out = h('button.l2-btn', { onclick: () => hid && hid.out('out') }, 'Climb out');
      const box = h('div.l2-hide', msg, h('div.l2-air', air), h('div.l2-hb', hold, out)); document.querySelector('.l2').append(box);
      const set = v => e => { if (e) e.preventDefault(); if (hid) hid.holding = v; hold.classList.toggle('on', v); };
      hold.addEventListener('pointerdown', set(true)); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) hold.addEventListener(k, set(false)); hold.addEventListener('contextmenu', e => e.preventDefault());
      const kd = e => { if (e.key === ' ') set(true)(e); else if (e.key === 'e' || e.key === 'Escape') { e.preventDefault(); if (!e.repeat && hid && hid.t > .4) hid.out('out'); } }, ku = e => { if (e.key === ' ') set(false)(e); };
      document.addEventListener('keydown', kd, true); document.addEventListener('keyup', ku, true);
      P.hidden = true; document.body.classList.add('l2-hiding');
      hid = { saw, t: 0, breath: 1, holding: false, heard: 0, lungs, close: false, air, msg,
        out(how) { hid = null; P.hidden = false; document.body.classList.remove('l2-hiding'); document.removeEventListener('keydown', kd, true); document.removeEventListener('keyup', ku, true); box.remove(); if (how === 'out' && on()) { if (R.state === 'search' || R.state === 'look') App.count('l2_hid'); } Career.checkAchievements(); chip(); res(); } };
      const me = hid; const iv = setInterval(() => { if (hid !== me) return clearInterval(iv); if (!on()) { msg.textContent = 'It\'s gone. You can come out.'; me.close = false; me.breath = 1; air.style.width = '100%'; } if (Router.screen !== 'reality') { clearInterval(iv); me.out('gone'); } }, 300);
      chip();
    });
  }
  function hiding(dt, dist) {
    const H = hid; H.t += dt;
    if (H.saw) { R.last = [R3.player.x, R3.player.y]; if (dist < 1.3) { got(); } return; } // he watched you do it
    const close = dist < 2.7; if (close && !H.close) H.msg.textContent = 'It\'s right there. Don\'t breathe.'; if (!close && H.close) H.msg.textContent = 'It\'s moving off. Wait.'; H.close = close;
    if (H.holding && H.breath > 0) { H.breath = Math.max(0, H.breath - dt / H.lungs); if (H.breath <= 0) { H.heard += .55; H.holding = false; H.msg.textContent = 'You gasp.'; } }
    else { H.breath = Math.min(1, H.breath + dt / 4); H.heard = close ? H.heard + dt * .85 * (quiet() ? .7 : 1) : Math.max(0, H.heard - dt * .4); }
    H.air.style.width = Math.round(H.breath * 100) + '%'; H.air.parentNode.classList.toggle('bad', H.breath < .3);
    if (H.heard >= 1) { H.saw = true; H.msg.textContent = 'It heard you.'; R.state = 'chase'; R.lost = 0; R.last = [R3.player.x, R3.player.y]; R.re = 0; }
  }

  /* ---------- bottles ---------- */
  function bottle(A, x, y, label = 'An empty bottle') { let got = false; A.use(x, y, label, () => { got = true; const s = S(); s.bottles = Math.min(3, (s.bottles || 0) + 1); App.save(); chip(); L2.toast(`🍾 An empty bottle (${s.bottles} of 3). ${s.bottleTold ? '' : `Throw it (${R3.touch ? 'the 🍾 button' : 'Q'}) and it\'ll go to the noise.`}`); s.bottleTold = 1; }, { r: 1.1, when: () => !got && (S().bottles || 0) < 3 }); }
  function smash(v = 1) { if (App.state.settings.sound === false) return; try { L2Demon.crash(v); } catch (e) { } }
  function throwBottle() {
    const s = S(), P = R3.player; if (!s.bottles || R3.busy) return; s.bottles--; App.save();
    const dx = Math.sin(P.yaw || 0), dy = Math.cos(P.yaw || 0); let ex = P.x, ey = P.y; for (let d = .5; d <= 8; d += .25) { const x = P.x + dx * d, y = P.y + dy * d; if (R3.map.blocked(Math.floor(x), Math.floor(y))) break; ex = x; ey = y; }
    const sx = P.x, sy = P.y; let k = 0; const th = R3.api.add({ kind: 'fx', x: sx, y: sy, o: {}, draw(c, px, py, z) { if (k < 1) { const up = Math.sin(k * Math.PI) * 60 * z; c.save(); c.translate(px, py - 40 * z * (1 - k) - up); c.rotate(k * 14); c.fillStyle = '#3f7a4a'; c.fillRect(-2.5 * z, -7 * z, 5 * z, 12 * z); c.fillRect(-1.2 * z, -11 * z, 2.4 * z, 5 * z); c.restore(); } else { c.fillStyle = 'rgba(150,220,170,.7)'; for (let i = 0; i < 7; i++) c.fillRect(px + Math.cos(i * 2.1) * 9 * z, py + Math.sin(i * 2.1) * 4 * z, 2.4 * z, 1.4 * z); } } });
    R3.api.every((t, dt) => { if (k >= 1) return; k = Math.min(1, k + dt * 2); th.x = sx + (ex - sx) * k; th.y = sy + (ey - sy) * k; if (k >= 1) { smash(1); if (lure(ex, ey, 16)) App.count('l2_lure'); } });
    chip();
  }

  /* ---------- the chip under your bars, and your three lives ---------- */
  let btn = null;
  function chip(dist) {
    const el = document.querySelector('.l2-eye'), s = App.state && App.state.l2; if (!el || !s) return;
    const d = L2Bottle.state, lives = Math.max(0, 3 - (d.strikes || 0));
    const st = hid ? ['🫥 Hidden', 'hid'] : !on() ? ['', ''] : R.state === 'chase' ? ['👁️ It sees you', 'bad'] : R.aware > .55 ? ['👁️ It\'s looking', 'bad'] : R.state === 'look' || R.state === 'search' ? ['👂 It\'s searching', 'warn'] : dist != null && dist < 13 || R.aware > .1 ? ['🍸 It\'s near', 'warn'] : ['', ''];
    const hearts = (d.strikes || on()) && L2Bottle.path() !== 'sober' ? '♥'.repeat(lives) + '♡'.repeat(3 - lives) : '';
    el.textContent = [st[0], hearts].filter(Boolean).join('  '); el.className = 'l2-eye ' + st[1];
    const host = document.querySelector('.r3'); if (!host) return;
    if (!btn || !btn.isConnected) { btn = h('button.r3-throw', { 'aria-label': 'Throw a bottle', onclick: throwBottle }); host.append(btn); }
    btn.textContent = '🍾' + (s.bottles > 1 ? s.bottles : ''); btn.classList.toggle('on', !!(s.bottles && on()));
  }
  window.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'q' && !e.repeat && !e.ctrlKey && !e.metaKey && typeof Router !== 'undefined' && Router.screen === 'reality' && !document.querySelector('.l2-over, .modal-bg') && on()) throwBottle(); });

  /* ---------- where and when he walks ---------- */
  const calm = () => L2.has('done') || sober() || !!S().ending;
  // once a second, from the bottle's clock
  function tick() {
    if (calm()) { if (on()) leave('sober'); return; }
    if (R3.area !== 'city' || !L2.has('boxDone') || R || R3.busy) return;
    if ((cool -= 1) > 0) return;
    const P = R3.player; let at = null;
    for (let i = 0; i < 80 && !at; i++) { const a = Math.random() * 6.283, r = rnd(12, 18), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (open(x, y) && !litAt(x, y) && (i > 50 || !sight(x, y, P.x, P.y))) at = [x, y]; }
    if (!at) { cool = 5; return; }
    spawn(at[0], at[1], { life: rnd(60, 95) });
    if (!L2.has('walkTold')) teach();
  }
  async function teach() {
    L2.set('walkTold');
    await L2.ui.say([{ who: 'narr', text: 'Down the road a streetlamp stutters. Under it, for a second, somebody is standing: too tall, in a white jacket, with a towel over one arm.' }, { who: 'narr', text: 'He isn\'t looking at you. He\'s just walking. Working his way along the street, looking in doorways, like a man at closing time.' }]);
    L2.toast('🍸 It hasn\'t seen you. Walk, don\'t run: it hears running. Stay out of the light and behind its back, and hide if it comes close (📓 The bottle has the rules).');
  }
  // the dark places the story takes you: he's already in there
  function lurk(delay) {
    if (calm() || R) return; const info = R3.map.info, P = R3.player; let at = null, far = -1;
    if (info.lurk) at = pickOne(info.lurk.filter(q => Math.hypot(q[0] - P.x, q[1] - P.y) > 7).concat([info.lurk[0]]));
    else for (let i = 0; i < 60; i++) { const x = rnd(1, R3.map.w - 1), y = rnd(1, R3.map.h - 1), d = Math.hypot(x - P.x, y - P.y); if (open(x, y) && d > far && !sight(x, y, P.x, P.y)) { far = d; at = [x, y]; } }
    if (at) spawn(at[0], at[1], { set: true, near: info.near || 11, life: 1e9 });
  }
  // the streetlights go out as the night goes on, one here and one there, the same ones each time
  function dimStreets() { if (R3.area !== 'city' || !R3.map) return; const L = R3.map.lights.filter(l => l.lamp), n = Math.min(L.length * .6, L.length * stage() * .08); L.map((l, i) => [((i * 37 + 11) % 101), l]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(n)).forEach(([, l]) => { l.i = l.base = 0; l.dead = true; }); if (R3.map.info.dark) R3.map.info.dark = Math.min(.8, .62 + stage() * .018); }
  // called by the engine whenever a place is built
  function enter(area) {
    const was = R; R = null; G = null; if (hid) hid.out('gone');
    if (was) { L2Demon.quiet(); document.body.classList.remove('l2-hunted'); }
    if (!App.state || !App.state.l2) return;
    dimStreets(); chip();
    const chased = was && (was.state === 'chase' || was.state === 'search');
    if (chased && !calm() && PLACES.includes(area) && !R3.map.info.safe) { // no lights, no people: he comes in after you
      const at = [R3.player.x, R3.player.y]; L2.toast('🍸 The door opens again behind you.');
      const M = R3.map; setTimeout(() => { if (R3.map === M && !R && !calm()) spawn(at[0], at[1], { chase: true, set: !!M.info.lurk, life: 60 }); }, 2600);
    } else if (chased && area !== 'city') { App.count('l2_outran'); L2.toast('🍸 Light, voices, people. It stops at the door as if there were glass in it.'); cool = rnd(12, 40); }
    else if (chased) cool = rnd(8, 22); // out into the street: he won't be long
    else if (R3.map.info.lurk && !R3.map.info.safe) { const M = R3.map; setTimeout(() => { if (R3.map === M && !R) lurk(); }, 5000); }
  }

  /* ---------- the notebook ---------- */
  function rules() {
    return h('div.l2-clue', h('b', '🍸 The Barman'), h('p', sober() ? 'He\'s still out there some nights. He can\'t see you any more.' : 'He walks the city after dark, and the later it gets the more he walks. He sees you from further off if you\'re in the light, running, or carrying a lit torch, and hardly at all from behind. He hears running.'),
      sober() ? null : h('p', 'If he sees you: break his line of sight and hide, or get in somewhere with lights and people (the Low Tide, Rosie\'s, the Kwik Mart, the casino, the chapel), or pay for a cab. Dark places are no good: he comes in after you. Hold your breath while he\'s close. Light slows him, until the lamp bursts. A thrown bottle sends him to the noise.'),
      sober() ? null : h('p', `He can catch you three times (${'♥'.repeat(Math.max(0, 3 - (L2Bottle.state.strikes || 0)))}${'♡'.repeat(Math.min(3, L2Bottle.state.strikes || 0))}). A proper sleep in a real bed, the circle at St Brigid's and your wedding ring each win one back.`));
  }
  // win one back
  function heal(why) { const d = L2Bottle.state; if (!d.strikes) return false; d.strikes--; App.save(); chip(); L2.toast(`♥ ${why}`); return true; }

  return { stage, hour, later, spawn, leave, drop, lure, lurk, hide, bottle, smash, tick, enter, chip, rules, heal, route, throwBottle, startChase, get on() { return on(); }, get chasing() { return chasing(); }, get hidden() { return !!hid; }, get him() { return R; }, get HOURS() { return HOURS; } };
})();
