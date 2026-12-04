#!/usr/bin/env node
// Compiler benchmark: load time, parse and full-compile throughput over the
// repository's own sources (src/ + examples/), plus the largest single file.
//
//   npm run bench                 use lib/
//   node scripts/bench.js DIR     use another compiler directory (e.g. lib.prev, or a copy)
//   node scripts/bench.js A B     compare two compiler directories, interleaved
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const dirs = process.argv.slice(2).map((d) => path.resolve(ROOT, d));
if (!dirs.length) dirs.push(path.join(ROOT, 'lib'));

const files = [];
for (const d of ['src', 'examples']) {
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p); else if (e.name.endsWith('.mamba')) files.push({ f: p, src: fs.readFileSync(p, 'utf8') });
    }
  })(path.join(ROOT, d));
}
const compilers = dirs.map((d) => ({ name: path.relative(ROOT, d) || d, MS: require(path.join(d, 'module')) }));
const parse = (MS, x) => { delete global._root_; return MS.parse(x.src, { raw: true, optimise: false, typeCheck: 'off', filename: x.f, inputSource: x.f }); };
const full = (MS, x) => { delete global._root_; return MS.js(MS.compile(MS.parse(x.src, { raw: true, optimise: true, typeCheck: 'warn', warn: () => {}, filename: x.f, inputSource: x.f }), { bare: true })); };
const usable = files.filter((x) => compilers.every((c) => { try { full(c.MS, x); return true; } catch (e) { return false; } }));
const bytes = usable.reduce((s, x) => s + x.src.length, 0);
const biggest = usable.reduce((a, b) => (b.src.length > a.src.length ? b : a));
const min = (a) => Math.min.apply(null, a);

console.log(`${usable.length} files, ${(bytes / 1024).toFixed(0)} KB of MambaScript; node ${process.version}`);
for (const c of compilers) {
  const loads = [];
  for (let i = 0; i < 5; i++) {
    const r = spawnSync(process.execPath, ['-e', `const t=process.hrtime.bigint();require(${JSON.stringify(path.join(ROOT, c.name, 'module'))});console.log(Number(process.hrtime.bigint()-t)/1e6)`], { encoding: 'utf8' });
    loads.push(parseFloat(r.stdout));
  }
  c.load = min(loads);
}
const ROUNDS = 8, WARM = 2;
const t = {};
for (const c of compilers) t[c.name] = { parse: [], full: [], big: [] };
for (let r = 0; r < ROUNDS + WARM; r++) {
  for (const c of compilers) {
    let a = process.hrtime.bigint(); for (const x of usable) parse(c.MS, x); const p = Number(process.hrtime.bigint() - a) / 1e6;
    a = process.hrtime.bigint(); for (const x of usable) full(c.MS, x); const f = Number(process.hrtime.bigint() - a) / 1e6;
    a = process.hrtime.bigint(); full(c.MS, biggest); const b = Number(process.hrtime.bigint() - a) / 1e6;
    if (r >= WARM) { t[c.name].parse.push(p); t[c.name].full.push(f); t[c.name].big.push(b); }
  }
}
const pad = (s, n) => String(s).padStart(n);
console.log(`\n${'compiler'.padEnd(14)} ${pad('load', 8)} ${pad('parse', 10)} ${pad('compile', 10)} ${pad('KB/s', 7)}   ${path.relative(ROOT, biggest.f)} (${(biggest.src.length / 1024).toFixed(0)} KB)`);
for (const c of compilers) {
  const s = t[c.name];
  console.log(`${c.name.padEnd(14)} ${pad(c.load.toFixed(0) + ' ms', 8)} ${pad(min(s.parse).toFixed(0) + ' ms', 10)} ${pad(min(s.full).toFixed(0) + ' ms', 10)} ${pad((bytes / 1024 / (min(s.full) / 1000)).toFixed(0), 7)}   ${min(s.big).toFixed(0)} ms`);
}
console.log('\n(best of 8 rounds after 2 warm-up; "compile" = parse + type check + compile + print)');
