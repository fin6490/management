/* The modelled icon set (art/icons.py). Wherever an emoji in the set turns up in the page, its picture is laid over it.
   The character itself stays in the document, so anything that reads the text still reads the same text. */
const Icons = (() => {
  const SET = {"n":12,"rows":13,"at":{"⚡":0,"💧":1,"🩸":2,"🍔":3,"🙂":4,"😄":5,"😐":6,"🥱":6,"😟":7,"😞":7,"😫":8,"😵":8,"🥴":8,"🤢":8,"😴":9,"💤":9,"😬":10,"😤":10,"😰":10,"🌙":11,"☀":12,"⌚":13,"⏰":13,"🕐":13,"🕛":13,"🕰":13,"🍺":14,"🍻":14,"🍸":15,"🍹":15,"🍷":16,"🥂":16,"🥃":17,"🥤":18,"🧃":18,"🧋":18,"☕":19,"🫖":19,"🥛":20,"🍾":21,"🌭":22,"🍳":23,"🥧":24,"🍰":24,"🥪":25,"🥩":26,"🍖":26,"🍫":27,"🍬":28,"🥫":29,"🍩":30,"🍟":31,"🍎":32,"🥚":33,"🪙":34,"💎":35,"👑":36,"🎩":37,"🤠":38,"⚓":39,"🥾":40,"🎺":41,"🗝":42,"🔑":42,"⭐":43,"🌟":43,"💰":44,"💵":45,"💷":45,"💸":45,"🎲":46,"🃏":47,"🎰":48,"🏆":49,"🥇":50,"🏅":50,"🎖":50,"🥈":51,"🥉":52,"🎁":53,"🎟":54,"🎫":54,"🎱":55,"🎯":56,"🏹":56,"🎡":57,"🎵":58,"🎶":58,"🎼":58,"🎹":59,"🎤":60,"🎉":61,"🎊":61,"💥":61,"🎆":61,"💬":62,"💭":62,"🗣":62,"📓":63,"📒":63,"📕":63,"📔":63,"📇":63,"📖":64,"📚":64,"📰":65,"🗞":65,"📝":66,"🗒":66,"📄":66,"🧾":66,"📜":66,"📋":67,"🔎":68,"🔍":68,"🔒":69,"🔐":69,"🔓":70,"🗺":71,"🗂":72,"📂":72,"📁":72,"✉":73,"📬":73,"📮":73,"📧":73,"📼":74,"💾":74,"🖼":75,"📸":75,"📷":75,"🪪":76,"📈":77,"📊":77,"📌":78,"📍":78,"🧮":79,"🧩":80,"🪞":81,"💼":82,"🧳":82,"🚪":83,"📞":84,"☎":84,"📱":85,"💊":86,"🔋":87,"👁":88,"👀":88,"🍀":89,"💍":90,"💡":91,"🌊":92,"⚔":93,"🗡":93,"🔪":93,"🔦":94,"🔔":95,"🛎":95,"📻":96,"🕯":97,"🔥":98,"📦":99,"🧰":99,"🛏":100,"🧥":101,"👕":102,"👔":102,"🧻":103,"🧪":104,"🔧":105,"🚕":106,"🚗":107,"🚙":107,"🏎":107,"🛍":108,"🧺":108,"🥔":109,"🍒":110,"🥐":111,"👟":112,"👞":112,"🪑":113,"🚀":114,"💣":115,"🌷":116,"💐":116,"🌸":116,"🌻":116,"🥀":116,"🌹":116,"🌼":116,"💀":117,"☠":117,"🚬":118,"⚖":119,"🏨":120,"🏢":120,"🏪":120,"🏛":120,"🏥":120,"🌆":120,"🏚":120,"🛶":121,"🛥":121,"🛳":121,"🚢":121,"🦈":122,"❤":123,"✅":124,"✔":124,"☑":124,"❌":125,"✘":125,"✖":125,"🕶":126,"👓":126,"🧽":127,"🧼":127,"🤚":128,"✋":128,"📿":129,"🤵":130,"📟":131,"🪶":132,"💳":133,"🖤":134,"🐇":135,"🟦":136,"🟥":137,"⬛":138,"🟩":139,"🂠":140,"🏰":141,"🧀":142,"🍤":143,"🦐":143,"🍽":144,"🍴":144,"🥄":145,"🦞":146}};
  const url = (document.currentScript && document.currentScript.src || 'js/icons.js').replace(/js\/icons\.js.*$/, 'assets/icons.webp?v=i2');
  const keys = Object.keys(SET.at).sort((a, b) => b.length - a.length), RE = new RegExp('(?:' + keys.join('|') + ')\ufe0f?', 'gu');
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'SELECT', 'X-I', 'TITLE', 'INPUT']);
  let on = false;
  const make = (t) => { const i = SET.at[t.replace(/\ufe0f/g, '')], e = document.createElement('x-i'); e.textContent = t; e.style.backgroundPosition = `${(i % SET.n) / (SET.n - 1) * 100}% ${Math.floor(i / SET.n) / (SET.rows - 1) * 100}%`; return e; };
  function text(n) {
    const s = n.nodeValue, p = n.parentNode; RE.lastIndex = 0;
    if (!p || !RE.test(s) || SKIP.has(p.nodeName) || p.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
    const f = document.createDocumentFragment(); let at = 0;
    s.replace(RE, (m, i) => { if (i > at) f.append(s.slice(at, i)); f.append(make(m)); at = i + m.length; });
    if (at < s.length) f.append(s.slice(at)); p.replaceChild(f, n);
  }
  function sweep(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || SKIP.has(root.nodeName) || root.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) all.push(w.currentNode); all.forEach(text);
  }
  const img = new Image(); img.src = url;
  img.decode().then(() => {
    on = true; const st = document.createElement('style'); st.textContent = `x-i{background-image:url("${url}")}`; document.head.append(st);
    new MutationObserver(l => { for (const m of l) if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(sweep); }).observe(document.body, { childList: true, subtree: true, characterData: true });
    sweep(document.body);
  }).catch(() => { });
  // the same picture on a canvas, centred on x, y (false if the set hasn't loaded: draw the character instead)
  const draw = (c, t, x, y, size) => { const i = SET.at[t.replace(/\ufe0f/g, '')]; if (!on || i == null) return false; const w = img.naturalWidth / SET.n, k = img.naturalHeight / SET.rows; c.drawImage(img, (i % SET.n) * w, Math.floor(i / SET.n) * k, w, k, x - size / 2, y - size / 2, size, size); return true; };
  return { draw, get on() { return on; }, has: t => t.replace(/\ufe0f/g, '') in SET.at, make };
})();
