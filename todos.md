# Roadmap

MambaScript 2.0 shipped the sentence keywords, a working type checker, `waitForIt`,
zero runtime dependencies, MambaView + Decision + the `_` standard library, a
self-hosted fixpoint build, and (2026-12-05) destructuring defaults, object rest/spread,
numeric separators and BigInt, computed keys, labeled loops, generators, tagged templates
and ES-module output with a Node loader. What comes next, roughly in order:

1. Leading-dot chaining past a trailing callback (`list\n  .map (x) -> x\n  .filter ...`): the fast parser attaches `.filter` to the callback body, the PEG rejects it; CoffeeScript closes the callback and chains on the call. Today the recipe is to parenthesise the callback. Make both parsers chain like CoffeeScript.
1. PEG fallback: an implicit call on a leading-dot continuation line (`x = list\n  .join ', '`) is rejected (grammar.pegjs:736 allows only member accesses there); the fast parser accepts it. Fix the rule or retire the PEG.
1. PEG fallback: a statement that starts with `(` (`(f)()`, `(d) = 4`) fails with an internal "v is not defined" in the generated grammar; the fast parser compiles both.
1. A default on an `@` target in an object pattern (`{@name, @level = 1} = options`) does not parse in either parser; `{@name, @level} = options` does.
1. PEG fallback: a dotted generic struct name (`struct Entity.Id<A, B>`) used unqualified (`obj :: Id<Int> = …`) crashes the type walker with "Cannot read properties of null (reading 'nodeType')" (the fast parser reports the type error); `tdd/legacy/type-walker.spec.mamba` skips that case under the PEG.
1. PEG fallback: a generic function declared on one line (`identity<T> :: T -> T = (x) -> x`) loses its type parameters, and `wrap<T> :: T -> Box<T> = …` is a syntax error; the two-line form (`name<T> :: …` then `name = …`) works in both parsers.
1. PEG fallback: `make(Date).getFullYear()` is rejected (`unexpected "("`); the fast parser constructs `Date` and calls the method.
1. Chained soaks evaluate the middle link twice: `a?.b?.c` tests `a.b` and then reads `a.b` again (a getter runs twice; CoffeeScript caches it). Deferred to 2.1 by the author on 2026-12-06: cache each soaked intermediate in a temporary.
1. PEG fallback: `await p` / `async ->` compile to calls; the fast parser rejects them with MS1124 (listed in `tdd/parser/parity-exceptions.txt`).
1. `??` and native `?.` output (ES2020) behind an output-target option; `let`/`const` emission; native `**` (so BigInt exponents work); native `class` output, so `blueprint X inheritsFrom <an ES6 class>` can call `super()` (ES5 constructors cannot invoke a class constructor without `new`: mamba-sites).
1. `mamba --watch` for compile-on-save.
1. Fold the `mambascript` low-level CLI into `mamba` (one command, sub-commands).
1. Use the 2.0 keywords inside `src/` itself (needs one more bootstrap), then port `vendor/` to MambaScript file by file.
1. Richer type checker: generics at call sites, struct literal checking, `Promise<T>` inference through `waitForIt`, a `--types` report.
1. Documentation site at mambascript.org generated from `docs/reference.md`; upgrade mambascript.org and bigpoppacode.io from 0.5.5 to 2.0.0.
1. Publish `language-mambascript` 0.1.0 to the VS Code marketplace; add an ESLint-style `mamba lint`.
1. Smooth MambaScript: rewrite the Smooth CoffeeScript prelude and chapters for 2.0.

## Found while building the hand-written parser (2026-12-04)
- (fixed 2026-12-05) Compiler crash in raw mode (both parsers): `details = (("#{r.file}" for r in list)[0...10]).join "\n"` with `raw: true` crashed in the member-access column arithmetic because the interpolation's leading String has no raw. Guarded; tdd/compiler/regressions.spec.mamba.
- PEG parser silently drops accesses after the first in a call-free indented chain (`x = o\n  .a\n  .b` compiles to `o.a`): grammar.pegjs:709. The fast parser keeps the whole chain.
- PEG parser keeps only the first access after `super(...)` (grammar.pegjs:630): `super('x').length` compiles as `super('x')`. The fast parser keeps the chain.
- PEG parser rejects a file whose last line is whitespace with no final newline (`x = 1\n `: "unexpected end of input"); the fast parser accepts it. Listed in scripts/parity.js KNOWN.
- Fuzzing (scripts/parity.js --fuzz) found one mutant the PEG parser accepts and the fast parser rejects: an array literal whose second member is a more-indented `switch` block on the next line (`[a\n    switch ...`). PEG's acceptance comes from backtracking into an unrelated rule; real code never does this. Not mirrored.

