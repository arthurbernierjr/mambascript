#!/usr/bin/env node
// Differential test between the PEG parser (lib/parser.js, via the preprocessor)
// and the hand-written parser (lib/fast-parser.js). Both run from the same
// compiler directory, so this compares parsers, not compilers.
//
//   node scripts/parity.js                     default corpus (repo + sister projects when present)
//   node scripts/parity.js --dir examples --only keywords   restrict the corpus
//   node scripts/parity.js --diff              print a diff of the generated JavaScript on mismatch
//   node scripts/parity.js --errors            tdd/parser/errors fixtures: both must reject at the recorded line:column
//   node scripts/parity.js --fuzz N --seed S   mutate each file N times; both parsers must agree
//   node scripts/parity.js --json out.json     machine-readable results
//
// Checks per file: (1) node class + line + column + leaf data for every positioned node,
// (2) raw text for the classes the compiler reads it from (trailing whitespace ignored on
// the PEG side: a packrat artefact), (3) generated JavaScript, (4) source map,
// (5) type-checker warnings, (6) for rejected files, the reported line:column.
// Known, accepted differences are listed in KNOWN below.
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('./lib');

const KNOWN = {
  // node.offset / toBasicObject().range: PEG measured offsets in the preprocessed text
  // (marker characters included); the fast parser uses original-source offsets.
  offsetsDiffer: true,
  // PEG's cached Identifier nodes keep trailing whitespace in raw (`a -b` -> callee raw "a ").
  trimPegRaw: true,
  // Classes whose raw the compiler or reporter reads (compiler.mamba:1065-1072, 1269; reporter.mamba:24-38).
  rawClasses: new Set(['Identifier', 'MemberAccessOp', 'ProtoMemberAccessOp', 'SoakedMemberAccessOp', 'SoakedProtoMemberAccessOp',
    'DynamicMemberAccessOp', 'DynamicProtoMemberAccessOp', 'SoakedDynamicMemberAccessOp', 'SoakedDynamicProtoMemberAccessOp',
    'String', 'Int', 'Float', 'Bool', 'Null', 'Undefined', 'RegExp', 'Function', 'BoundFunction', 'AssignOp', 'FunctionApplication']),
  // A PEG failure that is not a syntax error (ReferenceError from grammar bugs, e.g. `f (a)` or `(T) -> U` types)
  // counts as "PEG bug": the fast parser may accept the file.
  pegCrashIsBug: true
};

const argv = process.argv.slice(2);
function opt(name, def) { const i = argv.indexOf(name); return i === -1 ? def : argv[i + 1]; }
const has = (name) => argv.includes(name);
const dirs = [];
argv.forEach((a, i) => { if (a === '--dir') dirs.push(path.resolve(B.ROOT, argv[i + 1])); });
const onlys = [];
argv.forEach((a, i) => { if (a === '--only') onlys.push(argv[i + 1]); });

function mambaFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  if (fs.statSync(dir).isFile()) return [dir];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.name.endsWith('.mamba')) out.push(p);
    }
  })(dir);
  return out.sort();
}

function defaultDirs() {
  const list = ['src', 'examples', 'tdd', 'scripts/smoke'].map((d) => path.join(B.ROOT, d));
  for (const s of ['mambascript.org', 'bigpoppacode.io', 'mamba-playground']) list.push(path.resolve(B.ROOT, '..', s));
  return list.filter((d) => fs.existsSync(d));
}

// ---- comparison helpers ---------------------------------------------------

function isNode(x) { return x && typeof x === 'object' && typeof x.className === 'string'; }

