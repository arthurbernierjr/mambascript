#!/usr/bin/env node
// Golden JavaScript baselines (TypeScript-style): every tdd/golden/<name>.mamba has a committed
// <name>.js (the generated JavaScript, bare, optimised) and, when the program has annotations that
// warn, a <name>.warnings.txt. The spec tdd/golden/golden.spec.mamba compiles each with both parsers
// and byte-compares, so codegen drift shows up as a reviewable diff.
//
//   node scripts/golden.js            check (exit 1 on any difference)
//   node scripts/golden.js --write    regenerate every baseline (review the diff before committing)
//   node scripts/golden.js --compiler lib.scratch   use another compiler directory
//
// Header comments a program may carry (same convention as tdd/errors): `# modules: esm`, `# typecheck`.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'tdd', 'golden');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const libDir = path.resolve(ROOT, opt('--compiler') || process.env.MAMBA_LIB || 'lib');
const MambaScript = require(path.join(libDir, 'module'));

function compile(file, parser) {
  const src = fs.readFileSync(path.join(DIR, file), 'utf8');
  const warnings = [];
  const typeCheck = /^#\s*typecheck/m.test(src) ? 'warn' : 'off';
  const modules = /^#\s*modules:\s*esm/m.test(src) ? 'esm' : 'cjs';
  const ast = MambaScript.parse(src, { parser, raw: true, optimise: true, typeCheck, filename: file, warn: (m) => warnings.push(String(m).replace(/\x1B\[[0-9;]*m/g, '')) });
  const js = MambaScript.js(MambaScript.compile(ast, { bare: true, modules }));
  return { js, warnings: warnings.join('\n') };
}

const programs = fs.readdirSync(DIR).filter((f) => /\.mamba$/.test(f) && !/\.spec\.mamba$/.test(f)).sort();
module.exports = { DIR, programs, compile };

if (require.main === module) {
  const write = args.includes('--write');
  let bad = 0;
  for (const file of programs) {
    const base = file.replace(/\.mamba$/, '');
    const jsFile = path.join(DIR, base + '.js');
    const warnFile = path.join(DIR, base + '.warnings.txt');
    for (const parser of ['fast', 'peg']) {
      let out;
      try { out = compile(file, parser); } catch (e) { console.log(`FAIL ${file} [${parser}]: ${e.message.split('\n')[0]}`); bad++; continue; }
      if (parser === 'fast' && (write || !fs.existsSync(jsFile))) {
        fs.writeFileSync(jsFile, out.js);
        if (out.warnings) fs.writeFileSync(warnFile, out.warnings + '\n'); else if (fs.existsSync(warnFile)) fs.unlinkSync(warnFile);
        continue;
      }
      const expectedJs = fs.readFileSync(jsFile, 'utf8');
      const expectedWarn = fs.existsSync(warnFile) ? fs.readFileSync(warnFile, 'utf8').replace(/\n$/, '') : '';
      if (out.js !== expectedJs) { console.log(`DIFF ${file} [${parser}]: generated JavaScript differs from ${base}.js`); bad++; }
      if (out.warnings !== expectedWarn) { console.log(`DIFF ${file} [${parser}]: warnings differ from ${base}.warnings.txt`); bad++; }
    }
  }
  console.log(`[golden] ${programs.length} programs, both parsers: ${bad ? bad + ' difference(s)' : 'all baselines match'}${write ? ' (rewritten)' : ''}`);
  process.exit(bad ? 1 : 0);
}
