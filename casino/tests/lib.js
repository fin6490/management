// Opens the game in a real browser for a test. Playwright is the only thing needed (npm i -g playwright).
const path = require('path');
let pw; for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(m); break; } catch (e) { } }
if (!pw) { console.error('These tests need Playwright: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
const ROOT = path.dirname(__dirname);
const PAGE = process.env.PAGE || 'file://' + path.join(ROOT, 'index.html');

// one test case's world: t.open() a game, t.ok(what, passed, detail) to check something
class Case {
  constructor(name) { this.name = name; this.fails = []; this.n = 0; this.browsers = []; this.pages = []; }
  ok(what, pass, detail) { this.n++; if (!pass) this.fails.push(what + (detail === undefined ? '' : '  → ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400))); return !!pass; }
  // gl: Level 3 needs 3D. state: code run on the new game (as s) before it starts. start: false stops at the title.
  async open({ phone = false, w = 1100, h = 740, gl = false, mode = 'career', state = '', start = true, url = PAGE, init } = {}) {
    const b = await pw.chromium.launch({ args: gl ? ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] : [] }); this.browsers.push(b);
    const c = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: w, height: h } });
    if (init) await c.addInitScript(init);
    const home = /^http/.test(PAGE) ? new URL(PAGE).origin + '/' : null; // PAGE=http://localhost:8000/ plays a served copy, pictures and all
    await c.route(/^https?:/, r => home && r.request().url().startsWith(home) ? r.continue() : r.abort()); // a test never talks to the outside
    const p = await c.newPage(); p.errs = []; this.pages.push(p);
    p.on('pageerror', e => p.errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load|CORS policy/.test(m.text())) p.errs.push(m.text().slice(0, 300)); });
    await p.goto(url); await p.evaluate(() => { window.W = ms => new Promise(r => setTimeout(r, ms)); });
    if (start) await p.evaluate(([mode, state]) => { const s = App.defaultState(mode, 'Tess'); Object.assign(s.settings, { speed: 'turbo', sound: false, ambient: false, music: false }); new Function('s', state)(s); App.start(s, 1); Router.go('world'); }, [mode, state]);
    return p;
  }
  async close() { for (const p of this.pages) if (p.errs.length) this.fails.push('errors on the page  → ' + p.errs.slice(0, 3).join(' ; ')); for (const b of this.browsers) await b.close().catch(() => { }); }
}
module.exports = { Case, ROOT, PAGE };
