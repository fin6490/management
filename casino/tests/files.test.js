// the files themselves: nothing missing, nothing left out, nothing secret
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), { ROOT } = require('./lib');
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const scripts = () => [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
exports['every script is listed and loads'] = async t => {
  const js = walk('js').filter(f => f.endsWith('.js')), used = scripts(), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  t.ok('every script in the page exists', used.every(f => js.includes(f)), used.filter(f => !js.includes(f)));
  t.ok('every script on disk is in the page', js.every(f => used.includes(f)), js.filter(f => !used.includes(f)));
  t.ok('every script and stylesheet is saved for offline', [...used, ...walk('css')].every(f => sw.includes(`'${f}'`)), [...used, ...walk('css')].filter(f => !sw.includes(`'${f}'`)));
  for (const f of js) { try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { t.ok(f + ' parses', false, String(e.stderr)); } }
  t.ok('no API key in the source', !js.some(f => /sk-ant-[a-z0-9]{6}/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))));
};
const build = (tool, args) => { const out = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-')); execFileSync('python3', [path.join(ROOT, 'tools', tool), path.join(out, 'play'), ...args], { stdio: 'pipe' }); return out; };
exports['the website copy builds and runs'] = async t => {
  const out = build('build-host.py', ['https://example.test/chat', 'anon', '../bridge.js']);
  try { fs.writeFileSync(path.join(out, 'bridge.js'), ''); const p = await t.open({ url: 'file://' + path.join(out, 'play', 'index.html') });
    t.ok('starts a game', await p.evaluate(() => Router.screen === 'world'));
    t.ok('a visitor is not the owner', await p.evaluate(() => !App.isOwner()));
    await p.evaluate(() => Screens.menu()); t.ok('a visitor sees no Level 2 or 3 demo', await p.evaluate(() => document.querySelector('.modal-bg') && !/demo/i.test(document.querySelector('.modal-bg').innerText)));
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
};
exports['the private copy builds and runs'] = async t => {
  const out = build('build-artifact.py', []);
  try { const html = fs.readFileSync(path.join(out, 'play', 'index.html'), 'utf8'); t.ok('no service worker or manifest', !/manifest/.test(html) && !fs.existsSync(path.join(out, 'play', 'sw.js')));
    const p = await t.open({ url: 'file://' + path.join(out, 'play', 'index.html') }); t.ok('starts a game', await p.evaluate(() => Router.screen === 'world'));
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
};
exports['no two animations share a name (the later one would quietly win)'] = async t => {
  const dir = path.join(__dirname, '..', 'css'), seen = {}, twice = []; for (const f of fs.readdirSync(dir)) for (const [, n] of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/@keyframes\s+([\w-]+)/g)) { if (seen[n]) twice.push(`${n}: ${seen[n]} and ${f}`); seen[n] = f; }
  t.ok('all different', !twice.length, twice);
};
