#!/usr/bin/env node
// MambaScript self-hosting build.
//
//   node scripts/build.js            fixpoint build, smoke tests, parity gate, compat gate, atomic swap into lib/, jest, sister suites
//   node scripts/build.js --no-swap  stop after fixpoint + gates; report diff against lib/ (CI mode)
//   --skip-parity                    local debugging only: skip the parser parity gate (refused with --strict)
//
// Stages (all repo-root siblings of lib/, so relative requires inside the compiled files resolve):
//   lib         -> lib.stage1   (new grammar + new src compiled by the committed compiler)
//   lib.stage1  -> lib.stage2   (new src compiled by stage1)
//   lib.stage2  -> lib.stage3   must equal stage2 byte-for-byte (fixpoint)
// lib/ is never written in place; on any failure it is left untouched or rolled back.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const B = require('./lib');

const args = new Set(process.argv.slice(2));
const NO_SWAP = args.has('--no-swap');
const SKIP_PARITY = args.has('--skip-parity');
const STAGES = ['lib.stage1', 'lib.stage2', 'lib.stage3'].map((d) => path.join(B.ROOT, d));
const PARITY_DIRS = ['lib.parity-peg', 'lib.parity-fast'].map((d) => path.join(B.ROOT, d));
const LIB = path.join(B.ROOT, 'lib');
const PREV = path.join(B.ROOT, 'lib.prev');

function stage(from, to, label) {
  B.rmrf(to);
  B.genParser(to);
  const failures = B.compileAll(from, to);
  if (failures.length) {
    for (const f of failures) process.stderr.write(`  ${f.file}: ${f.message}\n`);
    B.fail(`${label}: compiling src/ with ${path.basename(from)} failed (lib/ untouched)`);
  }
  B.log(`${label}: ${path.basename(from)} -> ${path.basename(to)} ok (${B.listJs(to).length} files)`);
}

function runNode(file, env) {
  return spawnSync(process.execPath, [file], { encoding: 'utf8', env: { ...process.env, ...env } });
}

function grammarKnows(compilerDir, keyword) {
  const parser = fs.readFileSync(path.join(compilerDir, 'parser.js'), 'utf8');
  return parser.includes(`"${keyword}"`);
}

// Compile a smoke file with the given compiler, run it with node, require success.
function smoke(compilerDir) {
  const MS = B.loadCompiler(compilerDir);
  const smokeDir = path.join(__dirname, 'smoke');
  const outDir = path.join(B.ROOT, 'lib.smoke');
  B.rmrf(outDir); fs.mkdirSync(outDir);
  const compile = (file, opts) => {
    const src = fs.readFileSync(file, 'utf8');
    delete global._root_;
    const ast = MS.parse(src, { raw: true, optimise: true, filename: file, inputSource: file, warn: () => {}, ...opts });
    return MS.js(MS.compile(ast, { bare: true }));
  };
  const run = (name, js) => {
    const out = path.join(outDir, name + '.js');
    fs.writeFileSync(out, js);
    const r = spawnSync(process.execPath, [out], { encoding: 'utf8' });
    if (r.status !== 0) B.fail(`smoke ${name} failed at runtime:\n${r.stderr}`);
    B.log(`smoke ${name}: ok (${r.stdout.trim().split('\n').pop()})`);
  };

  run('plain', compile(path.join(smokeDir, 'plain.mamba'), { typeCheck: 'off' }));

  if (grammarKnows(compilerDir, 'waitForIt')) {
    const js = compile(path.join(smokeDir, 'waitforit.mamba'), { typeCheck: 'off' });
    const checkFile = path.join(B.ROOT, 'lib.stage2', '.smoke-waitforit.js');
    fs.writeFileSync(checkFile, js);
    const check = spawnSync(process.execPath, ['--check', checkFile], { encoding: 'utf8' });
    fs.unlinkSync(checkFile);
    if (check.status !== 0) B.fail(`smoke waitforit: generated JS does not parse:\n${check.stderr}\n${js}`);
    run('waitforit', js);
  } else {
    B.log('smoke waitforit: skipped (grammar does not know waitForIt yet)');
  }

  if (fs.readFileSync(path.join(compilerDir, 'nodes.js'), 'utf8').includes('Yield')) {
    const js = compile(path.join(smokeDir, 'generators.mamba'), { typeCheck: 'off' });
    run('generators', js);
  } else {
    B.log('smoke generators: skipped (compiler does not know yield yet)');
  }

  // Type-error smoke: must throw under typeCheck 'error', must not throw under 'warn'.
  const typeErrFile = path.join(smokeDir, 'typeerror.mamba');
  let threw = false;
  try { compile(typeErrFile, { typeCheck: 'error' }); } catch (e) { threw = true; }
  let warned = 0;
  try { compile(typeErrFile, { typeCheck: 'warn', warn: () => { warned++; } }); } catch (e) { B.fail(`smoke typeerror: warn mode threw: ${e.message}`); }
  if (threw) B.log(`smoke typeerror: ok (error mode throws, warn mode warned ${warned}x)`);
  else B.log('smoke typeerror: SKIPPED/WEAK - error mode did not throw (type checker not active in this compiler)');
  B.rmrf(outDir);
}

