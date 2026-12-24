/* The sculpted portraits: a head and shoulders in plaster, with every hairstyle, hat, beard, collar and pair of glasses as a
   layer (modelled in art/busts.py). There are two heads, and everything that sits on them comes in both fits: the soft one, and
   the masculine one ("…_m" on the sheet). A "look" picks the layers and dyes them. Until the sheet has loaded the drawn portrait is
   shown; it's swapped for the sculpted one the moment that's ready. */
const Busts = (() => {
  const DIR = 'assets/people/busts', V = 'b2';
  let img = null, J = null, uid = 0; const made = new Map(), waiting = new Map();
  const rgb = hex => { const n = parseInt(String(hex).replace('#', '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
  const css = c => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
  const mul = (hex, k) => css(rgb(hex).map(v => v * k)), mix = (hex, to, k) => css(rgb(hex).map((v, i) => v + (rgb(to)[i] - v) * k));
  const dye = hex => css(rgb(hex).map(v => 16 + v * 1.0)); // plaster isn't white and nothing is quite black
  const his = L => L.face ? L.face === 'm' : !L.lips;       // townspeople: no lipstick means the masculine head. Players choose.
  function layers(L) {
    const out = [], add = (n, col, o = {}) => out.push([n, col, o]), H = dye(L.hair || '#2b1d14'), sh = dye(L.shirt || '#2f3e5c'), skin = L.skin || '#e0ac69', hat = L.hat, hv = rgb(L.hair || '#2b1d14'), grey = Math.min(...hv) > 130 && Math.max(...hv) - Math.min(...hv) < 40;
    add('skin', css(rgb(skin).map((v, i) => v * [1.24, 1.07, 1.07][i])), { s: .02, blush: 1, warm: .22 }); add('eyes', '#fbf7f0'); add('iris', L.eyes || (grey ? '#5a7a92' : '#6a4424')); add('pupil', '#101010'); add('glint', '#ffffff');
    add(L.lips ? 'lashes' : 'lash', '#1c1412'); add(L.lips ? 'brows_thin' : 'brows', grey ? '#8a8480' : mix(L.hair || '#2b1d14', '#1a100a', .35)); add(L.lips ? 'lips' : 'mouth', L.lips ? '#c04a56' : mul(skin, .48));
    if (L.age) add('age', mul(skin, .66)); if (L.stubble && !L.beard) add('beard_stubble', H, { a: .34 });
    const c = L.collar;
    if (c === 'gown') { add('gown', sh, { s: .1 }); }
    else if (c === 'turtle') { add('shirt_plain', sh); add('turtle', sh); }
    else if (c === 'tie' || c === 'bow') { add('shirtfront', '#f4f2ee'); add('collar', '#f8f6f2'); if (!L.noTie) add(c, c === 'tie' ? dye(L.tie || '#a3242e') : '#26262a', { s: .1 }); add('jacket', sh); }
    else if (c === 'vest') { add('shirt', sh); add('collar', sh); add('vest', dye(L.vest || '#222')); if (L.tie) add('tie', dye(L.tie)); }
    else { add('shirt_open', sh); if (c === 'apron') add('apron', '#f2f0ea'); if (c === 'bolo') { add('bolo', '#2c2826'); add('bolopin', '#cfd8dc', { s: .3 }); } }
    if (L.chain) add('chain', '#f5c542', { s: .3 }); if (L.pearls) add('pearls', '#fbf6ea', { s: .2 }); if (L.earrings) add('earrings', '#f1c40f', { s: .3 });
    let st = L.style || 'short'; if (hat && hat !== 'tiara' && ['short', 'pomp', 'beehive', 'bun', 'curly'].includes(st)) st = ['short', 'pomp', 'curly'].includes(st) ? 'slick' : 'bob'; if (hat === 'scarf' && st !== 'long') st = 'bald';
    if (st !== 'bald') add('hair_' + (J.at['hair_' + st] ? st : 'short'), H, { s: .035, hat: hat && hat !== 'tiara' });
    if (L.beard) add('beard_' + L.beard, H, { s: .02 });
    if (L.glasses) { add('lens', '#cfe4f4', { a: .16 }); add('glasses', '#2e2a2c', { s: .2 }); } if (L.shades) { add('shades', '#1c1c22', { s: .32 }); add('shadeframe', '#d8b45a', { s: .2 }); } if (L.monocle) add('monocle', '#e0b84a', { s: .3 });
    const hc = L.hatCol || { fedora: '#4b3b33', cowboy: '#8a5a2b', top: '#1c1c20', cap: '#1f5f8b', captain: '#f4f4f0', chef: '#fafaf6', sun: '#f0d29a', nurse: '#fbfbf8', scarf: '#6b2a8a', beanie: '#6a2a2a', flatcap: '#5a5040', police: '#1a2440', tiara: '#f1c40f' }[hat];
    if (hat === 'tiara') { add('tiara', hc, { s: .3 }); add('gems', '#e74c3c', { s: .3 }); }
    else if (hat && J.at['hat_' + hat]) { add('hat_' + hat, dye(hc), { s: hat === 'top' ? .16 : 0 }); if (J.at['band_' + hat]) add('band_' + hat, dye({ top: '#7a2131', sun: '#e05a8a', captain: '#16161a', police: '#101018', cowboy: '#3a2418' }[hat] || '#1d1715'), { s: .08 }); if (hat === 'captain' || hat === 'police') add('badge', '#f1c40f', { s: .3 }); if (hat === 'nurse') add('cross', '#d0342c'); }
    return out;
  }
  function draw(L, bg) {
    const S = J.px, cv = document.createElement('canvas'), t = document.createElement('canvas'); cv.width = cv.height = t.width = t.height = S; const c = cv.getContext('2d'), g = t.getContext('2d');
    const b = c.createRadialGradient(S * .36, S * .28, S * .05, S * .5, S * .5, S * .75); b.addColorStop(0, mix(bg, '#ffffff', .26)); b.addColorStop(.55, mix(bg, '#101018', .22)); b.addColorStop(1, mix(bg, '#08080c', .62)); c.fillStyle = b; c.fillRect(0, 0, S, S);
    const near = L.hat === 'top' || L.hat === 'chef' || L.style === 'beehive' ? 1.04 : 1.22; c.translate(S / 2, S * .30); c.scale(near, near); c.translate(-S / 2, -S * .30); // faces are often shown very small: come in close
    const m = his(L);
    for (const [n, col, o] of layers(L)) {
      const a = (m && J.at[n + '_m']) || J.at[n]; if (!a) continue; const put = () => g.drawImage(img, a[0], a[1], a[2], a[3], a[4], a[5], a[2], a[3]);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S, S); put(); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, S, S);
      if (o.s) { g.globalCompositeOperation = 'screen'; g.globalAlpha = o.s; put(); g.globalAlpha = 1; } // shine keeps its own colour
      if (o.warm) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = o.warm; g.fillStyle = '#ff9c62'; g.fillRect(0, 0, S, S); g.globalAlpha = 1; } // blood under the skin: plaster shadows are grey
      if (o.blush) for (const [x, y, r, a] of [[.335, .575, .055, .20], [.52, .58, .06, .17], [.405, .575, .035, .16]]) { const q = g.createRadialGradient(S * x, S * y, 0, S * x, S * y, S * r); q.addColorStop(0, `rgba(214,70,50,${a})`); q.addColorStop(1, 'rgba(214,70,50,0)'); g.globalCompositeOperation = 'source-over'; g.fillStyle = q; g.fillRect(0, 0, S, S); }
      g.globalCompositeOperation = 'destination-in'; put();
      if (o.hat) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(0, 0, S, S * .22); } // no hair through the crown of a hat
      c.globalAlpha = o.a || 1; c.drawImage(t, 0, 0); c.globalAlpha = 1;
    }
    return cv.toDataURL('image/webp', .9);
  }
  const src = (L, bg) => { const k = bg + JSON.stringify(L); let u = made.get(k); if (!u) { if (made.size > 160) made.clear(); made.set(k, u = draw(L, bg)); } return u; };
  const tag = (L, bg) => `<img class="bust" src="${src(L, bg)}" alt="" draggable="false">`;
  Promise.all([artNotes(`${DIR}.json?v=${V}`), new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${DIR}.webp?v=${V}`; })]).then(([j, i]) => {
    if (!j || !i) return; J = j; img = i;
    for (const [id, [L, bg]] of waiting) document.querySelectorAll(`svg[data-bust="${id}"]`).forEach(e => { e.outerHTML = tag(L, bg); }); waiting.clear();
  }).catch(() => {});
  return {
    // the sculpted portrait, or the drawing you were going to use (which gets replaced when the sheet arrives)
    html(L, bg, drawn) { if (J) return tag(L, bg); const id = ++uid; if (waiting.size > 400) waiting.delete(waiting.keys().next().value); waiting.set(id, [{ ...L }, bg]); return drawn().replace('<svg ', `<svg data-bust="${id}" `); },
    // someone from the city: their coat, hat and hair, as a look
    fromCity(o) {
      const fem = o.fem != null ? o.fem : !!(o.skirt || o.longHair || o.bun || ['long', 'bob', 'bun', 'pony'].includes(o.style));
      return { skin: o.skin || '#c99b7a', hair: o.hair || '#2a1d14', style: o.style || (o.longHair ? 'long' : o.bun ? 'bun' : o.bald ? 'bald' : 'short'), beard: o.beard && o.beard !== 'stubble' ? o.beard : '', stubble: o.beard === 'stubble', glasses: !!o.glasses, lips: fem,
        hat: o.hat || null, hatCol: o.hatColor || null, shirt: o.apron ? (o.shirt || o.coat || '#333') : o.coat || '#333', tie: o.tie || null, collar: o.apron ? 'apron' : o.tie || o.shirt ? 'tie' : 'open', noTie: !o.tie };
    },
  };
})();
