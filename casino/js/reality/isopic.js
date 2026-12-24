/* The waking city, photographed. Every Level 2 place is also built and lit in Blender (the-meridian/art/iso.py),
   from the same camera this engine has always drawn from. A place comes as:
   - its ground and back walls, in squares, fetched as you walk towards them;
   - everything that stands on it, each cut out on its own, so you can still walk behind it;
   and people are one plaster figure in layers, dyed to each person's clothes and to the light they're standing in.
   Until a picture arrives (or if one can't), engine.js goes on painting with isoart.js, exactly as before. */
const ISOPIC = (() => {
  const V = 'c1', DIR = 'assets/iso/', places = {}; let cur = null, props = null, folk = null;
  const pic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = DIR + n + '?v=' + V; });
  const json = n => artNotes(DIR + n + '?v=' + V);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  let asked = false;
  function common() { // who and what turns up everywhere
    if (asked) return; asked = true;
    Promise.all([json('folk.json'), pic('folk.webp')]).then(([j, img]) => { folk = { j, img, cache: new Map() }; }).catch(() => {});
    Promise.all([json('props.json'), pic('props.webp')]).then(([j, img]) => { props = { j, img }; }).catch(() => {});
  }
  // coming into a place: which of its things have pictures
  function enter(name, M) {
    common(); cur = null; const p = places[name] || (places[name] = { job: json(name + '.json') });
    p.job.then(j => { if (R3.map !== M) return; const S = { name, M, j, k: 64 / j.px, chunks: {}, sheets: {}, base: j.base, at: new Map(), blocks: new Map(), strips: null, lights: new Map() };
      for (const r of j.g) S.chunks[r[0] + ',' + r[1]] = { img: null, job: null };
      for (const r of j.items) { const [sh, sx, sy, w, h, x, y, what, a, b, c] = r, it = { sh, sx, sy, w, h, x, y }; S.sheets[sh] = S.sheets[sh] || { img: null, job: null, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; const q = S.sheets[sh]; q.x0 = Math.min(q.x0, x); q.y0 = Math.min(q.y0, y); q.x1 = Math.max(q.x1, x + w * S.k); q.y1 = Math.max(q.y1, y + h * S.k);
        if (what === 'cube') { const cb = M.cubes.get(a + ',' + b); if (cb) S.blocks.set(cb.id, it); }
        else { const kind = what === 'wall' ? 'wall' : a, tx = what === 'wall' ? a : b, ty = what === 'wall' ? b : c, t = M.things.find(t => t.kind === kind && !S.at.has(t) && Math.abs(t.x - tx) < .06 && Math.abs(t.y - ty) < .06); if (t) S.at.set(t, { ...it, tx: t.x, ty: t.y }); } }
      for (const t of M.things) if (t.kind === 'wall' && (t.x <= .01 || t.y <= .01)) S.at.set(t, 'ground'); else if (t.kind === 'puddle') S.at.set(t, 'ground');
      for (const [x, y, i] of j.lights || []) { const l = M.lights.find(l => Math.abs(l.x - x) < .06 && Math.abs(l.y - y) < .06 && !S.lights.has(l)); if (l) S.lights.set(l, i); }
      S.strips = strips(M, S.blocks); cur = S;
    }).catch(() => {});
  }
  // a building is one picture; cut into upright strips half a tile wide, each as near to you as the nearest wall in it
  function strips(M, blocks) {
    const by = new Map();
    for (const c of M.cubes.values()) { if (!blocks.has(c.id)) continue; let b = by.get(c.id); if (!b) by.set(c.id, b = new Map()); const u = c.x - c.y; for (const k of [u - 1, u]) { const w = b.get(k); if (!w || c.x + c.y > w.x + w.y) b.set(k, c); } }
    const out = []; for (const [id, b] of by) for (const [k, c] of b) out.push({ id, k, c, d: c.x + c.y + 1.5, it: blocks.get(id) }); return out;
  }
  const get = (o, n) => { if (!o.img && !o.job) o.job = pic(n).then(i => { o.img = i; }).catch(() => { o.job = setTimeout(() => { o.job = null; }, 4000); }); return o.img; };
  // the ground, in the squares on the screen (and the ones just off it, so they're ready); false if any on the screen is still on its way
  function ground(ctx, cam, zoom, W, H, paint) {
    const S = cur, C = S.j.chunk, x0 = cam.x - W / 2 / zoom, y0 = cam.y - H / 2 / zoom, x1 = cam.x + W / 2 / zoom, y1 = cam.y + H / 2 / zoom, m = C * .45, see = []; let all = true;
    for (const key in S.chunks) { const [i, j] = key.split(',').map(Number), x = S.j.x + i * C, y = S.j.y + j * C, q = S.chunks[key], near = x < x1 + m && x + C > x0 - m && y < y1 + m && y + C > y0 - m;
      if (!near) { if (q.img && (x > x1 + C * 2.5 || x + C < x0 - C * 2.5 || y > y1 + C * 2.5 || y + C < y0 - C * 2.5)) { q.img = null; q.job = null; } continue; }
      const img = get(q, `${S.name}_g${i}_${j}.webp`), on = x < x1 && x + C > x0 && y < y1 && y + C > y0; if (on) { if (img) see.push([img, x, y]); else all = false; } }
    if (!all) paint();
    for (const [img, x, y] of see) ctx.drawImage(img, (x - cam.x) * zoom + W / 2, (y - cam.y) * zoom + H / 2, C * zoom + .5, C * zoom + .5);
    return all;
  }
  const inView = (it, cam, zoom, W, H, pad = 0) => { const x = (it.x - cam.x) * zoom + W / 2, y = (it.y - cam.y) * zoom + H / 2, k = cur.k * zoom; return x < W + pad && y < H + pad && x + it.w * k > -pad && y + it.h * k > -pad; };
  function sheet(it) { return get(cur.sheets[it.sh], `${cur.name}_${it.sh}.webp`); }
  // a thing that stands where it was photographed (or has been moved since)
  function item(ctx, it, cam, zoom, W, H, dx = 0, dy = 0) { const img = sheet(it); if (!img) return false; ctx.drawImage(img, it.sx, it.sy, it.w, it.h, (it.x + dx - cam.x) * zoom + W / 2, (it.y + dy - cam.y) * zoom + H / 2, it.w * cur.k * zoom, it.h * cur.k * zoom); return true; }
  function strip(ctx, s, cam, zoom, W, H) {
    const it = s.it, img = sheet(it); if (!img) return false; let a = s.k * 32, b = a + 32; const ends = [it.x, it.x + it.w * cur.k]; if (!cur.ends) cur.ends = new Map(); let e = cur.ends.get(s.id); if (!e) { e = [1e9, -1e9]; for (const q of cur.strips) if (q.id === s.id) { e[0] = Math.min(e[0], q.k); e[1] = Math.max(e[1], q.k); } cur.ends.set(s.id, e); }
    if (s.k === e[0]) a = ends[0]; if (s.k === e[1]) b = ends[1]; // cornices and awnings that hang over the corner go with it
    const u0 = (a - it.x) / cur.k, u1 = (b - it.x) / cur.k; ctx.drawImage(img, it.sx + u0, it.sy, u1 - u0, it.h, (a - cam.x) * zoom + W / 2, (it.y - cam.y) * zoom + H / 2, (b - a) * zoom + (s.k === e[1] ? 0 : .6), it.h * cur.k * zoom); return true;
  }
  /* ---------- the light on whoever's standing there ---------- */
  const rgb = {}; const hex = c => rgb[c] || (rgb[c] = [1, 3, 5].map(i => parseInt((c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c).slice(i, i + 2), 16) / 255));
  function lightAt(x, y, lamp) {
    const M = cur.M, out = !!M.info.rain, amb = 1 - (M.info.dark == null ? .55 : M.info.dark), L = out ? [.30 + amb * .28, .34 + amb * .30, .44 + amb * .36] : [.26 + amb * .74, .25 + amb * .72, .25 + amb * .70];
    for (const l of lamp ? M.lights.concat([{ x: R3.player.x, y: R3.player.y, r: lamp.r, i: lamp.i * .6, color: lamp.color }]) : M.lights) { const d = Math.hypot(l.x - x, l.y - y) / (l.r * .95); if (d >= 1 || !(l.i > 0)) continue; const k = (1 - d) * (1 - d * .4) * l.i * (out ? .95 : .55), c = hex(l.color); for (let q = 0; q < 3; q++) L[q] += k * (.3 + .7 * c[q]); }
    return L.map(v => Math.min(1.12, v));
  }
  const q8 = v => Math.min(9, Math.round(v * 8));
  /* ---------- people ---------- */
  const shade = (h, k) => { const c = hex(h); return `rgb(${c.map(v => Math.round(Math.min(1, v * k) * 255)).join(',')})`; };
  const lift = h => { if (!/^#[0-9a-f]{3,6}$/i.test(h || '')) return h; const c = hex(h); return `rgb(${c.map(v => Math.round(Math.min(255, v * 235 + 22))).join(',')})`; }; // black cloth still has folds in it
  function figure(o, view, pose, L) {
    const kit = [o.coat, o.pants, o.skin, o.hair, o.style, o.longHair, o.bun, o.bald, o.beard, o.glasses, o.shirt, o.tie, o.coatLen, o.labCoat, o.skirt, o.apron, o.hat, o.hatColor, o.hold, o.umbrella], id = view + pose + kit.join('|'), lk = L ? L.map(q8).join('') : '', full = id + '/' + lk;
    let cv = folk.cache.get(full); if (cv) return cv; const { j, img } = folk;
    if (L) { const src = figure(o, view, pose, null); cv = mk(j.w, j.h); const c = cv.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${L.map(v => Math.min(255, Math.round(q8(v) / 8 * 255))).join(',')})`; c.fillRect(0, 0, j.w, j.h); c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0);
      if (Math.max(...L) > 1.02) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,240,215,.07)'; c.fillRect(0, 0, j.w, j.h); } }
    else {
      cv = mk(j.w, j.h); const c = cv.getContext('2d'), tmp = mk(j.w, j.h), g = tmp.getContext('2d'), key = view + pose;
      const lay = (n, col, a1 = 1) => { const a = j.at[n] && j.at[n][key]; if (!a || !col) return; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, j.w, j.h); g.drawImage(img, a[0], a[1], a[2], a[3], a[4], a[5], a[2], a[3]); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(a[4], a[5], a[2], a[3]); g.globalCompositeOperation = 'destination-in'; g.drawImage(img, a[0], a[1], a[2], a[3], a[4], a[5], a[2], a[3]); c.globalAlpha = a1; c.drawImage(tmp, a[4], a[5], a[2], a[3], a[4], a[5], a[2], a[3]); c.globalAlpha = 1; };
      const coat = lift(o.coat || '#333'), H = lift(o.hair || '#2a1d14'), sk = shade(o.skin || '#c99b7a', 1.06), h = o.hold, arm = h === 'glass' || h === 'cig' || h === 'phone' ? 'up' : h === 'tray' || h === 'umbrella' || h === 'cue' ? 'out' : 'near', cn = o.labCoat || o.coatLen === 'long' ? 'coat_long' : o.coatLen === 'short' || o.skirt ? 'coat_short' : 'coat_mid';
      const near = () => { lay('arm_' + arm, coat); lay('hand_' + arm, sk); }, far = () => { lay('arm_far', coat); lay('hand_far', sk); }, back = view === 'b';
      const face = () => { lay('skin', sk); lay('mouth', shade(o.skin || '#c99b7a', .5)); lay('eyes', '#1a1412'); lay('brows', H); if (o.beard) lay('beard_' + o.beard, H, o.beard === 'stubble' ? .32 : 1); };
      const st = o.style || (o.longHair ? 'long' : o.bun ? 'bun' : o.bald ? 'bald' : 'short');
      if (back) near(); else far();
      lay('pants', o.skirt ? sk : lift(o.pants || '#222')); lay('shoes', '#2a2422'); if (o.skirt) lay('skirt', coat); lay(cn, coat); lay(cn + '_arms', coat);
      if (o.shirt || o.tie) lay('shirt', lift(o.shirt || '#ddd')); if (o.tie) lay('tie', lift(o.tie)); if (o.apron) lay('apron', lift(o.apron));
      face(); if (st !== 'bald') lay(j.at['hair_' + st] ? 'hair_' + st : 'hair_short', H); if (o.glasses) lay('glasses', '#1a1a1c');
      if (o.hat) { const hc = lift(o.hat === 'police' ? '#1a2440' : o.hat === 'chef' ? '#f2f2f2' : o.hatColor || { fedora: '#2a2622', cap: '#2a3a5a', beanie: '#6a2a2a', flatcap: '#5a5040' }[o.hat]); lay('hat_' + o.hat, hc); if (o.hat === 'fedora') lay('hat_band', '#2a1c14'); if (o.hat === 'police') lay('hat_badge', '#d9c06a'); }
      if (h === 'umbrella') lay('it_shaft', '#8a8a90'); if (h === 'cue') lay('it_cue', '#c8a070'); if (h === 'bag') lay('it_bag', '#5a3a22');
      if (back) far(); else near();
      if (h === 'tray') { lay('it_tray', '#c8c8cc'); lay('it_drinks', '#e0b860'); } if (h === 'glass') lay('it_glass', '#e0b860'); if (h === 'phone') lay('it_phone', '#9fd3ff'); if (h === 'cig') { lay('it_cig', '#f4f0e8'); lay('it_ember', '#ff8a3a'); } if (h === 'umbrella') lay('it_umbrella', lift(o.umbrella || '#1a1a1e'));
    }
    if (folk.cache.size > 420) folk.cache.clear(); folk.cache.set(full, cv); return cv;
  }
  // the same call as ISOART.person; says whether it could
  function person(ctx, sx, sy, z, o, dir, t, step, isMe, wx, wy, lamp) {
    if (!folk) return false; const { j } = folk, walk = step ? Math.sin(step) : 0, pose = o.sit ? 'sit' : Math.abs(walk) < .38 ? 'stand' : walk > 0 ? 'a' : 'b', view = o.back && !o.sit ? 'b' : 'f', k = 64 * Math.SQRT1_2 / j.pxm * z * (o.height || 1), w = j.w * k * (o.build === 'broad' ? 1.1 : o.build === 'slim' ? .94 : 1), h = j.h * k * .985;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(sx + 1.5 * z, sy, 13 * z, 5.6 * z, 0, 0, 7); ctx.fill(); if (isMe) { ctx.strokeStyle = 'rgba(232,213,160,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(sx, sy, 17 * z, 7.5 * z, 0, 0, 7); ctx.stroke(); }
    if (o.sit && o._seat !== false && !cur) return ctx.restore(), false;
    if (o.sit && o._seat && o.stool !== false && typeof ISOART !== 'undefined') ISOART.prop(ctx, 'stool', sx, sy, z, {}, t, 64, 32, 40, {}); // seated on nothing? bring a stool
    const bob = step ? Math.abs(Math.cos(step)) * 1.1 * z : Math.sin(t * 1.6) * .25 * z, right = view === 'f' ? dir >= 0 : dir < 0; ctx.translate(sx, sy - h + j.foot * j.pxm * k * .985 - bob + (o.sit ? 2 * z : 0)); if (!right) ctx.scale(-1, 1); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(figure(o, view, pose, cur ? lightAt(wx, wy, lamp) : null), -w / 2, 0, w, h); ctx.restore(); return true;
  }
  /* ---------- loose things: cars going by, whatever the story changes ---------- */
  const f2 = v => typeof v === 'number' ? String(+v.toFixed(2)) : v === true ? '1' : typeof v === 'object' ? JSON.stringify(v) : String(v), tint = new Map();
  function loose(ctx, th, sx, sy, z) {
    if (!props || !cur) return false; const { j, img } = props, o = th.o || {}, id = th.kind + (j.opts[th.kind] || []).filter(k => o[k]).map(k => `|${k}=${f2(o[k])}`).join(''), a = j.at[id]; if (!a) return false;
    const p = j.px / 64, L = lightAt(th.x, th.y).map(v => Math.min(1, v + .06)), lk = id + '/' + L.map(q8).join(''); let cv = tint.get(lk);
    if (!cv) { cv = mk(a[2] * p, a[3] * p); const c = cv.getContext('2d'); c.drawImage(img, a[0] * p, a[1] * p, a[2] * p, a[3] * p, 0, 0, cv.width, cv.height); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${L.map(v => Math.round(Math.min(8, q8(v)) / 8 * 255)).join(',')})`; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'destination-in'; c.drawImage(img, a[0] * p, a[1] * p, a[2] * p, a[3] * p, 0, 0, cv.width, cv.height); if (tint.size > 60) tint.clear(); tint.set(lk, cv); }
    ctx.drawImage(cv, sx + a[4] * z, sy + a[5] * z, a[2] * z, a[3] * z); return true;
  }
  // something still painted by hand (the cat, him): put it in the same light as everything round it
  let hand = null;
  function live(ctx, sx, sy, z, wx, wy, draw) {
    if (!cur) return draw(ctx, sx, sy); const R = 150 * z, dpr = Math.min(2, window.devicePixelRatio || 1); hand = hand || mk(8, 8); const w = Math.ceil(R * 2 * dpr), h = Math.ceil(R * 2.2 * dpr); if (hand.width !== w || hand.height !== h) { hand.width = w; hand.height = h; } const c = hand.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.save(); draw(c, R, R * 1.7); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); const L = lightAt(wx, wy); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(6,9,20,${Math.max(0, Math.min(.7, 1 - (L[0] + L[1] + L[2]) / 3)).toFixed(2)})`; c.fillRect(0, 0, w, h); ctx.drawImage(hand, sx - R, sy - R * 1.7, w / dpr, h / dpr);
  }
  // the light layer for a photographed place: it's lit already, so this is only what has changed since
  function light(ctx, dark, dctx, W, H, zoom, toScreen, t, lamp, P, low) {
    const S = cur, M = S.M, now = M.info.dark == null ? .55 : M.info.dark, extra = Math.max(0, (now - S.base) / (1 - S.base)), TW = 64;
    const spot = (c, x, y, r, stops) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [k, v] of stops) g.addColorStop(k, v); c.save(); c.translate(x, y); c.scale(1, .56); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
    const ls = M.lights.map(l => ({ l, i: l.flicker ? l.base * (1 - l.flicker * (Math.sin(t * 13 + l.x) > .7 || Math.random() < .03 ? 1 : 0)) : l.i, was: S.lights.get(l) })).filter(q => { const [x, y] = toScreen(q.l.x, q.l.y, 0), r = q.l.r * TW * zoom * .75; q.x = x; q.y = y; q.r = r; return x > -r && x < W + r && y > -r && y < H + r; }), L = lamp && lamp(), [px, py] = toScreen(P.x, P.y, 0);
    if (extra > .02) { dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H); dctx.globalAlpha = Math.min(.94, extra); dctx.fillStyle = M.info.darkColor || 'rgba(5,7,16,1)'; dctx.fillRect(0, 0, W, H); dctx.globalAlpha = 1; dctx.globalCompositeOperation = 'destination-out';
      for (const q of ls) spot(dctx, q.x, q.y, q.r, [[0, `rgba(0,0,0,${Math.min(1, Math.max(0, q.i))})`], [1, 'rgba(0,0,0,0)']]); spot(dctx, px, py, 2.6 * TW * zoom * .75, [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); if (L) spot(dctx, px, py, L.r * TW * zoom * .75, [[0, `rgba(0,0,0,${L.i})`], [.5, `rgba(0,0,0,${L.i * .7})`], [1, 'rgba(0,0,0,0)']]); ctx.drawImage(dark, 0, 0, W, H); }
    for (const q of ls) if (q.was > .05 && q.i < q.was * .97) { const k = Math.min(.82, (1 - q.i / q.was) * .8); spot(ctx, q.x, q.y, q.r * .95, [[0, `rgba(4,6,14,${k})`], [.45, `rgba(4,6,14,${k * .75})`], [1, 'rgba(4,6,14,0)']]); } // gone out, or guttering
    ctx.save();
    const rgbS = (c, k) => { const a = hex(c); return `rgba(${a.map(v => Math.round(v * 255)).join(',')},${k})`; };
    ctx.globalCompositeOperation = 'color-dodge'; spot(ctx, px, py, 2.3 * TW * zoom * .7, [[0, 'rgba(150,165,200,.16)'], [1, 'rgba(150,165,200,0)']]); if (L && extra <= .02) spot(ctx, px, py, L.r * TW * zoom * .75, [[0, rgbS(L.color, .42 * L.i)], [.5, rgbS(L.color, .26 * L.i)], [1, rgbS(L.color, 0)]]);
    if (!low) { for (const q of ls) if (q.was == null && q.i > 0) spot(ctx, q.x, q.y, q.r, [[0, rgbS(q.l.color, .5 * q.i)], [.4, rgbS(q.l.color, .28 * q.i)], [1, rgbS(q.l.color, 0)]]); // headlamps going by
      ctx.globalCompositeOperation = 'lighter'; for (const q of ls) if (q.i > 0) spot(ctx, q.x, q.y, q.r * .8, [[0, rgbS(q.l.color, .07 * q.i)], [1, rgbS(q.l.color, 0)]]); // and the wet air round every lamp
      for (const q of ls) if (q.l.lamp && q.i > .1) { const [hx, hy] = toScreen(q.l.x - .5 + .52, q.l.y, 4.05), r = 34 * zoom, g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r); g.addColorStop(0, rgbS(q.l.color, .5 * q.i)); g.addColorStop(.25, rgbS(q.l.color, .16 * q.i)); g.addColorStop(1, rgbS(q.l.color, 0)); ctx.fillStyle = g; ctx.fillRect(hx - r, hy - r, r * 2, r * 2); } }
    ctx.restore();
  }
  return { load: n => Promise.all([json(n + '.json'), pic(n + '.webp')]), lightAt: (x, y) => cur ? lightAt(x, y) : [.66, .68, .76], enter, leave() { cur = null; }, get on() { return cur && cur.M === R3.map ? cur : null; }, ground, inView, item, strip, person, loose, live, light, figure(o, view = 'f', pose = 'stand') { common(); return folk && { cv: figure(o, view, pose, null), j: folk.j }; }, common };
})();
