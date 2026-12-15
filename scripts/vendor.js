#!/usr/bin/env node
// Vendored-dependency bookkeeping (Node builtins only).
//
//   node scripts/vendor.js --verify   check vendor/ tree, README table and patches/ are consistent
//   node scripts/vendor.js --fetch    additionally re-download the pinned originals, verify their
//                                     integrity against the README, and diff them with the vendored copies
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const README = path.join(ROOT, 'vendor', 'README.md');
const PATCHES = path.join(ROOT, 'vendor', 'patches');

const PACKAGES = [
  { name: 'escodegen', dir: 'vendor/escodegen', files: ['escodegen.js', 'LICENSE.BSD'], npm: 'escodegen@0.0.28', pick: ['escodegen.js', 'LICENSE.BSD'] },
  { name: 'estraverse', dir: 'vendor/estraverse', files: ['estraverse.js', 'LICENSE.BSD'], npm: 'estraverse@1.3.2', pick: ['estraverse.js', 'LICENSE.BSD'] },
  { name: 'source-map', dir: 'vendor/source-map', files: ['LICENSE', 'lib/source-map.js', 'lib/source-map/array-set.js', 'lib/source-map/base64.js', 'lib/source-map/base64-vlq.js', 'lib/source-map/binary-search.js', 'lib/source-map/source-map-consumer.js', 'lib/source-map/source-map-generator.js', 'lib/source-map/source-node.js', 'lib/source-map/util.js'], npm: 'source-map@0.1.11', pick: ['LICENSE', 'lib'] },
  { name: 'mambacodegen', dir: 'vendor/mambacodegen', files: ['LICENSE', 'lib/mscodegen.js'], npm: 'mambacodegen@0.1.1', pick: ['LICENSE', 'lib'] },
  { name: 'pegjs', dir: 'tools/pegjs', files: ['LICENSE', 'package.json', 'bin/pegjs', 'lib/peg.js', 'lib/parser.js', 'lib/compiler.js', 'lib/utils.js', 'lib/grammar-error.js'], tarball: 'https://codeload.github.com/pegjs/pegjs/tar.gz/bea6b1fde74c8aebf802f9bcc3380c65b241e1b7', pick: ['LICENSE', 'package.json', 'bin', 'lib'] }
];

const args = new Set(process.argv.slice(2));
let failed = false;
const bad = (m) => { failed = true; process.stderr.write(`[vendor] FAIL ${m}\n`); };
const ok = (m) => process.stdout.write(`[vendor] ok   ${m}\n`);

// --- static verification -------------------------------------------------------------
const readme = fs.existsSync(README) ? fs.readFileSync(README, 'utf8') : '';
if (!readme) bad('vendor/README.md missing');
const integrity = {};
for (const line of readme.split('\n')) {
  const m = line.match(/^\| `([^`]+)` \| ([^|]+) \| ([^|]+) \| `?([^|`]+)`? \|/);
  if (m) integrity[m[2].trim()] = { dir: m[1], version: m[3].trim(), integrity: m[4].trim() };
}
for (const p of PACKAGES) {
  for (const f of p.files) {
    if (!fs.existsSync(path.join(ROOT, p.dir, f))) bad(`${p.dir}/${f} missing`);
  }
  if (!integrity[p.name]) bad(`${p.name} has no row in vendor/README.md`);
  const patch = path.join(PATCHES, p.name + '.diff');
  if (!fs.existsSync(patch)) bad(`vendor/patches/${p.name}.diff missing`);
  else ok(`${p.name}: files present, README row present, patch present (${fs.statSync(patch).size} bytes)`);
}
// No bare requires inside vendor/
for (const p of PACKAGES.filter((q) => q.dir.startsWith('vendor/'))) {
  for (const f of p.files.filter((x) => x.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(ROOT, p.dir, f), 'utf8');
    const re = /\brequire\(\s*['"]([^'"./][^'"]*)['"]\s*\)/g;
    let m;
    while ((m = re.exec(src))) bad(`${p.dir}/${f} has a bare require('${m[1]}')`);
  }
}
// escodegen must print async/await (our in-house patch)
try {
  const g = require(path.join(ROOT, 'vendor/escodegen/escodegen'));
  const out = g.generate({ type: 'FunctionExpression', id: null, async: true, params: [], body: { type: 'BlockStatement', body: [{ type: 'ExpressionStatement', expression: { type: 'AwaitExpression', argument: { type: 'Identifier', name: 'x' } } }] } });
  if (!/^async function \(\) \{\s*await x;\s*\}$/.test(out)) bad(`escodegen async/await patch not working: ${JSON.stringify(out)}`);
  else ok('escodegen prints async function / await');
} catch (e) { bad(`escodegen does not load: ${e.message}`); }

// --- optional re-fetch -----------------------------------------------------------------
if (args.has('--fetch')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mamba-vendor-'));
  const sha = (file, algo) => `${algo}-${crypto.createHash(algo).update(fs.readFileSync(file)).digest('base64')}`;
  for (const p of PACKAGES) {
    const dest = path.join(tmp, p.name);
    fs.mkdirSync(dest, { recursive: true });
    let tgz;
    if (p.npm) {
      const r = spawnSync('npm', ['pack', p.npm, '--pack-destination', dest], { encoding: 'utf8' });
      if (r.status !== 0) { bad(`npm pack ${p.npm} failed: ${r.stderr}`); continue; }
      tgz = path.join(dest, fs.readdirSync(dest).find((f) => f.endsWith('.tgz')));
      const want = integrity[p.name].integrity;
      const algo = want.startsWith('sha512') ? 'sha512' : 'sha1';
      const got = sha(tgz, algo);
      if (got !== want) bad(`${p.name}: integrity ${got} != README ${want}`); else ok(`${p.name}: integrity matches lockfile`);
    } else {
      tgz = path.join(dest, 'src.tar.gz');
      const r = spawnSync('curl', ['-sL', '--max-time', '120', '-o', tgz, p.tarball], { encoding: 'utf8' });
      if (r.status !== 0) { bad(`download ${p.tarball} failed`); continue; }
    }
    const ex = path.join(dest, 'x'); fs.mkdirSync(ex);
    spawnSync('tar', ['xzf', tgz, '-C', ex, '--strip-components=1']);
    const a = path.join(dest, 'a'); fs.mkdirSync(a);
    for (const pick of p.pick) fs.cpSync(path.join(ex, pick), path.join(a, pick), { recursive: true });
    // Keep recursive patch order reproducible across developer and CI locales.
    const d = spawnSync('diff', ['-ruN', a, path.join(ROOT, p.dir)], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' }, maxBuffer: 64 * 1024 * 1024 });
    if (d.status !== 0 && d.status !== 1) { bad(`${p.name}: diff failed: ${d.error || d.stderr}`); continue; }
    const recorded = fs.readFileSync(path.join(PATCHES, p.name + '.diff'), 'utf8');
    const strip = (s) => s.split('\n').filter((l) => !/^(diff |--- |\+\+\+ )/.test(l)).join('\n');
    if (strip(d.stdout) !== strip(recorded)) bad(`${p.name}: live diff against pristine differs from vendor/patches/${p.name}.diff`);
    else ok(`${p.name}: vendored tree == pristine + recorded patch`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failed) process.exit(1);
process.stdout.write('[vendor] all checks passed\n');