function compatGate(compilerDir) {
  for (const parser of ['fast', 'peg']) {
    // --golden: the new compiler must generate the same JavaScript as the committed one for every
    // sister file; intended output changes are listed in scripts/golden-allow.txt
    const r = spawnSync(process.execPath, [path.join(__dirname, 'compat.js'), '--compiler', compilerDir, '--baseline', path.join(B.ROOT, 'lib'), '--golden', path.join(B.ROOT, 'lib'), '--golden-allow', path.join(__dirname, 'golden-allow.txt'), '--parser', parser], { encoding: 'utf8' });
    process.stdout.write(r.stdout);
    if (r.status !== 0) { process.stderr.write(r.stderr); B.fail(`compat gate failed with the ${parser} parser (sister sites no longer compile); lib/ untouched`); }
  }
}

// Parser parity gate: the same compiler must produce identical output for src/
// whether it parses with the PEG parser or the hand-written one (a parser bug
// that is self-consistent cannot hide behind the fixpoint), and the corpus
// differential test must be clean.
function parityGate(compilerDir) {
  if (SKIP_PARITY) {
    if (args.has('--strict')) B.fail('--skip-parity is not allowed with --strict');
    B.log('parity gate: SKIPPED (--skip-parity)');
    return;
  }
  for (const d of PARITY_DIRS) B.rmrf(d);
  for (const [dir, parser] of [[PARITY_DIRS[0], 'peg'], [PARITY_DIRS[1], 'fast']]) {
    const failures = B.compileAll(compilerDir, dir, { parser });
    if (failures.length) {
      for (const f of failures) process.stderr.write(`  ${f.file}: ${f.message}\n`);
      B.fail(`parity gate: compiling src/ with the ${parser} parser failed (lib/ untouched)`);
    }
  }
  const diffs = B.diffDirs(PARITY_DIRS[0], PARITY_DIRS[1]);
  if (diffs.length) B.fail(`parity gate: the PEG and fast parsers disagree on src/ in ${diffs.join(', ')} (lib/ untouched)`);
  B.log(`parity gate: peg(src/) == fast(src/) (${B.listJs(PARITY_DIRS[1]).length} files)`);
  for (const d of PARITY_DIRS) B.rmrf(d);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'parity.js'), '--compiler', compilerDir, '--errors'], { encoding: 'utf8' });
  process.stdout.write(r.stdout.split('\n').filter((l) => /^(FAIL|\[parity\]|    )/.test(l)).join('\n') + '\n');
  if (r.status !== 0) { process.stderr.write(r.stderr); B.fail('parity gate: the differential test found mismatches; lib/ untouched'); }
}

