#!/usr/bin/env node
// Real-world compatibility gate: compile every .mamba file of the sister projects (the SISTERS
// list in scripts/lib.js: the two sites, the playground, mamba-cookout and the original
// private-reference-api) with a given compiler. Any compile failure exits 1.
//
//   node scripts/compat.js [--compiler lib.stage2] [--dir ../other-project]...
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('./lib');

const argv = process.argv.slice(2);
function opt(name, def) { const i = argv.indexOf(name); return i === -1 ? def : argv[i + 1]; }
const compilerDir = path.resolve(B.ROOT, opt('--compiler', 'lib'));
// --baseline DIR: a file only counts as a regression if the baseline compiler accepts it
const baselineDir = opt('--baseline', null) ? path.resolve(B.ROOT, opt('--baseline', null)) : null;
const parser = opt('--parser', undefined); // 'fast' | 'peg' | undefined (the compiler's default)
const dirs = [];
argv.forEach((a, i) => { if (a === '--dir') dirs.push(path.resolve(B.ROOT, argv[i + 1])); });
if (!dirs.length) dirs.push(...B.sisterDirs());

function mambaFiles(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.name.endsWith('.mamba')) out.push(p);
    }
  })(dir);
  return out.sort();
}

const present = dirs.filter((d) => fs.existsSync(d));
if (!present.length) {
  B.log(`compat: no sister projects found (${dirs.map((d) => path.basename(d)).join(', ')}); skipping`);
  process.exit(0);
}

const MS = B.loadCompiler(compilerDir);
const baseline = baselineDir && baselineDir !== compilerDir ? B.loadCompiler(baselineDir) : null;
let total = 0, warnings = 0, preexisting = 0;
const failures = [];
function baselineAccepts(src, file) {
  if (!baseline) return true;
  try { delete global._root_; baseline.js(baseline.compile(baseline.parse(src, { raw: true, optimise: true, filename: file, inputSource: file, typeCheck: 'off' }), { bare: true })); return true; }
  catch (e) { return false; }
}
for (const dir of present) {
  for (const file of mambaFiles(dir)) {
    total++;
    const src = fs.readFileSync(file, 'utf8');
    // Files written in raw ES module syntax are not MambaScript (yet): skip them.
    if (/^\s*(export|import)\s/.test(src)) { preexisting++; continue; }
    try {
      delete global._root_;
      const ast = MS.parse(src, { raw: true, optimise: true, filename: file, inputSource: file, typeCheck: 'warn', warn: () => { warnings++; }, parser });
      MS.js(MS.compile(ast, { bare: true }));
    } catch (e) {
      if (!baselineAccepts(src, file)) { preexisting++; continue; }
      const msg = (e && e.message) || String(e);
      const line = (msg.match(/line (\d+)/) || [])[1];
      failures.push({ file: path.relative(path.dirname(B.ROOT), file) + (line ? `:${line}` : ''), msg: msg.split('\n')[0].slice(0, 160) });
    }
  }
}

B.log(`compat (${path.basename(compilerDir)}${parser ? ', ' + parser + ' parser' : ''}): ${total} files from ${present.map((d) => path.basename(d)).join(', ')}; ${failures.length} failed; ${warnings} type warning(s)${preexisting ? `; ${preexisting} skipped (fail with the baseline compiler too)` : ''}`);
if (failures.length) {
  for (const f of failures) process.stdout.write(`  FAIL ${f.file}\n       ${f.msg}\n`);
  process.exit(1);
}
