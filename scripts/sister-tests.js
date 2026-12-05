#!/usr/bin/env node
// Run the jest suites of the sister projects that have one (SISTERS in scripts/lib.js) against the
// compiler in lib/. They link this checkout (`"mambascript": "file:../mambascript"`), so whatever
// `npm run build` just swapped in is what they test. Projects that are absent or not installed are
// skipped; the build calls this after its own jest run, CI has no sisters and logs the skip.
//
//   node scripts/sister-tests.js            every sister with tests, every parser it lists
//   node scripts/sister-tests.js --quick    the default parser only
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const B = require('./lib');

const quick = process.argv.includes('--quick');
let ran = 0, failed = 0;
for (const sister of B.SISTERS.filter((s) => s.tests)) {
  const dir = path.resolve(B.ROOT, sister.dir);
  const name = path.basename(dir);
  if (!fs.existsSync(path.join(dir, 'package.json'))) { B.log(`sister-tests: ${name} not present; skipped`); continue; }
  if (!fs.existsSync(path.join(dir, 'node_modules'))) { B.log(`sister-tests: ${name} has no node_modules (run npm install there); skipped`); continue; }
  const parsers = quick ? [undefined] : (sister.parsers || [undefined]);
  for (const parser of parsers) {
    const env = Object.assign({}, process.env, parser ? { MAMBA_PARSER: parser } : {});
    const started = Date.now();
    const r = spawnSync('npx', ['jest', '--no-cache', '--silent'], { cwd: dir, env, encoding: 'utf8' });
    ran++;
    const summary = (r.stderr.match(/Tests:.*$/m) || [r.status === 0 ? 'ok' : 'failed'])[0];
    const label = `${name}${parser ? ` [${parser}]` : ''}`;
    if (r.status === 0) B.log(`sister-tests: ${label}: ${summary} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
    else { failed++; process.stderr.write(r.stderr.split('\n').filter((l) => /●|✕|Tests:|Error/.test(l)).slice(0, 40).join('\n') + '\n'); B.log(`sister-tests: ${label}: FAILED`); }
  }
}
if (!ran) B.log('sister-tests: no sister project with a test suite found; skipping');
process.exit(failed ? 1 : 0);
