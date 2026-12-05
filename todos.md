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
1. PEG fallback: `make(Date).getFullYear()` is rejected (`unexpected "("`); the fast parser constructs `Date` and calls the method.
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
(search `TODO(type-checker)`). All are real gaps, to fix in the types conformance work:
- an `if`/`switch`/comprehension used as a value whose branches disagree (`Int` and `String`) is not
  checked against the annotation (`n :: Int = if c then 1 else ''`, `x :: String = switch …`, `arr :: Number[] = (i for i in [1, 2, ''])`);
- `return` statements inside nested blocks are not checked against the declared return type;
- a member read on a variable declared as a parent class (`b :: A = new B; b.b`) is accepted although `A` has no `b`;
- a method whose declared member type is `Number -> Number` may return a `String`;
- a `constructor :: String -> ()` annotation is not compared with the constructor's parameter list;
- a mixed array literal is accepted for a typed array (`xs :: Int[] = [1, 'two']`; `['two']` alone is rejected);
- `implements` only compares the members a blueprint declares, so a blueprint that declares none of
  the struct's members passes (`tdd/lang/types.spec.mamba`, the two `it.skip` cases);
- destructuring an instance of a blueprint whose fields are assigned in the constructor (`{x, y} = pt`
  with `constructor: (@x, @y) ->`) is rejected with MS2001 "expected {x :: Any, y :: Any}, but this value
  is {}" under `--strict`; the instance type should carry the `@` assignments, or the pattern should be
  accepted gradually (`book/src/A1-LanguageExtras.mamba`);
- `@` inside a plain `->` callback (and inside blueprint methods passed as callbacks) is typed as the
  enclosing scope's object, so `s.get -> f @` reports "expected OS, but this value is {}"
  (`mamba-goat-cafe/models/order.mamba`): `this` in a `->` should be `Any` unless the function is a
  method of a known blueprint;
- a destructuring default makes a missing key an error against a record literal written in place
  (`{width, height = width} = {width: 8}` is MS2001 under `--strict`; against a variable it passes):
  a defaulted member should be optional;
- an object literal whose members come from `Any` values does not fit a struct (`(json :: String) :: Player ->
  raw = JSON.parse json; {name: raw.name, level: raw.level}` is MS2001 "expected Player, but this value is
  {name :: Any, level :: Any}") although an `Any` variable fits any slot: a literal of `Any` members should
  be gradual too;
- generics instantiated with an array type do not match (`words :: Box<String[]> = {value: ['one']}` is
  rejected while `Box<Int>` works);
- a typed `@` parameter (`constructor: (@name :: String) ->`) parses and compiles (2026-12-05) but the
  checker does not check the call against it (`make G 5` passes under `--strict`);
- a struct member typed `T[]?` is treated as required (`struct Day` with `chips :: String[]?`, then
  `d :: Day = {id: 'c'}` is rejected; `Boolean?`/`Any?` members may be missing): the nullable flag on
  an array member must mean optional too;
- nested array types `String[][]` are a syntax error in both parsers (the type model has a boolean
  `isArray`, not an element type), and the checker infers `[['a']]` as `String[]`: give arrays an
  element type (mamba-sites used `Any[]`);
- generics: a generic function called without type arguments crashes the checker (`reading
  'identifier'`), a generic function type with a structural return crashes (`reading 'typeRef'`), a
  generic struct return type is not instantiated (`Box<T>` vs `Box<Int>`), `make Cell 5` on
  `blueprint Cell<A>` without `<Int>` reports "expected A, but this value is Int" (docs agent,
  2026-12-05): infer or default the type arguments to `Any` instead of crashing.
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
