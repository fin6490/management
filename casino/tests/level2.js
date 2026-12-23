// Drives Level 2 through its real panels: answers the dialogs, and knows how to solve each puzzle.
const WOKE = "s.ending='justice';s.chapter=4;s.stats.counters.l2_woke=1;";
async function enter(t, { flags = [], clues = [], phone = false } = {}) {
  const p = await t.open({ phone, state: WOKE }); await p.evaluate(([flags, clues]) => { for (const k of ['woke', 'okafor', 'drove', 'carStart', ...flags]) L2.set(k); for (const k of clues) L2.state.clues[k] = 1; L2.state.area = 'clinic'; App.save(); Router.go('reality'); }, [flags, clues]); await p.waitForTimeout(1000);
  await p.evaluate(() => {
    const click = e => e && e.click(), B = (o, re) => [...o.querySelectorAll('button')].find(b => re.test(b.textContent)), until = async f => { for (let i = 0; i < 400; i++) { const v = f(); if (v) return v; await W(50); } throw new Error('waited too long for ' + f); };
    window.AUTO = { on: true, pick: [], log: [], panels: {
      async 'deals a shoe'(o) { RNG.pick = a => a[0] === '2' ? '5' : a[0] === 1 ? 6 : a[0]; for (let r = 0; r < 3; r++) { click(await until(() => B(o, AUTO.bet ? /500/ : /^Deal|Back yourself/))); await until(() => o.querySelector('.l2-num')); for (let i = 0; i < [14, 18, 22][r]; i++) click(B(o, /\+/)); click(B(o, /Call it/)); const g = await until(() => B(o, /Hold out|Again|Put the/)), end = /Hold|Put/.test(g.textContent); click(g); if (end) return; } },
      async "Stan's dice"(o) { RNG.pick = a => a.length === 6 ? 6 : a[0]; for (let i = 0; i < 300; i++) { const d = B(o, /Take the key|Leave it/); if (d) return click(d); const r = B(o, /Roll/); if (r && !r.disabled) click(r); await W(100); } },
      async 'tape desk'(o) { o.querySelector('select').value = 'tommy'; const cl = [...o.querySelectorAll('.l2-clock')], set = (c, to) => { const [h, m] = c.querySelector('.l2-num').textContent.split(':').map(Number), b = [...c.querySelectorAll('button')]; let d = to - (h * 60 + m); while (Math.abs(d) >= 10) { click(b[d > 0 ? 3 : 0]); d -= Math.sign(d) * 10; } while (d) { click(b[d > 0 ? 2 : 1]); d -= Math.sign(d); } }; set(cl[0], 21 * 60 + 31); set(cl[1], 22 * 60 + 52); click(B(o, /Write it up/)); },
      async 'Salon ledger'(o) { for (const r of o.querySelectorAll('tr')) if (/Grey|Pike|Lane|Holt/.test(r.textContent)) click(r); click(B(o, /These ones/)); },
      async 'fuse board'(o) { const need = +o.querySelector('.l2-read').textContent.match(/at (\d+) amps/)[1], f = [...o.querySelectorAll('.l2-fuse')], a = f.map(x => +x.querySelector('small').textContent.match(/\d+/)[0]), sols = []; for (let m = 1; m < 64; m++) { if (!(m & 1)) continue; let s = 0; for (let i = 0; i < 6; i++) if (m >> i & 1) s += a[i]; if (s === need) sols.push(m); } AUTO.log.push('fuse answers ' + sols.length); for (let i = 0; i < 6; i++) if (sols[0] >> i & 1) click(f[i]); click(B(o, /Throw/)); },
      async 'The roof'(o) { const say = o.querySelector('.l2-lie').textContent, L = L2Case.LIES.find(l => say.includes(l.say)), have = !AUTO.dumb && L.ev.find(k => L2.state.clues[k]); click(have ? [...o.querySelectorAll('.l2-ev2 button')].find(b => b.textContent.startsWith(L2.CLUES[have][0])) : B(o, /no answer/)); },
      async 'The box'(o) { for (const b of o.querySelectorAll('.l2-item:not(.frag)')) click(b); await W(60); click(o.querySelector('.l2-x')); },
      async 'Pinned to the wall'(o) { await W(100); click(o.querySelector('.l2-x')); } } };
    setInterval(() => { const o = [...document.querySelectorAll('.l2-over:not(.out)')].pop(); if (!o || !AUTO.on) return; if (o.classList.contains('sub')) return click(o); if (o.classList.contains('pick')) { const bs = [...o.querySelectorAll('button')]; return click(AUTO.pick.map(r => bs.find(b => r.test(b.textContent))).find(Boolean) || bs[0]); }
      const t = o.querySelector('.l2-ph b'); if (!t || o._busy) return; const k = Object.keys(AUTO.panels).find(k => t.textContent.includes(k)); if (k) { o._busy = 1; AUTO.panels[k](o); } else click(o.querySelector('.l2-pf button, .l2-x')); }, 60);
    window.go = async (area, act, arg) => { if (R3.area !== area) await L2.go(area); await L2.act(act, arg); await W(100); };
  }); return p;
}
module.exports = { enter };
