#!/usr/bin/env node
// Performance gate for the hand-written parser. Runs scripts/bench.js and fails when
// the fast parser is not clearly faster than the PEG parser or drops below the floors.
//
//   node scripts/perf-gate.js                    gate (exit 1 on failure)
//   node scripts/perf-gate.js --with-typescript  also print TypeScript's transpileModule throughput (informational)
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const MIN_SPEEDUP = 5;        // fast parse throughput must be at least this many times the PEG parser's
const MIN_PARSE_KBPS = 400;   // ...and at least this absolute floor (below the 500 KB/s target to tolerate CI runners)
const MIN_FULL_KBPS = 300;   // parse + type check + compile + print; ~580 KB/s on a desktop after the 2026-12-05 round (docs/perf.md)

const out = path.join(ROOT, 'lib.bench.json');
const r = spawnSync(process.execPath, [path.join(__dirname, 'bench.js'), 'lib', '--parser', 'both', '--json', out], { encoding: 'utf8', cwd: ROOT });
process.stdout.write(r.stdout);
if (r.status !== 0) { process.stderr.write(r.stderr); process.exit(2); }
const report = JSON.parse(fs.readFileSync(out, 'utf8'));
fs.unlinkSync(out);
const fast = report.rows['lib[fast]'], peg = report.rows['lib[peg]'];
const problems = [];
if (!fast || !peg) problems.push('bench did not report both parsers');
else {
  const speedup = fast.parseKBps / peg.parseKBps;
  console.log(`\nfast parse ${fast.parseKBps.toFixed(0)} KB/s = ${speedup.toFixed(1)}x peg (${peg.parseKBps.toFixed(0)} KB/s); fast full compile ${fast.fullKBps.toFixed(0)} KB/s`);
  if (speedup < MIN_SPEEDUP) problems.push(`fast parser is only ${speedup.toFixed(1)}x the PEG parser (minimum ${MIN_SPEEDUP}x)`);
  if (fast.parseKBps < MIN_PARSE_KBPS) problems.push(`fast parse throughput ${fast.parseKBps.toFixed(0)} KB/s is below the ${MIN_PARSE_KBPS} KB/s floor`);
  if (fast.fullKBps < MIN_FULL_KBPS) problems.push(`full compile throughput ${fast.fullKBps.toFixed(0)} KB/s is below the ${MIN_FULL_KBPS} KB/s floor`);
}
if (process.argv.includes('--with-typescript')) {
  const dir = path.join(ROOT, 'lib.bench-ts');
  fs.mkdirSync(dir, { recursive: true });
  spawnSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', '--prefix', dir, 'typescript@5'], { encoding: 'utf8', shell: process.platform === 'win32' });
  try {
    const ts = require(path.join(dir, 'node_modules', 'typescript'));
    const sample = fs.readFileSync(path.join(ROOT, 'vendor', 'estraverse', 'estraverse.js'), 'utf8');
    for (let i = 0; i < 3; i++) ts.transpileModule(sample, { compilerOptions: { target: ts.ScriptTarget.ES2020 } });
    const t = process.hrtime.bigint(); for (let i = 0; i < 5; i++) ts.transpileModule(sample, { compilerOptions: { target: ts.ScriptTarget.ES2020 } });
    const ms = Number(process.hrtime.bigint() - t) / 1e6 / 5;
    console.log(`typescript ${ts.version} transpileModule: ${(sample.length / 1024 / (ms / 1000)).toFixed(0)} KB/s (informational, JavaScript input)`);
  } catch (e) { console.log('typescript comparison unavailable: ' + e.message); }
}
if (problems.length) { for (const p of problems) process.stderr.write(`[perf-gate] FAIL ${p}\n`); process.exit(1); }
console.log('[perf-gate] ok');