## Found while writing ../mamba-cookout (2026-12-05)
Fixed the same day: the fast parser rejected keywords as implicit object keys (`label for: 'email'`) and
`make X` followed by an indented implicit object; MambaView's tag table carried newlines in
`button`, `em`, `hgroup`, `object`, `section`, `tfoot` so those tags were never defined; the jest
transform's cache key ignored `lib/` and served stale output to projects that link the checkout.
Also fixed (tdd/compiler/regressions.spec.mamba): a comprehension whose iterable is a parenthesised
comprehension crashed escodegen ("Unknown expression type: ForStatement"; the ForIn/ForOf rules now
`expr` their target, step and filter); a declared return type (`(v :: String) :: String[] ->`) was
overwritten by the inferred body type, so a comprehension body made the call site `Any[]`-typed and
struct assignments failed; `Any[]` is now acceptable against any array type, like `Any` is.
Still open:
- Grammar (both parsers agree, inherited from the PEG grammar): a postfix `if`/`unless` after an implicit object argument binds to the last value, not the statement. `f a: 1 if c` compiles to `f({a: c ? 1 : void 0})`; CoffeeScript gives `if (c) f({a: 1})`. Express code writes `res.status(403).json msg: 'nope' unless ok` and silently always responds. Fixing it means changing `singleLineImplicitObjectLiteral` values in grammar.pegjs and the fast parser together (and the parity corpus). Until then: braces (`res.json {msg: 'x'} unless ok`) or a block.

## Type checker regressions found by the resurrected 0.x suites (2026-12-05)
`tdd/legacy/type-walker.spec.mamba` has nine `test.skip` cases the 0.x checker rejected and 2.0 accepts
(search `TODO(type-checker)`). Fixed on 2026-12-05 (see the CHANGELOG): branch values of `if`/
`consider`/comprehensions, nested `return`s, method return types, constructor annotations, mixed
array literals, `implements` completeness, typed `@` parameters, blueprint-instance destructuring,
`@` inside plain callbacks, pattern defaults against literals, generics (one-line declarations, calls
without type arguments, structural and generic return types, array type arguments), `T[]?` members,
nested array types (`String[][]`, 2026-12-06; `mamba-sites/devonie/client/data.mamba` can drop its `Any[]`),
unknown members (MS2009: structs strict; blueprint instances closed when their parents are known).
Still open:
- the nine 0.x type-checker rejections skipped in `tdd/legacy/type-walker.spec.mamba` (down-casts,
  class return types, unmatched constructor arguments in the 0.x spelling) are to be re-tried one by
  one against the new rules.
The tenth case (`f :: Int -> Int = (@n) -> n`, an untyped `Any` body) is accepted on purpose: 2.0 types are gradual.

## Output target (2026-12-05)
- `**` compiles to `Math.pow`, so it cannot be used with BigInt operands (`2n ** 64n` throws at run time). A native `**` in the output needs an escodegen precedence entry; do it with the ES2020 output-target option (native `?.`, `??`, `let`/`const`).

## Easter egg candidate (user, 2026-12-05): `the` for constants
`the PI = 3.14159` reads as a sentence. The user's worry: the output declares every variable with a
hoisted `var`, so a real `const` would change scoping rules. Design that avoids it: `the` is a
compile-time constant, not a `const` in the output. The compiler emits the usual `var`, remembers
the name as constant in scope, and reports any later assignment (`PI = 3`, `PI += 1`, `PI++`,
destructuring into PI) as a diagnostic (MS12xx, "PI was declared with `the` and cannot change"),
including inside nested functions. Block scoping stays as it is. For 2.1, with the style guide
marking it Basics.

## Principle (user, 2026-12-05): MambaScript is not a CoffeeScript superset
CoffeeScript 2 input does not have to be valid MambaScript; the resemblance is historical. Keep the
language's own rules (stricter indentation, keywords, lowering) and, when a CoffeeScript-derived test
encodes behaviour that conflicts with them, rewrite or drop the test instead of bending the language.
Labeled loops are an example: `name: forEvery …` as a statement is a label; the same shape as a value
is an implicit object, which is the MambaScript reading of that line.
