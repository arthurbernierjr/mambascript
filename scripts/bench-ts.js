#!/usr/bin/env node
// MambaScript against TypeScript, measured the same way on the same programs.
//
//   npm run bench:ts                 install typescript@5 into lib.bench-ts/ (never a dependency) and run
//   node scripts/bench-ts.js --rounds 5 --json out.json
//
// Corpus: every .mamba under src/, examples/, book/src and ../mamba-cookout (when present). Each program
// is compiled by MambaScript; the JavaScript it produces is fed to TypeScript as a .ts file (JavaScript is
// valid TypeScript), so both compilers see a program of the same size and shape. One hand-annotated
// MambaScript controller (examples/struct.mamba, typed) is paired with a TypeScript translation kept in
// scripts/bench/typed.ts for a typed-against-typed point.
//
// Measured, best of N rounds after a warm-up, per compiler:
//   cold start      a child process compiling one small file (`mamba -c -p` vs `tsc`)
//   parse           MambaScript.parse(typeCheck off, no optimise) vs ts.createSourceFile
//   transpile       MambaScript full compile with typeCheck off vs ts.transpileModule (no type check)
//   checked         MambaScript full compile with typeCheck 'warn' vs ts.createProgram + getPreEmitDiagnostics
//                   + emit (skipLibCheck; includes standard libraries)
//   memory          resident set after the checked run
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : d; };
const ROUNDS = Number(opt('--rounds', 5));

// --- TypeScript, installed on demand outside the package ---------------------------------------
const tsDir = path.join(ROOT, 'lib.bench-ts');
if (!fs.existsSync(path.join(tsDir, 'node_modules', 'typescript'))) {
  console.log('[bench-ts] installing typescript@5 into lib.bench-ts/ (not a dependency)');
  const r = spawnSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', '--prefix', tsDir, 'typescript@5'], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
}
const ts = require(path.join(tsDir, 'node_modules', 'typescript'));
const tsc = path.join(tsDir, 'node_modules', 'typescript', 'bin', 'tsc');
const MambaScript = require(path.join(ROOT, 'lib', 'module'));

// --- corpus -------------------------------------------------------------------------------------
function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { if (f !== 'node_modules') walk(p, out); }
    else if (/\.mamba$/.test(f) && !/\.spec\.mamba$/.test(f)) out.push(p);
  }
  return out;
}
const files = [].concat(walk(path.join(ROOT, 'src'), []), walk(path.join(ROOT, 'examples'), []), walk(path.join(ROOT, 'book', 'src'), []), walk(path.join(ROOT, '..', 'mamba-cookout'), []));
const corpus = [];
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  let js;
  try { js = MambaScript.js(MambaScript.compile(MambaScript.parse(src, { raw: true, optimise: true, typeCheck: 'off', filename: file }), { bare: true })); }
  catch (e) { continue; } // programs that need options (ESM-only, browser) are skipped for both compilers
  corpus.push({ file, src, js });
}
const mambaBytes = corpus.reduce((n, c) => n + Buffer.byteLength(c.src), 0);
const tsBytes = corpus.reduce((n, c) => n + Buffer.byteLength(c.js), 0);

// --- timing helpers -----------------------------------------------------------------------------
const now = () => Number(process.hrtime.bigint()) / 1e6;
function best(fn, rounds = ROUNDS) {
  fn(); // warm-up
  let b = Infinity;
  for (let i = 0; i < rounds; i++) { const t = now(); fn(); b = Math.min(b, now() - t); }
  return b;
}
const kbps = (bytes, ms) => bytes / 1024 / (ms / 1000);

// --- MambaScript ---------------------------------------------------------------------------------
const mambaParse = best(() => { for (const c of corpus) MambaScript.parse(c.src, { raw: false, optimise: false, typeCheck: 'off', filename: c.file }); });
const mambaTranspile = best(() => { for (const c of corpus) MambaScript.js(MambaScript.compile(MambaScript.parse(c.src, { raw: true, optimise: true, typeCheck: 'off', filename: c.file }), { bare: true })); });
const mambaChecked = best(() => { for (const c of corpus) MambaScript.js(MambaScript.compile(MambaScript.parse(c.src, { raw: true, optimise: true, typeCheck: 'warn', warn: () => {}, filename: c.file }), { bare: true })); });
const mambaRss = process.memoryUsage().rss;

// --- TypeScript ----------------------------------------------------------------------------------
const compilerOptions = { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, allowJs: true, checkJs: false, skipLibCheck: true, noEmitOnError: false, types: [] };
const tsParse = best(() => { for (const c of corpus) ts.createSourceFile(c.file + '.ts', c.js, ts.ScriptTarget.ES2020, true); });
const tsTranspile = best(() => { for (const c of corpus) ts.transpileModule(c.js, { compilerOptions }); });

// The full corpus measures work even on files with diagnostics. Count these
// separately. The typed pair and CLI measurements must compile successfully.
const tsFiles = corpus.map((c, i) => ({ name: path.join(ROOT, 'lib.bench-ts', 'corpus', `f${i}.ts`), text: c.js }));
function makeHost(fileMap) {
  const host = ts.createCompilerHost(compilerOptions, true);
  const base = host.getSourceFile;
  host.getSourceFile = (name, lang) => fileMap.has(name) ? ts.createSourceFile(name, fileMap.get(name), lang, true) : base(name, lang);
  host.writeFile = () => {};
  host.fileExists = (name) => fileMap.has(name) || ts.sys.fileExists(name);
  host.readFile = (name) => fileMap.has(name) ? fileMap.get(name) : ts.sys.readFile(name);
  return host;
}
const fileMap = new Map(tsFiles.map((f) => [f.name, f.text]));
let diagnostics = 0;
const tsChecked = best(() => {
  const p = ts.createProgram(tsFiles.map((f) => f.name), compilerOptions, makeHost(fileMap));
  diagnostics = ts.getPreEmitDiagnostics(p).length;
  p.emit();
});
const tsRss = process.memoryUsage().rss;

