#!/usr/bin/env node
/* The Meridian's tests.  node tests/run.js [words to match]   e.g.  node tests/run.js level3   or   node tests/run.js "level2 good"
   Each case plays the real game in its own browser. Several run at once; a case that needs 3D counts double. */
const fs = require('fs'), path = require('path'), os = require('os'), { Case } = require('./lib');
const words = process.argv.slice(2).join(' ').toLowerCase().split(/\s+/).filter(Boolean), slots = Math.max(2, Math.min(8, +process.env.JOBS || os.cpus().length));
const all = []; for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort()) { const suite = f.replace('.test.js', ''), M = require('./' + f); for (const [name, fn] of Object.entries(M)) all.push({ name: suite + ' · ' + name, fn, cost: fn.gl ? 2 : 1 }); }
const todo = all.filter(c => words.every(w => c.name.toLowerCase().includes(w))); let used = 0, failed = 0, done = 0; const t0 = Date.now();
if (!todo.length) { console.log('No test matches. There are:\n  ' + all.map(c => c.name).join('\n  ')); process.exit(2); }
async function one(c) {
  const t = new Case(c.name), s = Date.now(); let timer;
  try { await Promise.race([c.fn(t), new Promise((_, j) => { timer = setTimeout(() => j(new Error('took over 100 seconds')), 100000); })]); if (!t.n) t.fails.push('checked nothing'); } catch (e) { t.fails.push('stopped  → ' + String(e.message).slice(0, 400)); }
  clearTimeout(timer); await t.close(); done++; if (t.fails.length) failed++;
  console.log(`${t.fails.length ? 'FAIL' : 'ok  '} ${c.name}  (${t.n} checks, ${((Date.now() - s) / 1000).toFixed(0)}s)` + t.fails.map(f => '\n       ' + f).join(''));
}
(function next() {
  while (todo.length) { const i = todo.findIndex(c => used + c.cost <= slots); if (i < 0) break; const c = todo.splice(i, 1)[0]; used += c.cost; one(c).then(() => { used -= c.cost; next(); }); }
  if (!todo.length && !used) { console.log(`\n${done - failed} of ${done} passed in ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(failed ? 1 : 0); }
})();
