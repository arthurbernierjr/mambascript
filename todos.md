# Roadmap

MambaScript 2.0 shipped the sentence keywords, a working type checker, `waitForIt`,
zero runtime dependencies, MambaView + Decision + the `_` standard library, and a
self-hosted fixpoint build. What comes next, roughly in order:

1. Native ES modules: `grab`/`share` emit `import`/`export` when a project opts in, plus a Node loader hook so `import './x.mamba'` works.
1. Object rest/spread and destructuring defaults (`{a, rest...} = obj`, `{a = 1} = obj`).
1. `??` and native `?.` output (ES2020) behind an output-target option; `let`/`const` emission.
1. `mamba --watch` for compile-on-save.
1. Fold the `mambascript` low-level CLI into `mamba` (one command, sub-commands).
1. Use the 2.0 keywords inside `src/` itself (needs one more bootstrap), then port `vendor/` to MambaScript file by file.
1. Richer type checker: generics at call sites, struct literal checking, `Promise<T>` inference through `waitForIt`, a `--types` report.
1. Documentation site at mambascript.org generated from `docs/reference.md`; upgrade mambascript.org and bigpoppacode.io from 0.5.5 to 2.0.0.
1. Publish `language-mambascript` 0.1.0 to the VS Code marketplace; add an ESLint-style `mamba lint`.
1. Smooth MambaScript: rewrite the Smooth CoffeeScript prelude and chapters for 2.0.

## Found while building the hand-written parser (2026-12-04)
- Compiler crash in raw mode (both parsers): `details = (("#{r.file}" for r in list)[0...10]).join "\n"` compiled with `raw: true, optimise: true` throws "Cannot read properties of undefined (reading 'length')" in compiler.mamba's member-access column arithmetic (the interpolation's leading String has no raw). `mamba file.mamba` hits it because type checking forces raw on. Fix: guard `@expression.raw?` in compiler.mamba:1065-1072.
- PEG parser silently drops accesses after the first in a call-free indented chain (`x = o\n  .a\n  .b` compiles to `o.a`): grammar.pegjs:709. The fast parser keeps the whole chain.
- PEG parser keeps only the first access after `super(...)` (grammar.pegjs:630): `super('x').length` compiles as `super('x')`. The fast parser keeps the chain.
- PEG parser rejects a file whose last line is whitespace with no final newline (`x = 1\n `: "unexpected end of input"); the fast parser accepts it. Listed in scripts/parity.js KNOWN.
- Fuzzing (scripts/parity.js --fuzz) found one mutant the PEG parser accepts and the fast parser rejects: an array literal whose second member is a more-indented `switch` block on the next line (`[a\n    switch ...`). PEG's acceptance comes from backtracking into an unrelated rule; real code never does this. Not mirrored.

## Found while writing ../mamba-cookout (2026-12-05)
Fixed the same day: the fast parser rejected keywords as implicit object keys (`label for: 'email'`) and
`make X` followed by an indented implicit object; MambaView's tag table carried newlines in
`button`, `em`, `hgroup`, `object`, `section`, `tfoot` so those tags were never defined; the jest
transform's cache key ignored `lib/` and served stale output to projects that link the checkout.
Still open:
- Compiler crash (both parsers): a comprehension whose iterable is a parenthesised comprehension, `x = (h r for r in (g i for i in v))`, dies in escodegen with "Unknown expression type: ForStatement". The inner comprehension is compiled as a statement where an expression is required. Workaround: bind the inner comprehension to a variable first.
- Type checker: a declared return type is ignored when the function body is a comprehension. `f = (v :: String) :: String[] -> (p for p in v.split ',' when p)` then `c :: C = {names: f 'a,b'}` (struct C has `names :: String[]`) fails with "required: C, assignee: [struct]". The same with `v.split ','` as the body passes. The comprehension's inferred type should defer to the annotation.
- Grammar (both parsers agree, inherited from the PEG grammar): a postfix `if`/`unless` after an implicit object argument binds to the last value, not the statement. `f a: 1 if c` compiles to `f({a: c ? 1 : void 0})`; CoffeeScript gives `if (c) f({a: 1})`. Express code writes `res.status(403).json msg: 'nope' unless ok` and silently always responds. Fixing it means changing `singleLineImplicitObjectLiteral` values in grammar.pegjs and the fast parser together (and the parity corpus). Until then: braces (`res.json {msg: 'x'} unless ok`) or a block.
