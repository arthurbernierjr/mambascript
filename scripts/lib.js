// Shared helpers for the MambaScript build scripts. Node builtins only.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const PEGJS = path.join(ROOT, 'scripts', 'peg-parser.mamba');
const GRAMMAR = path.join(SRC, 'grammar.pegjs');

function log(msg) { process.stdout.write(`[mamba-build] ${msg}\n`); }
function fail(msg) { process.stderr.write(`[mamba-build] ERROR: ${msg}\n`); process.exit(1); }

function writeAtomic(file, contents) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, contents);
  fs.renameSync(tmp, file);
}

function rmrf(dir) { fs.rmSync(dir, { recursive: true, force: true }); }

// Every compiler source except the parser placeholder (lib/parser.js is generated from the grammar).
function sourceFiles() {
  return fs.readdirSync(SRC)
    .filter((f) => f.endsWith('.mamba') && f !== 'parser.mamba')
    .sort();
}

// Generate <outDir>/parser.js from src/grammar.pegjs with the vendored pegjs.
function genParser(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'mamba'), PEGJS], {
    input: fs.readFileSync(GRAMMAR),
    maxBuffer: 64 * 1024 * 1024,
    encoding: 'utf8'
  });
  if (r.status !== 0) throw new Error(`pegjs failed:\n${r.stderr}`);
  writeAtomic(path.join(outDir, 'parser.js'), r.stdout);
}

// Load the compiler living in compilerDir (absolute path => its own require-cache entries).
function loadCompiler(compilerDir) {
  const mod = path.join(path.resolve(compilerDir), 'module');
  try {
    return require(mod);
  } catch (e) {
    throw new Error(`cannot load compiler from ${compilerDir}: ${e.message}`);
  }
}

// Compile every src/*.mamba with the compiler in compilerDir into outDir.
function compileAll(compilerDir, outDir, opts = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const MS = loadCompiler(compilerDir);
  const failures = [];
  for (const f of sourceFiles()) {
    const file = path.join(SRC, f);
    const src = fs.readFileSync(file, 'utf8');
    try {
      // Pre-2.0 compilers leak the type-walker root scope between parses in one process.
      delete global._root_;
      const ast = MS.parse(src, { optimise: true, raw: false, typeCheck: 'off', filename: file, inputSource: file, parser: opts.parser });
      const js = MS.js(MS.compile(ast, { bare: true }));
      writeAtomic(path.join(outDir, f.replace(/\.mamba$/, '.js')), js);
    } catch (e) {
      failures.push({ file: f, message: e.message || String(e) });
      if (!opts.keepGoing) break;
    }
  }
  return failures;
}

function listJs(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
}

// Byte-for-byte (optionally trailing-whitespace-insensitive) comparison of two output dirs.
function diffDirs(a, b, { ignoreTrailingWs = false } = {}) {
  const norm = (s) => (ignoreTrailingWs ? s.replace(/[ \t]+$/gm, '') : s);
  const names = new Set([...listJs(a), ...listJs(b)]);
  const diffs = [];
  for (const n of names) {
    const fa = path.join(a, n), fb = path.join(b, n);
    if (!fs.existsSync(fa) || !fs.existsSync(fb)) { diffs.push(`${n} (only in ${fs.existsSync(fa) ? a : b})`); continue; }
    if (norm(fs.readFileSync(fa, 'utf8')) !== norm(fs.readFileSync(fb, 'utf8'))) diffs.push(n);
  }
  return diffs;
}

function writeEntryFiles() {
  const entries = {
    'decision.js': "// Expose the Decision element builder. Example    require('mambascript/decision')\nmodule.exports = require('./lib/decision');\n",
    'stdlib.js': "// Expose the collection and utility functions. Example    require('mambascript/stdlib')\nmodule.exports = require('./lib/underscore');\n",
    'mambaview.js': "// Expose the HTML template engine. Example    require('mambascript/mambaview')\nmodule.exports = require('./lib/black');\n"
  };
  for (const [name, body] of Object.entries(entries)) writeAtomic(path.join(ROOT, name), body);
}

// Sister projects written in MambaScript, relative to ROOT. They are compiled by the compat and
// parity gates and, when they carry a jest suite, run by scripts/sister-tests.js. Absent ones are
// skipped (GitHub CI has none of them).
const SISTERS = [
  { dir: '../mambascript.org' },
  { dir: '../bigpoppacode.io' },
  { dir: '../mamba-playground', tests: true },
  { dir: '../mamba-cookout', tests: true, parsers: ['fast', 'peg'] },
  // the full-stack standard (Express 5 API + Decision/React client), with its supertest/jsdom/Playwright suite
  { dir: '../mamba-goat-cafe', tests: true },
  // the static standard (three gift sites, MambaView pages + browser scripts): compile-only here, its
  // own `npm test` includes a ten-minute visual parity run
  { dir: '../mamba-sites' },
  // the project generator; its suite generates each template, installs it and runs its tests
  // (its templates hold __PORT__-style placeholders, not MambaScript, until a project is generated)
  { dir: '../create-mamba-app', tests: true, exclude: ['templates'] }
];
function sisterDirs(filter = () => true) {
  return SISTERS.filter(filter).map((s) => path.resolve(ROOT, s.dir));
}
// directories inside sisters that the corpus walkers must not enter
function excludedDirs() {
  return SISTERS.flatMap((s) => (s.exclude || []).map((x) => path.resolve(ROOT, s.dir, x)));
}

module.exports = { ROOT, SRC, GRAMMAR, SISTERS, sisterDirs, excludedDirs, log, fail, writeAtomic, rmrf, sourceFiles, genParser, loadCompiler, compileAll, listJs, diffDirs, writeEntryFiles };