// Walk both ASTs in parallel; return the first difference as a string, or null.
function compareShape(a, b, pathStr, inHeregex) {
  if (isNode(a) !== isNode(b)) return `${pathStr}: ${isNode(a) ? a.className : typeof a} vs ${isNode(b) ? b.className : typeof b}`;
  if (!isNode(a)) {
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return `${pathStr}: list length ${a.length} vs ${b.length}`;
      for (let i = 0; i < a.length; i++) { const d = compareShape(a[i], b[i], `${pathStr}[${i}]`, inHeregex); if (d) return d; }
      return null;
    }
    if (a == null && b == null) return null;
    if (a !== b) return `${pathStr}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`;
    return null;
  }
  if (a.className !== b.className) return `${pathStr}: ${a.className} vs ${b.className}`;
  const tag = `${pathStr}<${a.className}>`;
  // KNOWN: inside a heregex, PEG positions the String pieces of a character class that contains an
  // interpolation inconsistently (grammar.pegjs:1173-1177 + packrat caching); only source maps of that literal see it.
  const skipPos = inHeregex && a.className === 'String';
  if (!skipPos && (a.line !== b.line || a.column !== b.column)) return `${tag}: position ${a.line}:${a.column} vs ${b.line}:${b.column}`;
  if (!!a.generated !== !!b.generated) return `${tag}: generated ${!!a.generated} vs ${!!b.generated}`;
  if (a.data !== b.data && !(Number.isNaN(a.data) && Number.isNaN(b.data))) return `${tag}: data ${JSON.stringify(a.data)} vs ${JSON.stringify(b.data)}`;
  if (a.memberName !== b.memberName) return `${tag}: memberName ${a.memberName} vs ${b.memberName}`;
  if (a.op !== b.op) return `${tag}: op ${a.op} vs ${b.op}`;
  if (a.isInclusive !== b.isInclusive) return `${tag}: isInclusive ${a.isInclusive} vs ${b.isInclusive}`;
  if (a.isOwn !== b.isOwn) return `${tag}: isOwn ${a.isOwn} vs ${b.isOwn}`;
  if (KNOWN.rawClasses.has(a.className) && !rawEqual(a.className, a.raw, b.raw)) return `${tag}: raw ${JSON.stringify(a.raw)} vs ${JSON.stringify(b.raw)}`;
  if (a.flags && b.flags && JSON.stringify(a.flags) !== JSON.stringify(b.flags)) return `${tag}: flags differ`;
  const children = a.childNodes || [];
  for (const child of children) {
    const d = compareShape(a[child], b[child], `${tag}.${child}`, inHeregex || a.className === 'HeregExp');
    if (d) return d;
  }
  return null;
}

const MEMBER_CLASSES = new Set(['MemberAccessOp', 'ProtoMemberAccessOp', 'SoakedMemberAccessOp', 'SoakedProtoMemberAccessOp',
  'DynamicMemberAccessOp', 'DynamicProtoMemberAccessOp', 'SoakedDynamicMemberAccessOp', 'SoakedDynamicProtoMemberAccessOp', 'FunctionApplication']);