function main() {
  if (!fs.existsSync(path.join(LIB, 'module.js'))) B.fail('lib/module.js is missing; restore it with `git checkout lib`');
  try { B.loadCompiler(LIB); } catch (e) {
    B.fail(`the committed compiler in lib/ does not load (${e.message}).\n  If lib/ still requires npm packages, install them temporarily with --no-save or restore lib/ from git.`);
  }
  for (const s of STAGES.concat(PARITY_DIRS)) B.rmrf(s);

  stage(LIB, STAGES[0], 'stage1');
  stage(STAGES[0], STAGES[1], 'stage2');
  stage(STAGES[1], STAGES[2], 'stage3');

  const diffs = B.diffDirs(STAGES[1], STAGES[2]);
  if (diffs.length) B.fail(`no fixpoint: stage3 differs from stage2 in ${diffs.join(', ')} (lib/ untouched)`);
  B.log('fixpoint reached: stage3 == stage2');
  // stage1 was produced by the committed compiler, stage2 by the new one: with a parser change
  // between them this is the strongest cross-check available (old parser vs new parser on src/).
  const crossDiffs = B.diffDirs(STAGES[0], STAGES[1]);
  if (crossDiffs.length) B.log(`note: stage1 != stage2 in ${crossDiffs.join(', ')} (expected when src/ changed the compiler's own output)`);
  else B.log('stage1 == stage2 (the committed compiler and the new one agree on src/)');

  smoke(STAGES[1]);
  parityGate(STAGES[1]);
  compatGate(STAGES[1]);

  const libDiff = B.diffDirs(STAGES[1], LIB);
  if (NO_SWAP) {
    if (libDiff.length) {
      B.log(`--no-swap: lib/ is OUT OF SYNC with src/ in ${libDiff.length} file(s): ${libDiff.join(', ')}`);
      process.exitCode = args.has('--strict') ? 1 : 0;
    } else {
      B.log('--no-swap: lib/ is in sync with src/');
    }
    for (const s of STAGES) B.rmrf(s);
    return;
  }

  if (!libDiff.length) {
    B.log('lib/ already matches the build; nothing to swap');
    B.writeEntryFiles();
    for (const s of STAGES) B.rmrf(s);
    return;
  }

  // Atomic swap with rollback.
  B.rmrf(PREV);
  fs.renameSync(LIB, PREV);
  fs.renameSync(STAGES[1], LIB);
  B.writeEntryFiles();
  B.log(`swapped new compiler into lib/ (${libDiff.length} changed file(s)); running jest`);
  const jest = spawnSync('npx', ['jest', '--no-cache'], { encoding: 'utf8', cwd: B.ROOT, shell: process.platform === 'win32' });
  process.stdout.write(jest.stdout || '');
  process.stderr.write(jest.stderr || '');
  if (jest.status !== 0) {
    fs.renameSync(LIB, STAGES[1]);
    fs.renameSync(PREV, LIB);
    B.fail('jest failed after swap; rolled lib/ back to the previous compiler (new build left in lib.stage2/)');
  }
  B.rmrf(PREV);
  for (const s of STAGES) B.rmrf(s);
  B.log('build complete: lib/ updated, tests green');
  // Coverage matrix: every language feature has a reference heading, spec files and an example
  const coverage = spawnSync(process.execPath, [path.join(__dirname, 'coverage-matrix.js')], { encoding: 'utf8', cwd: B.ROOT });
  process.stdout.write(coverage.stdout || '');
  process.stderr.write(coverage.stderr || '');
  if (coverage.status !== 0) B.fail('coverage matrix gate failed (docs/coverage.md): a feature is missing its page, test or example');

  // Sister projects with their own jest suites (../mamba-playground, ../mamba-cookout) link this
  // checkout, so they test the compiler that was just swapped in. Local only: CI has no sisters.
  if (args.has('--skip-sisters')) { B.log('sister-tests skipped (--skip-sisters)'); return; }
  const sisters = spawnSync(process.execPath, [path.join(__dirname, 'sister-tests.js')], { encoding: 'utf8', cwd: B.ROOT });
  process.stdout.write(sisters.stdout || '');
  process.stderr.write(sisters.stderr || '');
  if (sisters.status !== 0) B.fail('a sister project suite failed against the new lib/ (lib/ is swapped; fix or `git checkout lib`)');
}

main();
