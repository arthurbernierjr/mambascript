#!/usr/bin/env node
// Compiler benchmark: load time, parse and full-compile throughput over the
// repository's own sources (src/ + examples/), plus the largest single file.
//
//   npm run bench                 use lib/
//   node scripts/bench.js DIR     use another compiler directory (e.g. lib.prev, or a copy)
//   node scripts/bench.js A B     compare two compiler directories, interleaved
//   --parser fast|peg|both       which parser(s) to time (default both); --json FILE writes the numbers
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
function opt(name, def) { const i = argv.indexOf(name); return i === -1 ? def : argv[i + 1]; }
const jsonOut = opt('--json', null);
const parserArg = opt('--parser', 'both'); // fast | peg | both (both = every parser the compiler offers)
const positional = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--json' && argv[i - 1] !== '--parser');
const dirs = positional.map((d) => path.resolve(ROOT, d));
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
// one row per (compiler dir, parser)
const compilers = [];
for (const d of dirs) {
  const MS = require(path.join(d, 'module'));
  const label = path.relative(ROOT, d) || d;
  const available = MS.parsers ? Object.keys(MS.parsers) : [undefined];
  const wanted = parserArg === 'both' ? available : [parserArg];
  for (const p of wanted) compilers.push({ name: p ? `${label}[${p}]` : label, dir: label, parser: p, MS });
}
const parse = (c, x) => { delete global._root_; return c.MS.parse(x.src, { raw: true, optimise: false, typeCheck: 'off', filename: x.f, inputSource: x.f, parser: c.parser }); };
const full = (c, x) => { delete global._root_; return c.MS.js(c.MS.compile(c.MS.parse(x.src, { raw: true, optimise: true, typeCheck: 'warn', warn: () => {}, filename: x.f, inputSource: x.f, parser: c.parser }), { bare: true })); };
const usable = files.filter((x) => compilers.every((c) => { try { full(c, x); return true; } catch (e) { return false; } }));
const bytes = usable.reduce((s, x) => s + x.src.length, 0);
const biggest = usable.reduce((a, b) => (b.src.length > a.src.length ? b : a));
const min = (a) => Math.min.apply(null, a);

console.log(`${usable.length} files, ${(bytes / 1024).toFixed(0)} KB of MambaScript; node ${process.version}`);
for (const c of compilers) {
  const loads = [];
  for (let i = 0; i < 5; i++) {
    const r = spawnSync(process.execPath, ['-e', `const t=process.hrtime.bigint();require(${JSON.stringify(path.join(ROOT, c.dir, 'module'))});console.log(Number(process.hrtime.bigint()-t)/1e6)`], { encoding: 'utf8' });
    loads.push(parseFloat(r.stdout));
  }
  c.load = min(loads);
}
const ROUNDS = 8, WARM = 2;
const t = {};
for (const c of compilers) t[c.name] = { parse: [], full: [], big: [] };
for (let r = 0; r < ROUNDS + WARM; r++) {
  for (const c of compilers) {
    let a = process.hrtime.bigint(); for (const x of usable) parse(c, x); const p = Number(process.hrtime.bigint() - a) / 1e6;
    a = process.hrtime.bigint(); for (const x of usable) full(c, x); const f = Number(process.hrtime.bigint() - a) / 1e6;
    a = process.hrtime.bigint(); full(c, biggest); const b = Number(process.hrtime.bigint() - a) / 1e6;
    if (r >= WARM) { t[c.name].parse.push(p); t[c.name].full.push(f); t[c.name].big.push(b); }
  }
}
const pad = (s, n) => String(s).padStart(n);
const kbps = (ms) => bytes / 1024 / (ms / 1000);
console.log(`\n${'compiler'.padEnd(16)} ${pad('load', 8)} ${pad('parse', 10)} ${pad('parse KB/s', 11)} ${pad('compile', 10)} ${pad('KB/s', 7)}   ${path.relative(ROOT, biggest.f)} (${(biggest.src.length / 1024).toFixed(0)} KB)`);
const report = { files: usable.length, bytes, rows: {} };
for (const c of compilers) {
  const s = t[c.name];
  report.rows[c.name] = { load: c.load, parseMs: min(s.parse), parseKBps: kbps(min(s.parse)), fullMs: min(s.full), fullKBps: kbps(min(s.full)), biggestMs: min(s.big) };
  console.log(`${c.name.padEnd(16)} ${pad(c.load.toFixed(0) + ' ms', 8)} ${pad(min(s.parse).toFixed(0) + ' ms', 10)} ${pad(kbps(min(s.parse)).toFixed(0), 11)} ${pad(min(s.full).toFixed(0) + ' ms', 10)} ${pad(kbps(min(s.full)).toFixed(0), 7)}   ${min(s.big).toFixed(0)} ms`);
}
console.log('\n(best of 8 rounds after 2 warm-up; "compile" = parse + type check + compile + print)');
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));
