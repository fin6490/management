/* Level 3's movement and light: everything in the bedsit that isn't furniture.
   - Your hands. First-person arms in the dressing gown's sleeves: they swing when you walk, tremble when
     the drink runs down, reach for what you use, and really do the things the words say (open the fridge,
     crack a can and drink it, hold a mug, take two pills, work the remote). They look like your hands. The
     mirror doesn't see them; it goes on showing what it shows.
   - The camera. Weight when you start and stop, a lean in towards whatever you're looking at closely.
   - The room. Dust in the bulb's light, a moth, rain on the window, headlights sweeping the ceiling, the
     bookmaker's sign buzzing, empties that fall and roll.
   - The picture. Metal and glass reflect the real room; a soft bloom, grain and a slight split of colour
     that gets worse with the shakes. Off on low graphics, and it turns itself off on a slow device.
   bedsit.js builds the room and calls attach() once, frame() every frame and draw() to put it on screen. */
const L3FX = (() => {
  let G = null, F = null; // the running room; everything here that belongs to it
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .8, ...o });
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };

  /* ---------- the hands ---------- */
  // a skin over a row of ovals: [z, half width, half height, y]
  function loft(rings) {
    const n = 24, pos = [], idx = []; rings.forEach(([z, w, hh, y]) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), e = .78; pos.push(Math.sign(c) * Math.pow(Math.abs(c), e) * w, y + Math.sign(q) * Math.pow(Math.abs(q), e) * hh, z); } });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
    const e = (rings.length - 1) * n; for (let i = 1; i < n - 1; i++) idx.push(e, e + i + 1, e + i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // a hand lies along -z, palm down, thumb towards the middle; k is 1 for the right, -1 for the left
  function hand(k, skin, nail, sleeve) {
    const g = new THREE.Group(), put = (geo, mat, x, y, z, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; };
    const seg = (r0, r1, len, par) => { const m = put(new THREE.CylinderGeometry(r1, r0, len, 16), skin, 0, 0, -len / 2, par); m.rotation.x = -Math.PI / 2; put(new THREE.SphereGeometry(r1 * 1.02, 16, 12), skin, 0, 0, -len, par); return m; };
    put(loft([[.13, .031, .025, 0], [.05, .029, .022, 0], [.015, .029, .0195, 0], [-.012, .034, .0185, .001], [-.04, .0405, .0175, .002], [-.07, .042, .016, .003], [-.092, .0405, .0135, .003], [-.103, .036, .0085, .002], [-.107, .024, .003, .001]]), skin, 0, 0, 0); // forearm, wrist and palm in one skin
    put(new THREE.SphereGeometry(.02, 18, 14), skin, -k * .024, -.006, -.036).scale.set(.95, .78, 1.6); // the ball of the thumb
    put(new THREE.SphereGeometry(.016, 16, 12), skin, k * .022, -.007, -.04).scale.set(.9, .7, 1.9); // and the heel of the hand
    const fingers = [];
    for (let f = 0; f < 4; f++) {
      const L = [.036, .041, .038, .029][f], r = [.0092, .0095, .009, .0078][f], j = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
      j[0].position.set(-k * (.031 - f * .0205), .002, -.094 + Math.abs(f - 1.3) * .004); j[0].rotation.y = -k * (f - 1.4) * -.05; g.add(j[0]);
      put(new THREE.SphereGeometry(r * 1.18, 16, 12), skin, 0, .002, 0, j[0]);
      seg(r * 1.06, r * .98, L, j[0]); j[1].position.z = -L; j[0].add(j[1]); seg(r * .98, r * .9, L * .72, j[1]); j[2].position.z = -L * .72; j[1].add(j[2]); seg(r * .9, r * .78, L * .5, j[2]);
      const n = put(new THREE.SphereGeometry(r * .62, 8, 6), nail, 0, r * .55, -L * .42, j[2]); n.scale.set(1, .35, 1.35); fingers.push(j);
    }
    const th = [new THREE.Group(), new THREE.Group()]; th[0].position.set(-k * .036, -.004, -.03); g.add(th[0]); seg(.0115, .0105, .036, th[0]); th[1].position.z = -.036; th[0].add(th[1]); seg(.0105, .0085, .027, th[1]);
    const tn = put(new THREE.SphereGeometry(.007, 8, 6), nail, 0, .006, -.022, th[1]); tn.scale.set(1, .35, 1.3);
    // the sleeve: wide, worn, with a turned-back cuff
    const sl = put(new THREE.CylinderGeometry(.05, .072, .42, 18, 4, true), sleeve, 0, -.004, .27); sl.rotation.x = -Math.PI / 2; { const p = sl.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + Math.sin(a * 5 + p.getY(i) * 26) * .045; p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } sl.geometry.computeVertexNormals(); }
    const cuff = put(new THREE.TorusGeometry(.05, .011, 8, 22), sleeve, 0, -.004, .068); cuff.scale.z = 2;
    const grip = new THREE.Group(); grip.position.set(-k * .004, -.047, -.072); g.add(grip); // what's held in it
    return { g, fingers, th, grip, k, now: { p: [k * .26, -.6, -.3], r: [.3, 0, -k * .5], c: .4, o: .3 }, v: { p: [0, 0, 0], r: [0, 0, 0], c: 0, o: 0 } };
  }
  // the sculpted pair (the-meridian/art/hands.py), hung on the same joints. rest: how the fingers lay while it was being made
  function wear(set) {
    if (!F) return;
    for (const H of [F.R, F.L]) {
      const k = H.k, parts = set.side(k), old = []; H.g.traverse(o => { if (o.isMesh) { let p = o; while (p && p !== H.grip) p = p.parent; if (!p) old.push(o); } }); for (const o of old) o.visible = false;
      const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Q = (v, a) => new THREE.Quaternion().setFromAxisAngle(v, a), one = new THREE.Vector3(1, 1, 1), bones = [H.g], inv = [new THREE.Matrix4()];
      const chain = (js, qs) => { const M = new THREE.Matrix4(); js.forEach((j, i) => { M.multiply(new THREE.Matrix4().compose(j.position, qs[i], one)); bones.push(j); inv.push(M.clone().invert()); }); };
      H.fingers.forEach((j, f) => chain(j, [Q(Y, -k * .075 * (f - 1.4)).multiply(Q(X, -.10)), Q(X, -.16), Q(X, -.10)])); chain(H.th, [Q(X, -.15).multiply(Q(Y, k * .7)), Q(X, -.1)]);
      const skin = set.mat(.55); skin.color = F.skin.color; const h = new THREE.SkinnedMesh(parts.hand, skin), sl = new THREE.Mesh(parts.sleeve, set.mat(.96)); H.g.add(h, sl); h.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
      for (const o of [h, sl]) { o.layers.set(2); o.frustumCulled = false; o.castShadow = false; }
    }
  }
  // p: where the wrist is, r: how it's turned, c: how far the fingers curl, o: the thumb
  const POSE = {
    down: { p: [.27, -.52, -.3], r: [.5, .1, -.6], c: .45, o: .3 }, walk: { p: [.25, -.335, -.33], r: [.45, .12, -1.0], c: .55, o: .3 },
    reach: { p: [.1, -.16, -.4], r: [.3, .2, -.35], c: .12, o: .1 }, push: { p: [.06, -.1, -.46], r: [.55, .1, -.15], c: .05, o: 0 },
    hold: { p: [.15, -.2, -.36], r: [.25, .45, -1.42], c: .74, o: 1 }, open: { p: [.1, -.15, -.33], r: [.35, .5, -1.42], c: .74, o: 1 },
    drink: { p: [.085, -.115, -.2], r: [1.3, .5, -1.42], c: .74, o: 1 }, crush: { p: [.15, -.18, -.34], r: [.1, .5, -1.3], c: 1.0, o: 1.15 },
    palm: { p: [.08, -.17, -.34], r: [.35, .35, -2.75], c: .32, o: .25 }, mouth: { p: [.045, -.12, -.19], r: [1.1, .3, -2.6], c: .5, o: .3 },
    remote: { p: [.15, -.15, -.38], r: [.15, .15, -.9], c: .72, o: .75 }, mug: { both: 1, p: [.1, -.17, -.34], r: [.3, .6, -1.42], c: .66, o: .95 }, sip: { both: 1, p: [.09, -.145, -.225], r: [1.0, .55, -1.42], c: .66, o: .95 },
    page: { both: 0.95, p: [.115, -.2, -.35], r: [.55, .3, -1.05], c: .5, o: .75 }, type: { both: 0.92, p: [.095, -.235, -.36], r: [.12, .12, -.1], c: .38, o: .12 }, floor: { p: [.14, -.12, -.34], r: [.2, .3, -.2], c: .25, o: .1 },
    shaky: { both: 0.95, p: [.14, -.21, -.38], r: [.45, .35, -2.3], c: .42, o: .25 },
  };
  function move(H, to, dt, stiff) { // a damped spring on every number, so a change of mind mid-reach still looks like one arm
    const k = stiff || 90, d = 2 * Math.sqrt(k) * .92, N = H.now, V = H.v, s = H.k;
    const go = (cur, vel, i, target) => { vel[i] += ((target - cur[i]) * k - vel[i] * d) * dt; cur[i] += vel[i] * dt; };
    go(N.p, V.p, 0, to.p[0] * s * (to.both || F.narrow)); go(N.p, V.p, 1, to.p[1]); go(N.p, V.p, 2, to.p[2]); go(N.r, V.r, 0, to.r[0]); go(N.r, V.r, 1, to.r[1] * s); go(N.r, V.r, 2, to.r[2] * s);
    go(N, V, 'c', to.c); go(N, V, 'o', to.o);
    H.g.position.set(...N.p); H.g.rotation.set(...N.r);
  }
  function shapeHand(H, t, shake) {
    const N = H.now; H.fingers.forEach((j, f) => { const c = N.c + Math.sin(t * 1.1 + f) * .015 + Math.sin(t * 31 + f * 2.1) * shake * .05; j[0].rotation.x = -c * 1.15; j[1].rotation.x = -c * 1.35; j[2].rotation.x = -c * .9; });
    H.th[0].rotation.set(-.15 - N.o * 1.3, H.k * .7 * (1 - N.o), 0); H.th[1].rotation.x = N.o * .5 - .1;
  }

  /* ---------- things to hold ---------- */
  function props() {
    const metal = c => std({ color: c, metalness: .75, roughness: .28 }), P = {}, G0 = () => new THREE.Group();
    { const g = G0(), b = new THREE.Mesh(new THREE.CylinderGeometry(.033, .033, .112, 20), metal(0xc0392b)); b.rotation.z = Math.PI / 2; g.add(b); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(s > 0 ? .033 : .028, s > 0 ? .028 : .033, .008, 20), std({ color: 0x8e9296, metalness: .35, roughness: .55 })); l.rotation.z = Math.PI / 2; l.position.x = s * .06; g.add(l); }
      const band = new THREE.Mesh(new THREE.CylinderGeometry(.0333, .0333, .03, 20, 1, true), std({ color: 0xf0e4c0, roughness: .4, metalness: .3 })); band.rotation.z = Math.PI / 2; g.add(band); P.can = g; g.userData.body = b;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(.0095, 16), std({ color: 0x0c0a08, roughness: 1, side: THREE.DoubleSide })), tab = new THREE.Mesh(new THREE.TorusGeometry(.007, .0022, 6, 14), metal(0xb0b4b8)); hole.rotation.y = tab.rotation.y = Math.PI / 2; hole.position.set(-.0648, 0, .013); hole.scale.y = 1.25; tab.position.set(-.0665, 0, -.006); g.add(hole, tab); }
    { const g = G0(), mM = std({ color: 0xe8e0d0, roughness: .35, side: THREE.DoubleSide }), b = new THREE.Mesh(new THREE.CylinderGeometry(.038, .034, .09, 22, 1, true), mM); b.rotation.z = Math.PI / 2; g.add(b); const base = new THREE.Mesh(new THREE.CircleGeometry(.036, 20), mM); base.rotation.y = Math.PI / 2; base.position.x = .045; g.add(base);
      const tea = new THREE.Mesh(new THREE.CircleGeometry(.036, 20), std({ color: 0x4a2412, roughness: .15, side: THREE.DoubleSide })); tea.rotation.y = Math.PI / 2; tea.position.x = -.034; g.add(tea); const hd = new THREE.Mesh(new THREE.TorusGeometry(.022, .005, 8, 18), mM); hd.position.set(.004, -.04, .012); g.add(hd); P.mug = g; }
    { const g = G0(); for (const [x, z] of [[-.008, 0], [.01, .012]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0055, .0055, .004, 12), std({ color: 0xf6f6f2, roughness: .5 })); m.position.set(x, .026, z - .002); g.add(m); } P.pills = g; }
    { const g = G0(), b = new THREE.Mesh(new THREE.BoxGeometry(.042, .016, .15), std({ color: 0x17171a, roughness: .5 })); b.position.z = -.03; g.add(b); for (let i = 0; i < 9; i++) { const n = new THREE.Mesh(new THREE.BoxGeometry(.007, .003, .007), std({ color: i ? 0x6a6a70 : 0xc0392b })); n.position.set(-.012 + (i % 3) * .012, .0095, -.09 + Math.floor(i / 3) * .016); g.add(n); } g.position.y = .012; P.remote = g; }
    { const g = G0(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.07, .009, .145), std({ color: 0x121216, roughness: .35 }))); const s = new THREE.Mesh(new THREE.PlaneGeometry(.063, .134), new THREE.MeshBasicMaterial({ color: 0x9cc4dc })); s.rotation.x = -Math.PI / 2; s.position.y = .005; g.add(s); g.position.set(0, .03, -.03); g.rotation.set(.5, 0, .95); P.phone = g; }
    { const t = canvas(256, 340, (c, w, h) => { c.fillStyle = '#f2ede0'; c.fillRect(0, 0, w, h); c.fillStyle = '#a8201a'; c.font = 'bold 30px Arial'; c.fillText('FINAL DEMAND', 18, 52); c.fillStyle = '#444'; for (let i = 0; i < 11; i++) c.fillRect(18, 84 + i * 18, 130 + (i * 53) % 90, 5); c.font = 'bold 22px Arial'; c.fillText('£143,000.00', 18, 312); }); t.encoding = THREE.sRGBEncoding;
      const geo = new THREE.PlaneGeometry(.17, .23, 6, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getY(i) * 14) * .006); const m = new THREE.Mesh(geo, std({ map: t, side: THREE.DoubleSide, roughness: .95 })), g = G0(); m.rotation.set(-.3, .06, .03); g.add(m); P.page = g; }
    return P;
  }
  const show = name => { for (const k in F.props) F.props[k].visible = k === name; };

  /* ---------- playing something out ---------- */
  // steps: [ms, { R, L, cam: {p pitch, r roll, y down}, prop, fn }]; the room waits while it runs
  async function play(steps) {
    if (!G || !F) return; const g = G; if (F.playing) return; F.playing = true; g.busy++;
    for (const [ms, s] of steps) { if (G !== g) return; if ('R' in s) F.R.to = s.R; if ('L' in s) F.L.to = s.L; if (s.cam) F.cam = s.cam; if ('prop' in s) show(s.prop); if (s.fn) s.fn(); await wait(ms); }
    if (G !== g) return; F.R.to = F.L.to = null; F.cam = null; F.playing = false; g.busy = Math.max(0, g.busy - 1); setTimeout(() => { if (G === g && !F.playing) show(null); }, 260);
  }
  // your phone, held up while somebody's on it
  function phone(on) { if (!F || F.playing) return; clearTimeout(F.reachT); F.R.to = on ? 'remote' : null; if (on) show('phone'); else setTimeout(() => { if (F && !F.playing && F.R.to !== 'remote') F.props.phone.visible = false; }, 260); }
  // a hand up towards whatever you've just used; doesn't hold anything up
  function reach(pose = 'reach', ms = 520) { if (!F || F.playing || G.cut) return; F.R.to = pose; clearTimeout(F.reachT); F.reachT = setTimeout(() => { if (F && !F.playing && F.R.to === pose) F.R.to = null; }, ms); }
  // lean in to look at something: a point in the room, and how much of the way to go (null: back again)
  function peer(at, k = .45) { if (!F) return; if (at) { F.at = at; F.atK = k; } else F.atK = 0; }
  const CANS = [0xc0392b, 0x2a62c9, 0xd8d8d8, 0x2a7a3a];

  const drink = () => { const col = CANS[Math.floor(Math.random() * 4)]; F && F.props.can.userData.body.material.color.set(col); return play([
    [380, { R: 'reach' }], [420, { R: 'hold', prop: 'can' }], [420, { R: 'open', L: 'open2', fn: () => setTimeout(() => SFX.can && SFX.can(), 230) }], [260, { L: null }],
    [520, { R: 'drink', cam: { p: .2, y: 0 } }], [1050, { cam: { p: .42, y: 0 }, fn: () => SFX.gulp && SFX.gulp() }], [420, { R: 'hold', cam: { p: 0 } }], [240, { R: 'crush', fn: () => SFX.crush && SFX.crush() }], [200, { R: 'reach', fn: () => { show(null); toss(col); } }]]); };
  const tea = () => play([[420, { R: 'mug', L: 'mug', prop: 'mug', cam: { p: -.1 } }], [900, {}], [650, { R: 'sip', L: 'sip', cam: { p: .1 } }], [500, { R: 'mug', L: 'mug', cam: { p: -.06 } }], [350, { R: null, L: null, cam: null }]]);
  const pills = () => play([[520, { R: 'palm', prop: 'pills', cam: { p: -.2 } }], [380, {}], [420, { R: 'mouth', cam: { p: .34 } }], [420, { prop: null }], [260, { R: null, cam: null }]]);
  const remote = () => play([[380, { R: 'remote', prop: 'remote' }], [160, { fn: () => { if (F) F.R.v.p[2] -= .5; } }], [260, { R: null }]]);
  const page = () => { if (!F) return; F.R.to = 'page'; F.L.to = 'page'; show('page'); }; // held until put()
  const put = () => { if (!F) return; F.R.to = F.L.to = null; F.cam = null; setTimeout(() => { if (F && !F.R.to) show(null); }, 260); };
  const typing = v => { if (F) { F.R.to = F.L.to = v ? 'type' : null; F.typing = v; } };

  // an empty, crushed and dropped: it falls, bounces, rolls, and stays where it stops
  function toss(col) {
    if (!G) return; const m = new THREE.Mesh(new THREE.CylinderGeometry(.031, .033, .075, 12), std({ color: col, metalness: .7, roughness: .3 })), a = G.yaw + rnd(-1.1, 1.1), v = rnd(.5, 1.1); m.scale.x = .7;
    m.position.set(G.x - Math.sin(G.yaw) * .3, G.eye - .5, G.z - Math.cos(G.yaw) * .3); m.rotation.set(rnd(0, 3), rnd(0, 3), Math.PI / 2); G.scene.add(m); G.mess.push(m);
    F.empties.push({ m, vx: -Math.sin(a) * v, vy: .6, vz: -Math.cos(a) * v, spin: rnd(5, 12), n: 0 }); while (F.empties.length > 14) G.scene.remove(F.empties.shift().m);
  }
  function stepEmpties(dt) {
    for (const e of F.empties) { if (e.rest) continue; const m = e.m; e.vy -= 9.8 * dt; m.position.y += e.vy * dt; const nx = m.position.x + e.vx * dt, nz = m.position.z + e.vz * dt;
      if (F.o.solidAt(nx, m.position.z)) { e.vx *= -.4; } else m.position.x = nx; if (F.o.solidAt(m.position.x, nz)) { e.vz *= -.4; } else m.position.z = nz;
      m.rotation.x += e.spin * dt; if (m.position.y < .032) { m.position.y = .032; m.rotation.z = Math.PI / 2; if (Math.abs(e.vy) > .5 && e.n < 4) { SFX.tink && SFX.tink(Math.min(1, Math.abs(e.vy) / 4)); } e.vy = Math.abs(e.vy) > .5 ? -e.vy * .34 : 0; e.vx *= .72; e.vz *= .72; e.spin *= .6; e.n++; if (Math.hypot(e.vx, e.vz) < .05 && !e.vy) e.rest = 1; } }
  }

  /* ---------- the air in the room ---------- */
  function air(low) {
    const sc = G.scene, dot = canvas(32, 32, c => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
    const n = low ? 0 : 130, pos = new Float32Array(n * 3); F.dust = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.7; pos.set([3 + Math.cos(a) * r, rnd(.5, 2.35), 2.2 + Math.sin(a) * r], i * 3); F.dust.push([rnd(-.02, .02), rnd(-.012, .008), rnd(-.02, .02), Math.random() * 6]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    F.dustP = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: .012, color: 0xffdca8, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(F.dustP);
    // the moth: it can't leave the bulb alone either
    const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.quadraticCurveTo(.022, .016, .026, .002); wing.quadraticCurveTo(.02, -.016, 0, -.008); const wm = std({ color: 0xb8a684, roughness: 1, side: THREE.DoubleSide });
    const moth = new THREE.Group(), wg = new THREE.ShapeGeometry(wing); F.wings = [1, -1].map(k => { const h = new THREE.Group(), m = new THREE.Mesh(wg, wm); m.rotation.x = -Math.PI / 2; h.scale.x = k; h.add(m); moth.add(h); return h; }); const bd = new THREE.Mesh(new THREE.SphereGeometry(.004, 6, 5), wm); bd.scale.z = 3; moth.add(bd); sc.add(moth); F.moth = moth;
    // rain running down the outside of the glass
    const rain = canvas(256, 256, (c, w, h) => { for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = Math.random() * h, l = 20 + Math.random() * 90, gr = c.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(190,210,240,0)'); gr.addColorStop(1, 'rgba(210,225,250,.75)'); c.fillStyle = gr; for (const o of [0, -h]) { c.save(); c.translate(0, o); c.fillStyle = gr; c.fillRect(x, y, 1.6, l); c.beginPath(); c.arc(x + .8, y + l, 2, 0, 7); c.fill(); c.restore(); } } });
    rain.wrapS = rain.wrapT = THREE.RepeatWrapping; F.rainT = rain; F.rain = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ map: rain, transparent: true, opacity: .55, depthWrite: false })); F.rain.rotation.y = Math.PI / 2; F.rain.position.set(.02, 1.55, 3.3); sc.add(F.rain);
    // headlights through the blind: bars of light that slide across the ceiling as a car goes by
    const bars = canvas(256, 256, (c, w, h) => { for (let i = 0; i < 9; i++) { const x = 14 + i * 27, gr = c.createLinearGradient(x, 0, x + 17, 0); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(.5, 'rgba(255,240,210,.8)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = gr; c.fillRect(x, 0, 17, h); } c.globalCompositeOperation = 'destination-in'; const m = c.createRadialGradient(w * .3, h / 2, 10, w * .4, h / 2, w * .62); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = m; c.fillRect(0, 0, w, h); });
    F.bars = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: bars, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); F.bars.rotation.x = Math.PI / 2; F.bars.position.set(1.85, F.o.RH - .012, 3); F.bars.visible = false; sc.add(F.bars); F.carAt = rnd(6, 14);
  }
  function stepAir(t, dt) {
    if (F.dust.length) { const p = F.dustP.geometry.attributes.position; for (let i = 0; i < F.dust.length; i++) { const d = F.dust[i]; let x = p.getX(i) + (d[0] + Math.sin(t * .4 + d[3]) * .012) * dt, y = p.getY(i) + (d[1] + Math.sin(t * .7 + d[3] * 2) * .01) * dt, z = p.getZ(i) + d[2] * dt; if (y < .4) y = 2.35; if (y > 2.4) y = .45; if (Math.hypot(x - 3, z - 2.2) > 1.9) { x = 3 + (3 - x) * .9; z = 2.2 + (2.2 - z) * .9; } p.setXYZ(i, x, y, z); } p.needsUpdate = true; }
    if (G.day) return;
    const rest = Math.sin(t * .13) > .82, a = t * 2.7 + Math.sin(t * .9) * 2, r = .13 + .09 * Math.sin(t * 1.7) + .05 * Math.sin(t * 5.3), M = F.moth, mx = 3 + Math.cos(a) * r, my = 2.1 + Math.sin(t * 3.1) * .09 + Math.sin(t * 7.7) * .02, mz = 2.2 + Math.sin(a) * r;
    if (rest) M.position.lerp(F.v0.set(3.02, F.o.RH - .012, 2.42), Math.min(1, dt * 3)); else { F.v0.set(mx, my, mz); M.rotation.y = Math.atan2(M.position.x - mx, M.position.z - mz); M.position.lerp(F.v0, Math.min(1, dt * 9)); }
    const fl = rest && Math.abs(M.position.y - F.o.RH) < .03 ? .12 : Math.sin(t * 74) * 1.05; F.wings[0].rotation.z = fl; F.wings[1].rotation.z = -fl;
    F.rainT.offset.y = (t * .11) % 1;
    if (G.pendant) { G.pendant.rotation.x = Math.sin(t * 1.1) * .008 + F.sway * Math.sin(t * 5) * .06; G.pendant.rotation.z = Math.cos(t * .9) * .008; } F.sway = Math.max(0, F.sway - dt * .35);
    if (G.curtains) G.curtains.forEach((c, i) => { c.rotation.y = Math.PI / 2 + Math.sin(t * .6 + i * 2) * .025; });
    // the sign over the road: it buzzes, and now and then it goes out
    const buzz = Math.sin(t * .37) > .965 ? (Math.sin(t * 60) > 0 ? .06 : .3) : .28 + Math.sin(t * 8) * .02; let red = buzz;
    if ((F.carAt -= dt) <= 0 && F.car == null) { F.car = 0; F.dir = Math.random() < .5 ? 1 : -1; if (SFX.car && !document.querySelector('.l3-laptop')) SFX.car(); }
    if (F.car != null) { F.car += dt / 3.4; const p = F.car, k = Math.sin(Math.min(1, p) * Math.PI); F.bars.visible = true; F.bars.material.opacity = k * .5; F.bars.position.z = 2.6 + F.dir * (p - .5) * -3.4; F.bars.rotation.z = F.dir * (p - .5) * .9; G.outside.color.setRGB(1, .38 + k * .5, .38 + k * .42); red += k * .9; if (p >= 1) { F.car = null; F.carAt = rnd(16, 42); F.bars.visible = false; G.outside.color.set(0xff6060); } }
    G.outside.intensity = red;
  }

  /* ---------- the picture ---------- */
  function picture() {
    const R = G.renderer; if (!R.capabilities.isWebGL2) return null;
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
    const rt = (w, h, ms) => { const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat }, T = new THREE.WebGLRenderTarget(w, h, ms ? { ...o, samples: 4 } : o); T.texture.generateMipmaps = false; return T; };
    const mat = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;\n' + fs });
    const main = rt(4, 4, true); main.texture.encoding = THREE.sRGBEncoding; const a = rt(4, 4), b = rt(4, 4);
    // what's bright, small; blurred one way and then the other; laid back over the picture
    const bright = mat('uniform sampler2D tx; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(tx, v + px * vec2(i < 2 ? -1. : 1., mod(float(i), 2.) * 2. - 1.)).rgb; c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.74, 1., l), 1.); }', { tx: { value: null }, px: { value: new THREE.Vector2() } });
    const blur = mat('uniform sampler2D tx; uniform vec2 d; void main(){ vec3 c = texture2D(tx, v).rgb * .2042; c += (texture2D(tx, v + d * 1.407).rgb + texture2D(tx, v - d * 1.407).rgb) * .3040; c += (texture2D(tx, v + d * 3.294).rgb + texture2D(tx, v - d * 3.294).rgb) * .0939; gl_FragColor = vec4(c, 1.); }', { tx: { value: null }, d: { value: new THREE.Vector2() } });
    const last = mat(`uniform sampler2D tx, gl; uniform float t, split, grain, day;
      float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec2 q = v - .5; float r2 = dot(q, q); vec2 o = q * r2 * split;
        vec3 c = vec3(texture2D(tx, v + o).r, texture2D(tx, v).g, texture2D(tx, v - o).b);
        c += texture2D(gl, v).rgb * mix(.38, .14, day);
        float l = dot(c, vec3(.3, .59, .11)); vec3 cold = c * vec3(.93, 1.02, 1.05), warm = c * vec3(1.05, 1., .93); c = mix(mix(cold, warm, smoothstep(.08, .55, l)), c, day);
        c *= 1. - r2 * mix(.5, .16, day); c += (n(v * 913. + fract(t) * 17.) - .5) * grain * (1.1 - l);
        gl_FragColor = vec4(c, 1.); }`, { tx: { value: null }, gl: { value: null }, t: { value: 0 }, split: { value: 0 }, grain: { value: .05 }, day: { value: 0 } });
    const size = new THREE.Vector2(), P = { on: true, ms: 0, n: 0 };
    const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(sc, cam); };
    P.draw = (scene, camera, t, shake) => {
      R.getDrawingBufferSize(size); if (main.width !== size.x || main.height !== size.y) { main.setSize(size.x, size.y); const w = Math.max(2, size.x >> 2), h = Math.max(2, size.y >> 2); a.setSize(w, h); b.setSize(w, h); }
      R.setRenderTarget(main); R.render(scene, camera); const up = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
      bright.uniforms.tx.value = main.texture; bright.uniforms.px.value.set(1 / main.width, 1 / main.height); pass(bright, a);
      for (const s of [1, 2.2]) { blur.uniforms.tx.value = a.texture; blur.uniforms.d.value.set(s / a.width, 0); pass(blur, b); blur.uniforms.tx.value = b.texture; blur.uniforms.d.value.set(0, s / a.height); pass(blur, a); }
      const u = last.uniforms; u.tx.value = main.texture; u.gl.value = a.texture; u.t.value = t; u.split.value = calm() ? 0 : .012 + shake * .05; u.grain.value = calm() ? .02 : G.day ? .025 : .055; u.day.value = G.day ? 1 : 0; pass(last, null); R.shadowMap.needsUpdate = up;
    };
    P.free = () => { for (const x of [main, a, b]) x.dispose(); };
    return P;
  }
  // metal, glass and china reflect the room they're in: photographed once from the middle of it
  function reflections() {
    const R = G.renderer, sc = G.scene, bg = sc.background, hide = [G.mirror, G.you, F.R.g, F.L.g].filter(Boolean);
    sc.traverse(m => { if (m.material && [].concat(m.material).some(q => q.transparent)) hide.push(m); }); // its brightness is kept in the alpha, so nothing see-through can be in the shot
    const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
    try { const pm = new THREE.PMREMGenerator(R), fog = sc.fog; sc.fog = null; sc.background = new THREE.Color(0x050506); sc.position.set(-3, -1.3, -2.4); sc.updateMatrixWorld(true); const old = F.env; F.env = pm.fromScene(sc, .02, .1, 20); sc.position.set(0, 0, 0); sc.updateMatrixWorld(true); sc.fog = fog; sc.background = bg; pm.dispose(); if (old) old.dispose();
      sc.traverse(m => { for (const q of [].concat(m.material || [])) if (q.isMeshStandardMaterial) { q.envMap = F.env.texture; q.envMapIntensity = q.metalness > .35 ? 1.5 : q.roughness < .45 ? .6 : .22; q.needsUpdate = true; } });
    } catch (e) { sc.position.set(0, 0, 0); sc.background = bg; }
    hide.forEach((o, i) => { o.visible = was[i]; });
  }

  /* ---------- from bedsit.js ---------- */
  // o: { softGeo, solidAt(x, z), RH, skin, gown } from the room
  function attach(g, o) {
    G = g; const low = App.state.settings.gfx === 'low';
    const skin = std({ color: o.skin, roughness: .62 }), nail = std({ color: new THREE.Color(o.skin).lerp(new THREE.Color(0xf4dcd0), .45), roughness: .35 }), sleeve = std({ map: o.gown, roughness: 1, side: THREE.DoubleSide });
    F = { o, props: props(), empties: [], cam: null, cp: 0, cr: 0, cy: 0, at: null, atK: 0, k: 0, sway: 0, v0: new THREE.Vector3(), skin, well: new THREE.Color(o.skin), ill: new THREE.Color(o.skin).lerp(new THREE.Color(0x8a9484), .6), slow: 0, slowN: 0 };
    F.R = hand(1, skin, nail, sleeve); F.L = hand(-1, skin, nail, sleeve); F.R.to = F.L.to = null;
    for (const k in F.props) { (k === 'page' ? G.camera : F.R.grip).add(F.props[k]); F.props[k].visible = false; }
    G.camera.add(F.R.g, F.L.g); G.scene.add(G.camera); G.camera.layers.enable(2); for (const H of [F.R, F.L]) H.g.traverse(m => { m.layers.set(2); m.castShadow = false; m.frustumCulled = false; }); F.props.page.traverse(m => { m.layers.set(2); m.frustumCulled = false; });
    air(low); if (!low) { reflections(); F.pic = picture(); }
  }
  function detach() { if (F) { if (F.pic) F.pic.free(); if (F.env) F.env.dispose(); clearTimeout(F.reachT); } G = F = null; }
  // before the camera is placed: what this adds to it. speed: 0 standing, 1 walking
  function frame(t, dt, shake, speed, walk) {
    if (!F) return ZERO; const q = calm() ? .35 : 1, sm = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
    F.skin.color.copy(F.well).lerp(F.ill, Math.min(1, Math.max(0, (45 - F.o.drink()) / 40)));
    F.narrow = Math.max(.68, Math.min(1, G.camera.aspect / 1.1));
    for (const H of [F.R, F.L]) {
      let to = H.to === 'open2' ? OPEN2 : POSE[H.to]; const idle = !to;
      if (idle) { const w = POSE.walk, d = POSE.down, m = Math.min(1, speed), sw = Math.sin(walk + (H.k > 0 ? 0 : Math.PI)); to = { p: [d.p[0] + (w.p[0] - d.p[0]) * m, d.p[1] + (w.p[1] - d.p[1]) * m + sw * .022 * m, d.p[2] + (w.p[2] - d.p[2]) * m - sw * .055 * m], r: d.r.map((v, i) => v + (w.r[i] - v) * m), c: d.c, o: d.o };
        if (shake > .2 && !m && !G.busy) to = POSE.shaky; } // when they won't stop, you look at them
      if (F.typing && H.to === 'type') { to = { ...to, p: [to.p[0], to.p[1] + Math.max(0, Math.sin(t * 11 + H.k * 1.6)) * .008, to.p[2]] }; }
      move(H, to, Math.min(dt, .033), idle ? 55 : 95); shapeHand(H, t, shake);
      H.g.position.x += Math.sin(t * 37 + H.k) * shake * .0055; H.g.position.y += Math.sin(t * 43 + H.k * 2) * shake * .006 + Math.sin(t * 1.7) * .002; H.g.rotation.z += Math.sin(t * 29) * shake * .03; H.g.visible = !G.cut && H.now.p[1] > -.5;
    }
    const c = F.cam || ZERO; F.cp = sm(F.cp, (c.p || 0) * q, 5); F.cr = sm(F.cr, (c.r || 0) * q, c.fast || 4); F.cy = sm(F.cy, c.y || 0, 4); F.k = sm(F.k, F.atK, 4);
    if (F.props.page.visible) F.props.page.position.set((F.R.now.p[0] + F.L.now.p[0]) / 2, F.R.now.p[1] + .085, F.R.now.p[2] - .085);
    stepAir(t, dt); if (F.empties.length) stepEmpties(dt);
    OUT.p = F.cp; OUT.r = F.cr; OUT.y = F.cy; OUT.at = F.k > .002 ? F.at : null; OUT.k = F.k; return OUT;
  }
  const ZERO = { p: 0, r: 0, y: 0, at: null, k: 0 }, OUT = { ...ZERO }, OPEN2 = { p: [-.005, -.09, -.36], r: [.75, -.35, -.35], c: .5, o: .3 };
  function draw(t, dt, shake) {
    const P = F && F.pic;
    if (P && P.on && !document.hidden) { // too slow for it? then do without
      if (t > 2 && F.slowN < 90) { F.slowN++; F.slow += dt; if (F.slowN === 90 && F.slow / 90 > .036) P.on = false; }
      P.draw(G.scene, G.camera, t, shake);
    } else { G.renderer.setRenderTarget(null); G.renderer.render(G.scene, G.camera); }
  }
  // the room by daylight: no moth, no rain, no cars
  function day() { if (!F) return; for (const o of [F.moth, F.rain, F.bars]) o.visible = false; for (const e of F.empties) e.m.visible = false; F.dustP.material.color.set(0xffffff); if (App.state.settings.gfx !== 'low') reflections(); }
  // a door shuts, and the light swings
  const knock = (v = 1) => { if (F) F.sway = Math.max(F.sway, v); };
  // going down: the knees, the shoulder, the carpet
  async function fall(glide) {
    if (!G || !F) return; const g = G; g.busy++; F.R.to = F.L.to = 'floor'; F.cam = { p: -.15, r: .12 }; g.jolt = 1.2; await wait(700); if (G !== g) return; SFX.thud && SFX.thud(); F.cam = { p: -.1, r: .3, fast: 6 }; await glide({ eye: .85 }, 420); if (G !== g) return;
    F.cam = { p: .05, r: 1.25, fast: 5 }; await glide({ eye: .2, pitch: 0 }, 520); if (G !== g) return; SFX.thud && SFX.thud(); g.jolt = .5; F.R.to = 'reach'; F.L.to = null; await wait(900); if (G === g) g.busy = Math.max(0, g.busy - 1);
  }
  return { attach, detach, wear, frame, draw, day, knock, fall, play, reach, peer, drink, tea, pills, remote, phone, page, put, typing, toss, get F() { return F; } };
})();
