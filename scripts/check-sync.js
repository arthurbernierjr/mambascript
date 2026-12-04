#!/usr/bin/env node
// Fails when the committed lib/ is not what compiling src/ with lib/ itself produces.
'use strict';
const path = require('path');
const B = require('./lib');

const LIB = path.join(B.ROOT, 'lib');
const OUT = path.join(B.ROOT, 'lib.stage1');

B.rmrf(OUT);
B.genParser(OUT);
const failures = B.compileAll(LIB, OUT, { keepGoing: true });
for (const f of failures) process.stderr.write(`  ${f.file}: ${f.message}\n`);
if (failures.length) B.fail('src/ does not compile with the committed lib/');

const diffs = B.diffDirs(OUT, LIB, { ignoreTrailingWs: true });
B.rmrf(OUT);
if (diffs.length) {
  B.fail(`lib/ is out of sync with src/ in ${diffs.length} file(s):\n  ${diffs.join('\n  ')}\nRun: node scripts/build.js`);
}
B.log('lib/ is in sync with src/');