// Raw text comparison with the documented PEG artefacts allowed for:
//  - trailing whitespace (packrat cache), and for indented bodies the trailing blank/comment lines the DEDENT rule eats;
//  - member-access chains spanning lines: PEG concatenates access raws without the whitespace between them.
function rawEqual(className, pegRaw, fastRaw) {
  if (pegRaw === fastRaw) return true;
  if (typeof pegRaw !== 'string' || typeof fastRaw !== 'string') return false;
  const norm = (s) => (MEMBER_CLASSES.has(className) ? s.replace(/\s+/g, '') : s.replace(/\s+$/, ''));
  const a = norm(pegRaw), b = norm(fastRaw);
  if (a === b) return true;
  if (KNOWN.trimPegRaw && a.startsWith(b) && /^(\s|#[^\n]*)*$/.test(a.slice(b.length))) return true;
  return false;
}

function lineDiff(a, b) {
  const la = a.split('\n'), lb = b.split('\n');
  const out = [];
  let i = 0;
  while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
  out.push(`  first difference at generated line ${i + 1}:`);
  for (let j = Math.max(0, i - 2); j < Math.min(la.length, i + 4); j++) out.push(`  peg ${j + 1}: ${la[j]}`);
  for (let j = Math.max(0, i - 2); j < Math.min(lb.length, i + 4); j++) out.push(`  fast${j + 1}: ${lb[j]}`);
  return out.join('\n');
}

const POS_RE = /line (\d+), column (\d+)/;
const LINE_RE = /line (\d+)/;
// "L:C", or "L" when the message carries only a line (the preprocessor's errors), or null
function errorPosition(e) {
  if (e && e.line != null && e.column != null) return `${e.line}:${e.column}`;
  const msg = (e && e.message) || '';
  const m = POS_RE.exec(msg);
  if (m) return `${m[1]}:${m[2]}`;
  const l = LINE_RE.exec(msg);
  return l ? l[1] : null;
}

// ---- running both parsers -------------------------------------------------

function makeRunner(MS, warnings) {
  return function run(src, file, parser, opts) {
    delete global._root_;
    const o = Object.assign({ raw: true, optimise: false, typeCheck: 'off', filename: file, inputSource: file, parser }, opts || {});
    if (warnings) { o.typeCheck = 'warn'; o.warn = (m) => warnings.push(m); }
    return MS.parse(src, o);
  };
}

function checkFile(MS, file, src, options) {
  const result = { file: path.relative(path.dirname(B.ROOT), file), status: 'ok', kind: null, detail: null };
  const run = makeRunner(MS, null);
  let pegAst = null, fastAst = null, pegErr = null, fastErr = null;
  try { pegAst = run(src, file, 'peg'); } catch (e) { pegErr = e; }
  try { fastAst = run(src, file, 'fast'); } catch (e) { fastErr = e; }
  if (pegErr && fastErr) {
    const pp = errorPosition(pegErr), fp = errorPosition(fastErr);
    const pegIsSyntax = /^Syntax error|SyntaxError|Unclosed|indentation|Unexpected/.test(pegErr.message) || pegErr.name === 'SyntaxError';
    if (!pegIsSyntax && KNOWN.pegCrashIsBug) { result.status = 'both-reject'; result.detail = 'peg crashed (grammar bug), fast rejected'; return result; }
    // a PEG error without any location (preprocessor errors) cannot disagree on the position
    if (pp !== null && !samePosition(pp, fp) && !options.lenientPositions) { result.status = 'fail'; result.kind = 'reject-pos'; result.detail = `peg ${pp} ${firstLine(pegErr)} | fast ${fp} ${firstLine(fastErr)}`; return result; }
    result.status = 'both-reject'; result.detail = `${pp} ${firstLine(fastErr)}`; return result;
  }
  if (pegErr && !fastErr) {
    const pegIsSyntax = pegErr.name === 'SyntaxError' || /^Syntax error|Unclosed|indentation|Unexpected/.test(pegErr.message);
    if (!pegIsSyntax && KNOWN.pegCrashIsBug) { result.status = 'peg-bug'; result.detail = `peg crashed (${firstLine(pegErr)}), fast accepted`; return result; }
    // KNOWN: the PEG parser rejects a file whose last line is whitespace without a final newline
    if (/unexpected end of input/.test(pegErr.message) && /\n[ \t]+$/.test(src)) { result.status = 'peg-bug'; result.detail = 'peg rejects a whitespace-only last line without a newline; fast accepts'; return result; }
    result.status = 'fail'; result.kind = 'accept'; result.detail = `peg rejected (${errorPosition(pegErr)} ${firstLine(pegErr)}), fast accepted`; return result;
  }
  if (!pegErr && fastErr) {
    result.status = 'fail'; result.kind = 'accept'; result.detail = `fast rejected (${errorPosition(fastErr)} ${firstLine(fastErr)}), peg accepted`; return result;
  }
  // 1 + 2: shape, positions, raw
  if (/__(DATETIMEMS|TIME|DATE)__/.test(src)) { result.status = 'ok'; result.detail = 'skipped data/js checks: file uses a clock macro'; return result; }
  const d = compareShape(pegAst, fastAst, 'Program');
  if (d) { result.status = 'fail'; result.kind = /: raw /.test(d) ? 'raw' : 'shape'; result.detail = d; return result; }
  // 3: generated JavaScript (optimised pipeline). A compiler crash that happens identically
  // from both ASTs is a compiler bug, not a parser difference.
  let pegJs, fastJs, pegCrash = null, fastCrash = null;
  try { pegJs = MS.js(MS.compile(run(src, file, 'peg', { optimise: true }), { bare: true })); } catch (e) { pegCrash = firstLine(e); }
  try { fastJs = MS.js(MS.compile(run(src, file, 'fast', { optimise: true }), { bare: true })); } catch (e) { fastCrash = firstLine(e); }
  if (pegCrash || fastCrash) {
    if (pegCrash === fastCrash) { result.status = 'ok'; result.detail = `compiler crashed identically from both ASTs: ${pegCrash}`; return result; }
    result.status = 'fail'; result.kind = 'crash'; result.detail = `compile: peg ${pegCrash || 'ok'} | fast ${fastCrash || 'ok'}`; return result;
  }
  if (pegJs !== fastJs) {
    result.status = 'fail'; result.kind = 'js'; result.detail = options.diff ? lineDiff(pegJs, fastJs) : 'generated JavaScript differs (use --diff)'; return result;
  }
  if (options.quick) return result;
  // 4: source maps
  try {
    const pm = String(MS.jsWithSourceMap(MS.compile(run(src, file, 'peg', { optimise: true }), { bare: true }), file, { sourceMap: true, sourceMapFile: 'x.js' }).map);
    const fm = String(MS.jsWithSourceMap(MS.compile(run(src, file, 'fast', { optimise: true }), { bare: true }), file, { sourceMap: true, sourceMapFile: 'x.js' }).map);
    if (pm !== fm) { result.status = 'fail'; result.kind = 'sourcemap'; result.detail = 'source maps differ'; return result; }
  } catch (e) { result.status = 'fail'; result.kind = 'crash'; result.detail = `sourcemap: ${firstLine(e)}`; return result; }
  // 5: type warnings
  const pw = [], fw = [];
  try {
    makeRunner(MS, pw)(src, file, 'peg');
    makeRunner(MS, fw)(src, file, 'fast');
  } catch (e) { result.status = 'fail'; result.kind = 'crash'; result.detail = `typecheck: ${firstLine(e)}`; return result; }
  const norm = (ws) => ws.join('\n').replace(/\x1B\[\d+m/g, '').replace(/[ \t]+$/gm, '');
  if (norm(pw) !== norm(fw)) { result.status = 'fail'; result.kind = 'warnings'; result.detail = `type warnings differ:\n  peg: ${norm(pw).slice(0, 300)}\n  fast: ${norm(fw).slice(0, 300)}`; return result; }
  return result;
}

// Same line, and the column within one: formatParserError (helpers.mamba:35) strips the INDENT marker
// out of the line a second time, so PEG prints a column one lower than the token's on indented lines.
function samePosition(pp, fp) {
  if (pp === fp) return true;
  if (!pp || !fp) return false;
  const [pl, pc] = pp.split(':').map(Number), [fl, fc] = fp.split(':').map(Number);
  if (pl !== fl) return false;
  if (pc === undefined || fc === undefined) return true; // one side knows only the line
  return Math.abs(pc - fc) <= 1;
}

function firstLine(e) { return String((e && e.message) || e).split('\n')[0].slice(0, 160); }

// ---- error fixtures -------------------------------------------------------

function checkErrors(MS, options) {
  const dir = path.join(B.ROOT, 'tdd', 'parser', 'errors');
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const file of mambaFiles(dir)) {
    const src = fs.readFileSync(file, 'utf8');
    const header = /^#\s*expect:\s*(\d+):(\d+)/.exec(src);
    const run = makeRunner(MS, null);
    let pegPos = null, fastPos = null, pegMsg = '', fastMsg = '';
    try { run(src, file, 'peg'); pegMsg = 'ACCEPTED'; } catch (e) { pegPos = errorPosition(e); pegMsg = firstLine(e); }
    try { run(src, file, 'fast'); fastMsg = 'ACCEPTED'; } catch (e) { fastPos = errorPosition(e); fastMsg = firstLine(e); }
    const rel = path.relative(B.ROOT, file);
    // The PEG oracle only has a column for grammar-level errors; preprocessor errors
    // carry a line or nothing. Where the oracle is silent, the fast parser's own
    // position is recorded and the fixture becomes its regression test.
    const pegHasColumn = pegPos && pegPos.includes(':');
    if (options.writeExpected) {
      const body = src.replace(/^#\s*expect:.*\n/, '');
      const chosen = pegHasColumn ? pegPos : fastPos;
      fs.writeFileSync(file, `# expect: ${chosen}\n${body}`);
      results.push({ file: rel, status: 'ok', detail: `wrote expect: ${chosen}${pegHasColumn ? '' : ' (from the fast parser; peg: ' + pegPos + ')'}` });
      continue;
    }
    const expected = header ? `${header[1]}:${header[2]}` : (pegHasColumn ? pegPos : fastPos);
    const pegOk = pegPos === null ? fastMsg !== 'ACCEPTED' && pegMsg !== 'ACCEPTED' : samePosition(pegPos, expected);
    if (fastPos !== null && samePosition(fastPos, expected) && pegOk) results.push({ file: rel, status: 'ok', detail: `${expected} ${fastMsg}` });
    else results.push({ file: rel, status: 'fail', kind: 'reject-pos', detail: `expected ${expected}; peg ${pegPos} (${pegMsg}); fast ${fastPos} (${fastMsg})` });
  }
  return results;
}

// ---- fuzzing --------------------------------------------------------------

function xorshift(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 0x100000000; };
}
const INSERTS = ['[', ']', '(', ')', '{', '}', '"', "'", '#', '@', '\n', '\t', ' ', ',', ':', '.', '->', 'if ', 'then ', 'else', 'for ', 'in ', 'class ', '=', '::'];
function mutate(src, rnd) {
  const lines = src.split('\n');
  const which = Math.floor(rnd() * 5);
  if (which === 0 && src.length) { const i = Math.floor(rnd() * src.length); return src.slice(0, i) + src.slice(i + 1); }
  if (which === 1) { const i = Math.floor(rnd() * (src.length + 1)); return src.slice(0, i) + INSERTS[Math.floor(rnd() * INSERTS.length)] + src.slice(i); }
  if (which === 2 && lines.length > 1) { const i = Math.floor(rnd() * lines.length); lines.splice(i, 0, lines[i]); return lines.join('\n'); }
  if (which === 3 && lines.length) { const i = Math.floor(rnd() * lines.length); lines[i] = ' ' + lines[i]; return lines.join('\n'); }
  if (lines.length) { const i = Math.floor(rnd() * lines.length); lines[i] = lines[i].replace(/^ /, ''); return lines.join('\n'); }
  return src;
}

// ---- main -----------------------------------------------------------------

function run(options) {
  const MS = B.loadCompiler(options.compiler || path.join(B.ROOT, 'lib'));
  if (!MS.parsers || !MS.parsers.fast) throw new Error('the compiler in ' + (options.compiler || 'lib') + ' has no fast parser');
  const list = (options.dirs && options.dirs.length ? options.dirs : defaultDirs()).flatMap(mambaFiles)
    .filter((f) => !options.only || options.only.some((o) => f.includes(o)));
  const results = [];
  let skipped = 0;
  const seen = new Set();
  for (const file of list) {
    if (seen.has(file)) continue; seen.add(file);
    const src = fs.readFileSync(file, 'utf8');
    if (/^\s*(export|import)\s/.test(src)) { skipped++; continue; }
    results.push(checkFile(MS, file, src, options));
    if (options.fuzz > 0) {
      const rnd = xorshift((options.seed || 1) * 7919 + results.length);
      for (let m = 0; m < options.fuzz; m++) {
        const mutant = mutate(src, rnd);
        // mutants: both parsers must accept or both reject (and agree on accepted output); the PEG
        // parser reports its furthest failure, which after backtracking can be far from the real
        // problem, so error positions are not compared on random garbage
        const r = checkFile(MS, file, mutant, Object.assign({}, options, { quick: true, lenientPositions: true }));
        if (r.status === 'fail') {
          r.file += ` [mutant ${m}]`;
          if (options.saveFailures) {
            fs.mkdirSync(options.saveFailures, { recursive: true });
            fs.writeFileSync(path.join(options.saveFailures, `${path.basename(file, '.mamba')}-${m}.mamba`), mutant);
          }
          results.push(r);
        }
      }
    }
  }
  if (options.errors) results.push(...checkErrors(MS, options));
  // tdd/parser/parity-exceptions.txt: `path-fragment  # reason` for files where the PEG oracle is known to be wrong
  const excFile = path.join(B.ROOT, 'tdd', 'parser', 'parity-exceptions.txt');
  if (fs.existsSync(excFile)) {
    const exceptions = fs.readFileSync(excFile, 'utf8').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
    for (const r of results) if (r.status === 'fail' && exceptions.some((e) => r.file.includes(e))) r.status = 'known';
  }
  const mismatches = results.filter((r) => r.status === 'fail');
  return { results, mismatches, skipped, total: results.length };
}

if (require.main === module) {
  const options = {
    compiler: opt('--compiler', null) ? path.resolve(B.ROOT, opt('--compiler', null)) : null,
    dirs, only: onlys.length ? onlys : null, diff: has('--diff'), errors: has('--errors'), writeExpected: has('--write-expected'),
    fuzz: parseInt(opt('--fuzz', '0'), 10), seed: parseInt(opt('--seed', '1'), 10), saveFailures: opt('--save-failures', null), quick: has('--quick')
  };
  let out;
  try { out = run(options); } catch (e) { process.stderr.write(`[parity] crash: ${e.stack}\n`); process.exit(2); }
  for (const r of out.results) {
    if (r.status === 'fail') process.stdout.write(`FAIL ${r.file}  ${r.kind}\n    ${r.detail}\n`);
    else if (r.status === 'peg-bug' || r.status === 'both-reject' || r.status === 'known') process.stdout.write(`note ${r.file}  ${r.status}: ${r.kind || ''} ${r.detail}\n`);
  }
  const ok = out.results.filter((r) => r.status === 'ok').length;
  const both = out.results.filter((r) => r.status === 'both-reject').length;
  const bugs = out.results.filter((r) => r.status === 'peg-bug').length;
  process.stdout.write(`[parity] ${out.total} checks: ${ok} identical, ${out.mismatches.length} mismatches, ${both} rejected by both, ${bugs} peg-bug${out.skipped ? `, ${out.skipped} skipped (ESM)` : ''}\n`);
  if (opt('--json', null)) fs.writeFileSync(opt('--json', null), JSON.stringify(out, null, 2));
  process.exit(out.mismatches.length ? 1 : 0);
}

module.exports = { run, compareShape, checkFile };
