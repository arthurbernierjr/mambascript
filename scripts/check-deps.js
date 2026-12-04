#!/usr/bin/env node
// Zero-runtime-dependency guard: every bare `require('x')` in shipped code must be a Node builtin.
'use strict';
const fs = require('fs');
const path = require('path');
const { builtinModules } = require('module');

const ROOT = path.resolve(__dirname, '..');
const TARGETS = ['lib', 'bin', 'vendor', 'utils/esm.js', 'register.js', 'decision.js', 'stdlib.js', 'mambaview.js'];
const builtins = new Set(builtinModules);

function files(p) {
  const abs = path.join(ROOT, p);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [abs];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? files(path.join(p, d.name)) : /\.(js|cjs)$|^[^.]+$/.test(d.name) ? [path.join(abs, d.name)] : []
  );
}

const offenders = [];
for (const file of TARGETS.flatMap(files)) {
  // ignore line comments (utils/esm.js documents its regexes with `// x = require('redux')`)
  const src = fs.readFileSync(file, 'utf8').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
  const re = /\brequire\(\s*(['"])([^'"]+)\1\s*\)/g;
  let m;
  while ((m = re.exec(src))) {
    const spec = m[2];
    if (spec.startsWith('.') || spec.startsWith('/')) continue;
    const name = spec.replace(/^node:/, '');
    if (builtins.has(name) || builtins.has(name.split('/')[0])) continue;
    offenders.push(`${path.relative(ROOT, file)}: require('${spec}')`);
  }
}

if (offenders.length) {
  process.stderr.write(`[check-deps] ${offenders.length} non-builtin require(s) in shipped code:\n  ${offenders.join('\n  ')}\n`);
  process.exit(1);
}
process.stdout.write('[check-deps] ok: shipped code requires only Node builtins and relative paths\n');