// Both CLIs check and write their version of the same small program. A failed
// process (including a mistyped CLI argument) is never a timing sample.
const small = path.join(__dirname, 'bench', 'typed.mamba');
const smallTs = path.join(__dirname, 'bench', 'typed.ts');
const output = fs.mkdtempSync(path.join(tsDir, 'cold-'));
function coldBest(cmd, cmdArgs, expected) {
  return best(() => {
    if (expected && fs.existsSync(expected)) fs.unlinkSync(expected);
    const result = spawnSync(cmd, cmdArgs, { encoding: 'utf8' });
    if (result.status !== 0) throw result.error || new Error(result.stderr || result.stdout || 'CLI failed');
    if (expected && !fs.statSync(expected).size) throw new Error('Empty compiler output');
  });
}
let mambaCold, tscCold;
try {
  const emitted = path.join(output, 'typed.js');
  mambaCold = coldBest(process.execPath, [path.join(ROOT, 'bin', 'mamba'), '--strict', '-c', small, '-o', output], emitted);
  const run = () => require('node:child_process').execFileSync(process.execPath, [emitted], {encoding: 'utf8'});
  const expected = run();
  fs.unlinkSync(emitted);
  tscCold = coldBest(process.execPath, [tsc, '--outDir', output, '--target', 'ES2020', '--skipLibCheck', '--typeRoots', path.join(output, 'types'), smallTs], emitted);
  if (!expected.trim() || run() !== expected) throw new Error('Typed samples disagree');
} finally {
  fs.rmSync(output, { recursive: true, force: true });
}
const nodeCold = coldBest(process.execPath, ['-e', '0']);

// --- typed against typed: the same annotated program in both languages, checked compile ----------
const typedMamba = fs.readFileSync(path.join(__dirname, 'bench', 'typed.mamba'), 'utf8');
const typedTs = fs.readFileSync(path.join(__dirname, 'bench', 'typed.ts'), 'utf8');
const typedMambaMs = best(() => { for (let i = 0; i < 20; i++) MambaScript.js(MambaScript.compile(MambaScript.parse(typedMamba, { raw: true, optimise: true, typeCheck: 'warn', warn: () => {}, filename: 'typed.mamba' }), { bare: true })); }) / 20;
const typedName = path.join(ROOT, 'lib.bench-ts', 'corpus', 'typed.ts');
const typedMap = new Map([[typedName, typedTs]]);
const typedTsMs = best(() => { for (let i = 0; i < 20; i++) { const p = ts.createProgram([typedName], compilerOptions, makeHost(typedMap)); if (ts.getPreEmitDiagnostics(p).length) throw new Error('Invalid TypeScript fixture'); p.emit(); } }) / 20;

// --- report --------------------------------------------------------------------------------------
const rows = [
  ['cold start, typed pair (CLI)', `${mambaCold.toFixed(0)} ms`, `${tscCold.toFixed(0)} ms`, `node itself: ${nodeCold.toFixed(0)} ms`],
  ['parse only', `${kbps(mambaBytes, mambaParse).toFixed(0)} KiB/s`, `${kbps(tsBytes, tsParse).toFixed(0)} KiB/s`, 'MambaScript.parse vs ts.createSourceFile'],
  ['transpile, no type check', `${kbps(mambaBytes, mambaTranspile).toFixed(0)} KiB/s`, `${kbps(tsBytes, tsTranspile).toFixed(0)} KiB/s`, 'full compile (typeCheck off) vs ts.transpileModule'],
  ['compile with type checking', `${kbps(mambaBytes, mambaChecked).toFixed(0)} KiB/s (${mambaChecked.toFixed(0)} ms)`, `${kbps(tsBytes, tsChecked).toFixed(0)} KiB/s (${(tsChecked).toFixed(0)} ms)`, `typeCheck warn vs createProgram + diagnostics + emit, skipLibCheck (${diagnostics} TS diagnostics)`],
  ['typed program, checked compile (same annotated program in both languages)', `${typedMambaMs.toFixed(2)} ms`, `${typedTsMs.toFixed(2)} ms (includes lib.d.ts)`, 'scripts/bench/typed.mamba vs typed.ts, 20 compiles per round'],
  ['resident memory after the checked run', `${(mambaRss / 1048576).toFixed(0)} MiB`, `${(tsRss / 1048576).toFixed(0)} MiB`, 'same process, TypeScript measured after MambaScript'],
];
const header = `Corpus: ${corpus.length} programs, ${(mambaBytes / 1024).toFixed(0)} KiB of MambaScript; the JavaScript it compiles to (${(tsBytes / 1024).toFixed(0)} KiB) is TypeScript's input. Best of ${ROUNDS} rounds after a warm-up; node ${process.version}, typescript ${ts.version}, MambaScript ${MambaScript.VERSION}, ${new Date().toISOString().slice(0, 10)}.`;
const table = ['| | MambaScript | TypeScript | how |', '|---|---|---|---|'].concat(rows.map((r) => `| ${r.join(' | ')} |`)).join('\n');
console.log(header + '\n\n' + table);
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ header, rows, corpus: corpus.length, mambaBytes, tsBytes, diagnostics }, null, 2));
if (opt('--markdown')) fs.writeFileSync(opt('--markdown'), header + '\n\n' + table + '\n');
