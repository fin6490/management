const PACK = (() => {
// pack.js — loads a room modelled and lit in Blender (see the-meridian/art). Its three
// lights (the lamp, the room's own spill, the porthole) are kept apart in the
// light map's red, green and blue, so the game can colour, dim and flicker each.
// This adds that, and what depends on where you stand: reflections, glass, glow.
/* global THREE */
const K = 4; // texture value 1 is this much light; matches art/bake.py
const tl = new THREE.TextureLoader();
const loadTex = (url, srgb, rep) => new Promise((ok, no) => tl.load(url, (t) => {
  if (srgb) t.encoding = THREE.sRGBEncoding;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = loadTex.aniso || 1; ok(t);
}, undefined, () => no(new Error("couldn't load " + url))));

async function fetchPack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { ...head, buf, base: 4 + n };
}

// ---- shaders: standard materials, with the diffuse light swapped for the baked light ----
const VS = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n#ifdef HAS_SPEC\nattribute vec4 spec;\nvarying vec4 vSpec;\n#endif")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef HAS_SPEC\nvSpec = spec;\n#endif");
};
// reflections that know the size of the room, so a lamp's streak on the floor is under the lamp
const BOX = `
varying vec3 vWP; uniform vec3 uB0; uniform vec3 uB1; uniform vec3 uBc; uniform vec3 uTint; uniform mat3 uMix;
#ifdef HAS_SPEC
varying vec4 vSpec;
#endif
vec3 roomRay(vec3 v) {
  vec3 p = clamp(vWP, uB0 + 0.02, uB1 - 0.02);
  vec3 m = max((uB1 - p) / v, (uB0 - p) / v);
  return p + v * min(min(m.x, m.y), m.z) - uBc;
}`;
const ENV = () => THREE.ShaderChunk.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );", "reflectVec = normalize( roomRay( reflectVec ) ); vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );\nenvMapColor.rgb *= uTint;");
function patch(m, room, frag, key) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uB0: { value: room.b0 }, uB1: { value: room.b1 }, uBc: { value: room.c }, uTint: { value: room.tint }, uMix: { value: room.mix } });
    VS(s);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + BOX).replace("#include <envmap_physical_pars_fragment>", ENV())
      // the lamps are in the bake already; only torches (spot lights) still fall on it
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("( NUM_POINT_LIGHTS > 0 )", "( 0 )").replace("getAmbientLightIrradiance( ambientLightColor )", "vec3( 0.0 )"))
      .replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometry.normal );", "").replace("lightMapTexel.rgb * lightMapIntensity;", "uMix * lightMapTexel.rgb * lightMapIntensity;"));
    s.fragmentShader = frag(s.fragmentShader);
  };
  m.customProgramCacheKey = () => key;
  m.envMap = room.env; room.mats.push(m); return m;
}
function litMat(tex, light, room) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: K, envMapIntensity: 1 });
  m.defines = { ...m.defines, HAS_SPEC: 1 };
  patch(m, room, (f) => f.replace("#include <common>", "#include <common>\nuniform sampler2D tLight;").replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = vSpec.rgb * vSpec.rgb; material.roughness = clamp(vSpec.a, 0.05, 1.0); material.diffuseColor = texture2D(emissiveMap, vUv).rgb;")
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uMix * texture2D(tLight, vUv).rgb;"), "hlit");
  const was = m.onBeforeCompile; m.onBeforeCompile = (q) => { was(q); q.uniforms.tLight = { value: light }; };
  return m;
}
function shellMat(set, lm, room) {
  const m = new THREE.MeshStandardMaterial({ map: set.c, normalMap: set.n, roughnessMap: set.r, metalnessMap: set.r, roughness: 1, metalness: 1, lightMap: lm, lightMapIntensity: K * Math.PI, envMapIntensity: 1 });
  return patch(m, room, (f) => f, "hshell");
}
function glassMat(room) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  m.defines = { ...m.defines, HAS_SPEC: 1 };
  return patch(m, room, (f) => f.replace("#include <color_fragment>", "float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0); diffuseColor = vec4(vSpec.rgb * vSpec.rgb * 0.03, clamp(vSpec.a * 0.7 + fr * 0.5, 0.0, 1.0));"), "vglass");
}
function emitMat(room) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTint = { value: room.tint };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 spec; varying vec4 vSpec;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpec = spec;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vSpec; uniform vec3 uTint;").replace("#include <color_fragment>", "diffuseColor.rgb *= vSpec.rgb * vSpec.rgb * (vSpec.a * 255.0 / 16.0) * 0.55;");
  };
  m.customProgramCacheKey = () => "vemit"; return m;
}
// a jar of glowing water, lit from below, dark at the rim
function jarMat(col) {
  const c = new THREE.Color(col); c.r = Math.pow(c.r, 1.5); c.g = Math.pow(c.g, 1.5); c.b = Math.pow(c.b, 1.5);
  return new THREE.ShaderMaterial({
    uniforms: { uC: { value: c }, uK: { value: 1.5 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -p.xyz; vY = position.y; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY; void main() { float f = max(0.0, dot(normalize(vN), normalize(vV))); float g = mix(1.7, 0.35, clamp(vY * 0.5 + 0.5, 0.0, 1.0)); gl_FragColor = vec4(uC * uK * g * mix(0.08, 1.0, smoothstep(0.15, 0.95, f)) + pow(f, 40.0) * 0.12 * step(0.01, uK), 1.0); }",
  });
}

// ---- a pack in the scene ----
const SHARED = {};   // the hull and deck textures are the same in every pod
async function buildPack(renderer, scene, base, name, v, rooms, onStep = () => {}) {
  loadTex.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const pk = await fetchPack(`${base}${name}.bin?v=${v}`); onStep(0.4);
  const kinds = new Set(pk.meshes.map((m) => m.k)), sets = {}, baked = {};
  const jobs = [];
  for (const k of ["p", "pl"]) if (kinds.has("p")) jobs.push(loadTex(`${base}${name}_${k}.webp?v=${v}`, true).then((t) => (baked[k] = t)));
  if (kinds.has("shell")) jobs.push(loadTex(`${base}${name}_l.webp?v=${v}`, true).then((t) => (baked.l = t)));
  for (const t of new Set(pk.meshes.map((m) => m.tex).filter(Boolean))) { sets[t] = {}; for (const c of "cnr") jobs.push((SHARED[t + c] ||= loadTex(`${base}tex/${t}_${c}.webp?v=${v}`, c === "c", true)).then((x) => (sets[t][c] = x))); }
  let done = 0; const total = jobs.length; await Promise.all(jobs.map((j) => j.then(() => onStep(0.4 + (0.6 * ++done) / total))));
  const nodes = pk.nodes.map((n) => { const g = new THREE.Group(); g.name = n.n; g.position.fromArray(n.t); g.quaternion.fromArray(n.q); g.scale.fromArray(n.s); return g; });
  const root = new THREE.Group(); scene.add(root);
  pk.nodes.forEach((n, i) => (n.p >= 0 ? nodes[n.p] : root).add(nodes[i]));
  const cache = new Map(), mk = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };
  for (const m of pk.meshes) {
    const at = (o, T, n) => new T(pk.buf, pk.base + o, n), g = new THREE.BufferGeometry(), nv = m.nv;
    g.setAttribute("position", new THREE.BufferAttribute(at(m.p, Int16Array, nv * 4), 4, true));
    g.setAttribute("normal", new THREE.BufferAttribute(at(m.q, Int8Array, nv * 4), 4, true));
    const uv = m.u !== undefined && new THREE.BufferAttribute(at(m.u, Uint16Array, nv * 2), 2, true);
    if (m.k === "shell") { g.setAttribute("uv", new THREE.BufferAttribute(at(m.u0, Float32Array, nv * 2), 2)); g.setAttribute("uv2", uv); } else if (uv) g.setAttribute("uv", uv);
    if (m.s !== undefined) g.setAttribute("spec", new THREE.BufferAttribute(at(m.s, Uint8Array, nv * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(at(m.i, nv < 65536 ? Uint16Array : Uint32Array, m.ni), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.74); // positions run -1..1
    const room = rooms[m.room] || Object.values(rooms)[0];
    const mat = m.k === "shell" ? mk("s" + m.room + m.tex, () => shellMat(sets[m.tex], baked.l, room)) : m.k === "glass" ? mk("g" + m.room, () => glassMat(room)) : m.k === "emit" ? (m.n >= 0 ? emitMat(room) : mk("e" + m.room, () => (room.emit = emitMat(room)))) : mk(m.k + m.room, () => litMat(baked.p, baked.pl, room));
    const o = new THREE.Mesh(g, mat); o.position.fromArray(m.c); o.scale.setScalar(m.r); o.userData = { room: m.room, k: m.k }; if (m.k === "glass") o.renderOrder = 3;
    (m.n >= 0 ? nodes[m.n] : root).add(o);
  }
  root.updateMatrixWorld(true);
  return { root, nodes, textures: Object.values(baked), solids: pk.solids, strips: pk.strips, find: (n) => nodes.find((x) => x.name === n) };
}

// ---- what each room reflects: a picture taken from its middle ----
function makeRooms(defs) {
  const out = {};
  for (const [k, [x0, z0, x1, z1, h = 2.8]] of Object.entries(defs)) { const b0 = new THREE.Vector3(x0, 0, z0), b1 = new THREE.Vector3(x1, h, z1); out[k] = { b0, b1, c: b0.clone().add(b1).multiplyScalar(0.5).setY(1.55), tint: new THREE.Vector3(1, 1, 1), mix: new THREE.Matrix3(), env: null, mats: [], shot: false }; }
  return out;
}
let pm = null, rtc = null, cc = null;
function shootRoom(renderer, scene, room, hide = []) {
  pm ||= new THREE.PMREMGenerator(renderer); rtc ||= new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false }); cc ||= new THREE.CubeCamera(0.05, 60, rtc);
  const was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  cc.position.copy(room.c); cc.update(renderer, scene); const env = pm.fromCubemap(rtc.texture).texture; renderer.toneMapping = tm; hide.forEach((o, i) => (o.visible = was[i])); renderer.setRenderTarget(null);
  room.env = env; room.shot = true; for (const m of room.mats) m.envMap = env; return env;
}

/* The man in the mirror (the-meridian/art/man.py): painted by the vertex, lit by whatever lights are on in the room.
   skin, hair: his own colours, linear. Returns what hangs off his neck and what's below it, and a mouth: open(0..1). */
function painted(pk, m, tint, k = 1) { // k -1: the other hand
  const at = (o, T, n) => new T(pk.buf, pk.base + o, n), g = new THREE.BufferGeometry(), nv = m.nv, S = [k, 1, 1];
  const place3 = (o) => { const a = at(o, Int16Array, nv * 4), r = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = S[j] * (m.c[j] + (a[i * 4 + j] / 32767) * m.r); return new THREE.BufferAttribute(r, 3); };
  const q = at(m.q, Int8Array, nv * 4).slice(), c = at(m.col, Uint8Array, nv * 4), col = new Float32Array(nv * 3), T = [tint.r, tint.g, tint.b], ix = at(m.i, nv < 65536 ? Uint16Array : Uint32Array, m.ni).slice();
  for (let i = 0; i < nv; i++) { q[i * 4] *= k; for (let j = 0; j < 3; j++) { const v = c[i * 4 + j] / 255; col[i * 3 + j] = v * v * T[j] * (c[i * 4 + 3] / 255); } }
  if (k < 0) for (let i = 0; i < ix.length; i += 3) { const x = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = x; }
  g.setAttribute("position", place3(m.p)); g.setAttribute("normal", new THREE.BufferAttribute(q, 4, true)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  if (m.bi !== undefined) { g.setAttribute("skinIndex", new THREE.BufferAttribute(at(m.bi, Uint8Array, nv * 4), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(at(m.bw, Uint8Array, nv * 4), 4, true)); }
  if (m.o !== undefined) g.morphAttributes.position = [place3(m.o)]; return g;
}
const filled = (mat, fill) => { mat.onBeforeCompile = (q) => { q.uniforms.uFill = fill; q.fragmentShader = q.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFill;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * uFill; diffuseColor.rgb *= 0.8;").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nfloat shut = smoothstep(0.0, 0.02, max(vColor.r, vColor.g)); reflectedLight.directSpecular *= shut; reflectedLight.indirectSpecular *= shut;"); }; return mat; }; // the light that comes back off the walls
/* Your own hands (the-meridian/art/hands.py): for each side, k 1 or -1, a hand with weights for the finger joints and a sleeve. */
async function buildHands(url) {
  const pk = await fetchPack(url), one = new THREE.Color(1, 1, 1), by = (n) => pk.meshes.find((m) => m.n === n), fill = { value: 0.1 };
  return { fill, side: (k) => ({ hand: painted(pk, by("hand"), one, k), sleeve: painted(pk, by("sleeve"), one, k) }), mat: (rough) => filled(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide }), fill) };
}
async function buildMan(url, { skin, hair, bald }) {
  const pk = await fetchPack(url), head = new THREE.Group(), body = new THREE.Group(), jaws = [], one = new THREE.Color(1, 1, 1), fill = { value: 0.3 };
  for (const m of pk.meshes) {
    if (m.n === "hair" && bald) continue;
    const g = painted(pk, m, m.tint === 1 ? skin : m.tint === 2 ? hair : one); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m.n === "glow" ? new THREE.MeshBasicMaterial({ color: 0xff1a10 }) : filled(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: m.rough, metalness: m.n === "tin" ? 0.5 : 0, side: m.n === "gown" ? THREE.DoubleSide : THREE.FrontSide }), fill));
    if (g.morphAttributes.position) { o.updateMorphTargets(); jaws.push(o); } o.name = m.n; o.frustumCulled = false; (m.node === "head" ? head : body).add(o);
  }
  return { head, body, fill, open: (k) => { for (const o of jaws) o.morphTargetInfluences[0] = k; } };
}

return { fetchPack, emitMat, jarMat, buildPack, makeRooms, shootRoom, buildHands, buildMan };
})();
