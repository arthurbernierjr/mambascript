#!/usr/bin/env node
// Where does a compile spend its time? Two views over the repository corpus (src/ + examples/):
//
//   1. stage split: parse | optimise | type-walk | compile (CS AST -> JS AST) | codegen (escodegen),
//      measured by timing the public API with the stages switched on one by one
//   2. hot functions: a V8 CPU profile of the full compile, aggregated by function and by file
//
//   node scripts/profile.js [--compiler DIR] [--parser fast|peg] [--rounds N] [--top N] [--json FILE] [DIR...]
//   npm run profile
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
function opt(name, def) { const i = argv.indexOf(name); return i === -1 ? def : argv[i + 1]; }
const parser = opt('--parser', undefined);
const rounds = parseInt(opt('--rounds', '6'), 10);
const top = parseInt(opt('--top', '25'), 10);
const jsonOut = opt('--json', null);
const child = argv.includes('--child');
const compilerDir = path.resolve(ROOT, opt('--compiler', 'lib')); // another compiler directory, e.g. lib.scratch
const skipNext = new Set(['--parser', '--rounds', '--top', '--json', '--compiler']);
const dirs = argv.filter((a, i) => !a.startsWith('--') && !skipNext.has(argv[i - 1])).map((d) => path.resolve(ROOT, d));
if (!dirs.length) dirs.push(path.join(ROOT, 'src'), path.join(ROOT, 'examples'));

const files = [];
for (const d of dirs) {
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p); else if (e.name.endsWith('.mamba')) files.push({ f: p, src: fs.readFileSync(p, 'utf8') });
    }
  })(d);
}
const MS = require(path.join(compilerDir, 'module'));
const base = (x) => ({ raw: true, filename: x.f, inputSource: x.f, parser, warn: () => {} });
const stages = {
  parse: (x) => { delete global._root_; MS.parse(x.src, Object.assign(base(x), { optimise: false, typeCheck: 'off' })); },
  parseOpt: (x) => { delete global._root_; MS.parse(x.src, Object.assign(base(x), { optimise: true, typeCheck: 'off' })); },
  parseOptType: (x) => { delete global._root_; MS.parse(x.src, Object.assign(base(x), { optimise: true, typeCheck: 'warn' })); },
};
const full = (x) => { delete global._root_; return MS.js(MS.compile(MS.parse(x.src, Object.assign(base(x), { optimise: true, typeCheck: 'warn' })), { bare: true })); };
const usable = files.filter((x) => { try { full(x); return true; } catch (e) { return false; } });
const bytes = usable.reduce((s, x) => s + x.src.length, 0);

if (child) {
  // the profiled run: full compiles only, several rounds
  for (let r = 0; r < rounds; r++) for (const x of usable) full(x);
  process.exit(0);
}

const now = () => Number(process.hrtime.bigint()) / 1e6;
function time(fn) {
  const t = now();
  for (const x of usable) fn(x);
  return now() - t;
}
// ---- 1. stage split (min over rounds, each stage set measured whole-corpus) ----
const asts = usable.map((x) => { delete global._root_; return MS.parse(x.src, Object.assign(base(x), { optimise: true, typeCheck: 'warn' })); });
const jsAsts = asts.map((ast) => MS.compile(ast, { bare: true }));
const measure = { parse: [], parseOpt: [], parseOptType: [], compile: [], codegen: [], full: [] };
for (let r = 0; r < rounds + 1; r++) {
  for (const k of ['parse', 'parseOpt', 'parseOptType']) measure[k].push(time(stages[k]));
  let t = now(); for (let i = 0; i < usable.length; i++) { delete global._root_; MS.compile(asts[i], { bare: true }); } measure.compile.push(now() - t);
  t = now(); for (const j of jsAsts) MS.js(j); measure.codegen.push(now() - t);
  measure.full.push(time(full));
}
const min = (a) => Math.min.apply(null, a.slice(1)); // drop the warm-up round
const parse = min(measure.parse), optimise = Math.max(0, min(measure.parseOpt) - parse), typeWalk = Math.max(0, min(measure.parseOptType) - min(measure.parseOpt));
const compile = min(measure.compile), codegen = min(measure.codegen), fullT = min(measure.full);
const split = { parse, optimise, typeWalk, compile, codegen };
const sum = Object.values(split).reduce((a, b) => a + b, 0);
console.log(`${usable.length} files, ${(bytes / 1024).toFixed(0)} KB; parser ${parser || MS.defaultParser || 'default'}; node ${process.version}; min of ${rounds} rounds`);
console.log(`full compile: ${fullT.toFixed(0)} ms = ${(bytes / 1024 / (fullT / 1000)).toFixed(0)} KB/s`);
console.log('stage split (whole corpus):');
for (const [k, v] of Object.entries(split)) console.log(`  ${k.padEnd(10)} ${v.toFixed(0).padStart(6)} ms  ${(100 * v / sum).toFixed(1).padStart(5)}%`);

// ---- 2. CPU profile of the full compile ----
const profDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mamba-prof-'));
const r = spawnSync(process.execPath, ['--cpu-prof', `--cpu-prof-dir=${profDir}`, __filename, '--child', '--rounds', String(rounds), '--compiler', compilerDir, ...(parser ? ['--parser', parser] : []), ...dirs], { encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
const profFile = fs.readdirSync(profDir).find((f) => f.endsWith('.cpuprofile'));
const prof = JSON.parse(fs.readFileSync(path.join(profDir, profFile), 'utf8'));
fs.rmSync(profDir, { recursive: true, force: true });
const byId = new Map(prof.nodes.map((n) => [n.id, n]));
const self = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i], dt = prof.timeDeltas[i] || 0;
  self.set(id, (self.get(id) || 0) + dt);
}
const total = prof.endTime - prof.startTime;
const byFn = new Map(), byFile = new Map();
for (const [id, us] of self) {
  const cf = byId.get(id).callFrame;
  const file = cf.url ? path.relative(ROOT, cf.url.replace('file://', '')) : `(${cf.functionName || 'native'})`;
  const key = `${cf.functionName || '(anonymous)'}  ${file}:${cf.lineNumber + 1}`;
  byFn.set(key, (byFn.get(key) || 0) + us);
  const fileKey = file.startsWith('(') ? file : file.split(':')[0];
  byFile.set(fileKey, (byFile.get(fileKey) || 0) + us);
}
const rank = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
console.log(`\nCPU profile of ${rounds} full-compile rounds (${(total / 1000).toFixed(0)} ms sampled), self time by file:`);
for (const [f, us] of rank(byFile).slice(0, 12)) console.log(`  ${(100 * us / total).toFixed(1).padStart(5)}%  ${f}`);
console.log(`\ntop ${top} functions by self time:`);
for (const [k, us] of rank(byFn).slice(0, top)) console.log(`  ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ files: usable.length, bytes, fullMs: fullT, kbps: bytes / 1024 / (fullT / 1000), split, byFile: rank(byFile).slice(0, 30), byFunction: rank(byFn).slice(0, 100) }, null, 2));
