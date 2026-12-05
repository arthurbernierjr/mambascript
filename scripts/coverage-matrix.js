#!/usr/bin/env node
// Coverage matrix gate: docs/coverage.md must name, for every language feature, a heading of
// docs/reference.md, spec files that exist, and an example that exists; every tdd/lang suite must be
// in some row and every reference heading must be in some row. Run by scripts/build.js.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// every heading may be named by a row; a ## heading that has ### sections under it is a group and
// need not be named itself
const headingLines = read('docs/reference.md').split('\n').filter((l) => /^##+ /.test(l));
const headings = new Set(headingLines.map((l) => l.replace(/^##+ /, '').trim()));
headings.delete('Contents');
const required = new Set();
headingLines.forEach((l, i) => {
  const name = l.replace(/^##+ /, '').trim();
  if (name === 'Contents') return;
  if (/^### /.test(l)) { required.add(name); return; }
  const next = headingLines[i + 1];
  if (!next || /^## /.test(next)) required.add(name);
});
const rows = read('docs/coverage.md').split('\n').filter((l) => /^\| /.test(l) && !/^\| Feature \|/.test(l) && !/^\|---/.test(l))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

const problems = [];
const usedSpecs = new Set();
const usedHeadings = new Set();
for (const [feature, tier, heading, specs, example] of rows) {
  if (!['Basics', 'Hard Parts', 'Fancy', 'Reference'].includes(tier)) problems.push(`${feature}: tier "${tier}" is not Basics / Hard Parts / Fancy / Reference`);
  if (!headings.has(heading)) problems.push(`${feature}: reference heading "${heading}" not found in docs/reference.md`);
  usedHeadings.add(heading);
  for (const spec of specs.split(',').map((s) => s.trim()).filter(Boolean)) {
    if (!fs.existsSync(path.join(ROOT, spec))) problems.push(`${feature}: spec ${spec} does not exist`);
    usedSpecs.add(spec);
  }
  if (!example) problems.push(`${feature}: no example program`);
  else if (!fs.existsSync(path.join(ROOT, example))) problems.push(`${feature}: example ${example} does not exist`);
}
for (const f of fs.readdirSync(path.join(ROOT, 'tdd', 'lang')).filter((f) => /\.spec\.mamba$/.test(f))) {
  if (!usedSpecs.has(`tdd/lang/${f}`)) problems.push(`tdd/lang/${f} is in no row of docs/coverage.md`);
}
for (const h of required) if (!usedHeadings.has(h)) problems.push(`reference heading "${h}" is in no row of docs/coverage.md`);

if (problems.length) {
  console.error('[coverage] ' + problems.length + ' problem(s):\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log(`[coverage] ${rows.length} features, ${usedSpecs.size} spec files, ${headings.size} reference headings: every feature has a page, a test and an example`);
