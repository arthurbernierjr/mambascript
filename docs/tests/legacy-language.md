# The legacy language suites (`tdd/legacy/*.spec.mamba`, the 0.x suite inherited from CoffeeScript Redux)

These 22 files are the language half of the test suite MambaScript 0.x inherited from CoffeeScript
Redux (Michael Ficarra's rewrite of CoffeeScript, whose grammar and compiler MambaScript grew out of).
Test names of the form `jashkenas/coffee-script#NNNN` cite an issue of the original CoffeeScript;
names of the form `#NN` cite a CoffeeScript Redux issue. The suites were written for a mocha-style
`suite`/`test`/`eq` harness and, until 2026-12-05, were not picked up by jest at all: commit
`7109876d` ("Resurrect the 695 legacy tests under jest") moved them from `tdd/<name>/` and
`tdd/old-tests/` to `tdd/legacy/*.spec.mamba` behind an adapter. The companion type-walker, type-checker
and REPL suites are documented in [legacy-types-and-repl.md](legacy-types-and-repl.md).

Jest counts 613 legacy tests today (315 in the files below, 298 in the type and REPL files); the
"695" in the commit message is not what jest reports and does not match a count of the `test` calls in
the moved files either (614 definitions, two of them the `testRepl` helpers), so treat it as a stale
figure. Under the default parser 35 legacy tests are skipped (21 in the files below), under
`MAMBA_PARSER=peg` 36.

## How the suites run (`tdd/legacy/_harness.mamba`)

Every file starts with `require './_harness'`. The harness is `tdd/old-tests/_setup.mamba` (the old mocha
setup) rewritten for jest; what it changed matters when reading a test:

- `suite`, `test`, `setup`, `teardown`, `test.skip`, `test.only`, `suite.skip` map onto `describe`,
  `it`, `beforeEach`, `afterEach`. Bodies are wrapped by `quiet`, which calls them with a shared `ctx`
  as `this` (so a `setup` hook can store `@shared` for the tests, which jest-circus does not do by
  itself) and swallows any non-promise return value (jest rejects a describe/it callback that returns
  a value; the legacy bodies return whatever their last expression was). A test that takes an argument
  gets a `done` callback.
- `eq`, `neq`, `arrayEq` use `egal` (SameValue: `eq 0, -0` fails, `eq NaN, NaN` passes), not `===`;
  `arrayEq` is recursive. Every function of Node's `assert` is a global (`ok`, `throws`,
  `doesNotThrow`, ...). `inspect` is a global too.
- `CoffeeScript` and `MambaScript` are both the compiler module, so the old spelling in the tests still
  works; `CS`, `JS`, `Repl`, `Parser`, `Optimiser`, `Preprocessor` are globals; `MambaScript.run` and
  `MambaScript.eval` are polyfilled (compile with `bare`, then `Function`/`eval`).
- `parse` goes through `MambaScript.parse` with `parser` taken from `MAMBA_PARSER` (so the whole
  directory runs under both parsers in CI) and `typeCheck: 'off'` unless the caller asks otherwise.
  The old `parse` ran the preprocessor and the PEG parser directly.
- `MAMBA_LIB` is honoured (commit `4e1a362`), so an unswapped build (`lib.stage2`) can run the suite.

Two things the harness cannot change: the spec files themselves are compiled by the jest transform
(`tdd/testprocessor.js`) with the type checker **off** and the optimiser **off** unless
`MAMBA_TYPECHECK`/`MAMBA_PARSER` say otherwise; and `__LINE__` counts the `require` line.

The 2.0 rule that governs every change below is recorded in `todos.md` ("Principle (user,
2026-12-05): MambaScript is not a CoffeeScript superset"): when a CoffeeScript-derived test encodes
behaviour that conflicts with MambaScript's own rules, the test is rewritten or dropped, not the
language.

## What the resurrection changed, file by file (`git show 7109876d`)

Every renamed file gained the `require './_harness'` line and nothing else, except:

| File | Change | Why |
|---|---|---|
| `operators.spec.mamba` | the variable `share` became `shared` in "jashkenas/coffee-script#768" | `share` is a reserved word in 2.0 (`share X` is `module.exports = X`; CHANGELOG "Breaking: New reserved words") |
| `macros.spec.mamba` | `eq 4, __LINE__` became `eq 6, __LINE__`; the `__DATETIMEMS__` check lost its sixty-second window; `__COFFEE_VERSION__` became `__MAMBA_VERSION__` and the `package.json` path gained a `../` | the `require` and a blank line shift the file by two lines; jest caches the compiled file, so the compile-time stamp can be hours old; the macro was renamed with the language |
| `error-messages.spec.mamba` | rewritten (its original was `tdd/old-tests/error-messages.mamba`) | jest installs its own `Error.prepareStackTrace`, so the check runs in a child `mamba` process now |
| `regexps.spec.mamba` (later, commit `ed8f4f4`) | `ok //.test ''` became `ok /(?:)/.test ''` | `//` is rejected since 2.0 (MS1025) |
| `repl.spec.mamba` (later, commit `4e1a362`) | see legacy-types-and-repl.md | the REPL was fixed |

Files the commit deleted rather than moved:

- `tdd/old-tests/cli-eval-errors.mamba` and its two `.coffee` fixtures: both tests were already
  `test.skip` ("broken by new cli interface") and ran `bin/coffee --eval -i --self`; `bin/coffee`, the
  `--self` switch and the `coffeescript` package are gone in 2.0 (CHANGELOG "Removed").
- `tdd/old-tests/cluster.mamba` with `cluster/cluster.coffee` and `cluster.litcoffee`: spawned
  `bin/coffee` on a `.coffee` worker and needed the `semver` package; the litcoffee variant was already
  skipped. No `bin/coffee`, no `semver` (zero runtime dependencies), no literate mode.
- `tdd/old-tests/literate.mamba` and `literatescope.mamba`: the one test was entirely commented out
  ("This test passes in node 0.8, but has some infinite recursion issue ... in 0.10") and parsed a
  `.litcoffee` copy of CoffeeScript's `scope` module with `literate: yes`. MambaScript has no literate
  mode.
- `tdd/types/types.mamba`: 84 lines, every one commented out; it tested `checkAcceptableObject` from
  `src/types`, which no longer exists (`isAcceptable` in `lib/type-checker` replaced it and is covered
  by `tdd/legacy/type-checker.spec.mamba`).
- `tdd/testTemplate.mamba`: the helper preamble (`eq`, `egal`, `arrayEq`, `ok`) and a `## Purpose`
  header with no tests; the same preamble lives on at the top of the classic suites
  (`tdd/assignments`, `tdd/booleans`, `tdd/classes`).
- `tdd/sideEffects/side-effects.mamba`: an empty file (0 bytes). There never was a side-effects suite.
- `tdd/eq.mamba`: a jest-flavoured `eq` nobody required.

Nothing was deleted that asserted something still meaningful.

## arrays.spec.mamba — `suite 'Arrays'` (13 tests, 2 skipped)

**Covers**: array literals and splats (reference: "Values", "Strings, ranges and regular expressions"
for `[a..., b...]`; coverage row "Objects and arrays").

**The tests**

- "simple arrays", "arrays spread over many lines", "nested arrays", "mixed newline/comma
  separators": the length and the members of literals written with every spacing, with trailing
  commas, with newlines instead of commas, with commas and newlines mixed (`1, 2, 3,` then a line
  break), and nested three deep. A regression would be a lexer that stops accepting a trailing comma
  or a newline as a separator, which breaks every multi-line list in real code. The tests end with
  `return` because a comprehension as the last line would otherwise be returned to jest.
- "mixed shorthand objects in array lists": `[a:1, 'b', c:1]` is three members (two implicit objects
  and a string), `[b: 1, a: 2, 100]` is two, `[a:0, b:1, (1 + 1)]` is two. This pins where an implicit
  object stops inside a list: at a member that is not a `key: value` pair. CoffeeScript 1 reads these
  the same way.
- "basic splats": `[a...]`, `[0, a...]`, `[a..., a...]`, `[a..., [a]...]`, `[[0]..., a...]`, nested
  arrays are not flattened. Since 2.0 a spread compiles to `Array.from` (reference "Strings, ranges
  and regular expressions"), so this is also the test that `Array.from` on a plain array is a copy.
- "splats and member access": splatting `obj.a`, `obj::a`, `obj[a]`, `obj::[a]`, `obj?.a`, `obj?::a`,
  `obj?[a]`; the last form, `[obj?::[a]...]`, is commented out. It compiles and runs correctly today
  (checked by hand) and could be restored.
- "splats and function invocation": `[(do fn)...]`, `[fn()...]`, `[(fn 0)...]`, `[fn(0)...]`, and
  the same through `obj.fn`; the splat operand may be any call expression.
- "splats and array-like objects": `[obj...]` for `{0: 1, 1: 2, 2: 3, length: 3}` and
  `[arguments...]` produce real arrays. This is where the 2.0 change to `Array.from` shows: a spread
  of an array-like is a copy, not `[].slice.call`.
- "array splat expansions with assignments": `[a = 0, nums..., b = 4]` assigns `a` and `b` as a side
  effect and the list is `[0, 1, 2, 3, 4]` (evaluation order is left to right).
- "array splats with nested arrays": `[1, 2, a...]` where `a = [[nonce]]` yields `[1, 2, [nonce]]`;
  one level only.

**Skipped**

- `test.skip 'dedented comma style'` ("# Currently syntax error"): a list written as `[`, member, a
  line holding only `,`, member, `]`. Pre-existing in 0.x. Today: "expected ] to close the [ on line 1,
  column 9, found ','". A leading comma on its own line is not a MambaScript layout and should stay
  skipped.
- `test.skip 'jashkenas/coffee-script#1274: `[] = a()` compiles to `false` instead of `a()`'`:
  pre-existing in 0.x. The bug is still real in 2.0: `[] = fn()` compiles to `void 0;` and **the call
  is dropped** (checked with `bin/mamba -c -p`). An empty pattern is useless, but silently discarding
  the right-hand side is wrong; the matching object case is in objects.spec.mamba. Un-skip once the
  compiler keeps the call (or reports the empty pattern).
- The commented-out "listed functions" (a list of three function literals) is not a `test.skip`; it
  parses today (`a.length is 3`, `b.length is 4`), and `tdd/arrays/test.spec.mamba` already asserts
  the two-element version.

**Discarded**: none beyond the harness line.

## classes.spec.mamba — `suite 'Classes'` (52 tests, 6 skipped)

**Covers**: `class`/`extends`/`super` in the classic spelling (reference: "`blueprint` → `class`",
"`inheritsFrom` → `extends`, `super`", "`make` → `new`", "`@` → `this`"). The same file, rewritten with
`blueprint` and `inheritsFrom`, is `tdd/classes/test.spec.mamba` (see [classic.md](classic.md)); the two
run side by side so the classic keywords and the sentence keywords are proven to compile the same way.
This file is listed in `tdd/parser/parity-exceptions.txt` because of the `super(...).length` line in
"classes with a four-level inheritance chain" (the PEG parser keeps only the first access after
`super(...)`).

**The tests, by sub-suite**

*Class Definition*

- "Overriding the static property new doesn't clobber Function::new": a class with a static named
  `new` and a prototype property named `function`, a subclass that deletes its inherited `new`, and a
  patched `Function.prototype.new`. Pins that reserved JavaScript words work as static and prototype
  names and that `extends` copies statics (`TwoClass.new` had to be deleted to fall through).
- "static assignment via colon": `class A then @b: nonce` (one-line class, static via `@b:`).
- "classes with JS-keyword properties": `class: 'class'` as a prototype property and `@class` in a
  method.
- "nothing classes": `c = class` is a function.
- "instance-bound methods and statically-bound methods": `bark: =>` keeps `@name` when the method is
  copied to another object; `@static = =>` is a bound static.
- "anonymous classes", "Implicit objects as static properties", "external constructors"
  (`constructor: classMaker()`: the constructor is an expression evaluated once per class),
  "mild metaprogramming" (`@attr 'power'` defines accessors through `this::[name]`), "namespaced classes
  do not reserve their function name in outside scope" (`class one.Klass` leaves `Klass` undefined),
  "nested classes" (`class @Inner` inside a class body), "variables in constructor bodies are correctly
  scoped" (`x = 1` in the class body is a closure variable shared with methods; a constructor's `y = 20`
  does not leak into the body's `y = 2`), "Issue #924: Static methods in nested classes" (`@B = class`
  with `@c = -> 5`).
- The `jashkenas/coffee-script#1182` quartet: a subclass may set `constructor: ctor` to an external
  function, including after other members; the class body's expressions run in source order
  (`makeFn 1` for the parent expression, `makeFn 2` for a static, `makeFn 3` for the constructor); an
  external constructor with a bound method still gives `method: =>` the instance.
- `#1372`, `#1464`, `#1009`: a bound method may be named `delete`; a bound static (`@boundStatic = =>`)
  keeps the class as `this`; `class @for`, `class @eval`, `class @arguments` produce functions whose
  generated name is not the reserved word (the test inspects `toString()` for `eval (` and
  `arguments (`).
- `#1842`: `=>` inside `=>` inside a class body sees the class as `this`, in a static, in a `do =>`,
  and in an instance method (`ok this instanceof Store`).
- `#1813`: a class definition is an expression (`ident class A then x = 1` returns `A`;
  `ident class B extends A` with an indented body returns `B`).
- `#1966`: an external constructor that returns an object makes `new A` that object (JavaScript's
  `new` semantics are kept).
- `#2052`: `'use strict'` inside a `do ->` followed by a class definition compiles to strict-mode-safe
  code (no octal, no `with`, no duplicate names).

*Class Instantiation*

- '"@" referring to the current instance, and not being coerced into a call': `this instanceof
  ClassName` inside a method.
- "a bound function in a bound function": a bound method that returns bound functions from a loop;
  every one sees `@num`.
- "contructor called with varargs": `new Connection list...` (a splat into `new`).
- "classes wrapped in decorators": `func class Test ...` passes the class to a function that patches
  its prototype.
- "ensure that constructors invoked with splats return a new object": `new Type args...` for a
  plain function constructor, `type1.constructor is Type1`, and "constructors invoked with splats cache
  the function" (`new get() args...` calls `get` once).
- "`new` shouldn't add extra parens": `new Date().constructor is Date`, which pins the precedence of
  `new X()` followed by an access (the parenthesised form constructs first).
- "`new` works against bare function": `new ->` and `new =>` (a function literal as the operand of
  `new`).

*Inheritance and Super*

- "classes with a four-level inheritance chain": `super('one/') + string` up a chain of three
  subclasses, one of them anonymous (`SecondChild = class extends FirstChild`), one with a constructor
  that delegates to a plain function. Two assertions are commented out: `eq result,
  '9two/three/four'` ("can't pass super('one/').length + string") and the `@array` check. The first
  works under the fast parser today (`super('one/').length + string` yields `9four` in a two-level
  check by hand), but not under the PEG fallback, which is why the file is a parity exception; restore
  the assertion when the PEG parser is retired.
- "constructors with inheritance and super": `identity super 'super-' + arg` (super as an argument).
- "super with plain ol' functions as the original constructors": `SuperClass extends TopClass` as
  a statement (the `extends` operator) and `super` inside a function assigned to `::func`.
- "super() calls in constructors of classes that are defined as object properties": `class Hive.Bee
  extends Hive` with a bare `super` in the constructor.
- "calling super and passing along all arguments": bare `super` forwards `arguments`.
- `#1313` (a `prop: nonce` before an empty constructor is still on the prototype), `#1482`
  (`class B extends id A`: the parent is an expression), `#1598` (bare `super` in a static method calls
  the parent's static), `#1876` (`class @A extends A`), `#1980` (a bound static on a subclass),
  "bound function literals as constructors should be treated as unbound" (`constructor: =>` still
  constructs), "super function" (bare `super`, `super 3`, `a = super`, `v = 2 * super 3` as a value
  inside a method, the last one pinning that `super` with an argument is an expression).
- `#199`, `#205`, `#201`: an implicit object as a static (`@prop:` with an indented object); an
  implicit object `a: b: 0` followed by `c: 1` leaves `c` on the prototype, not inside `a`; a subclass
  without a constructor inherits the parent's (and calls it once per `new`).

**Skipped**

- "basic classes, again, but in the manual prototype style" (no comment, pre-existing in 0.x):
  chained `ThirdChild extends SecondChild extends FirstChild extends Base` as one statement and
  `super` inside functions assigned to `Base::func` after the fact. Re-tried while writing classic.md:
  the body passes today under both parsers (both `ok` assertions are true; `extends` used as an
  operator is right-associative and `super` in a `::func` assignment finds the parent). Un-skip it here
  and in `tdd/classes/test.spec.mamba`.
- "classes with static-level implicit objects" (pre-existing): expects `@static = one: 1` followed by
  a dedented `two: 2` to leave `two` on the prototype, but `@static = one: 1,` (trailing comma) to pull
  `two` into the static. Today both forms put `two` inside the static object (`A['static'] = {one: 1,
  two: 2}` by hand). This is the implicit-object continuation rule: an implicit object continues on
  the next line at the same indentation. The 0.x expectation came from CoffeeScript 1's lexer, which
  closed the object at the line end unless a comma said otherwise. Keep skipped; the cost is that a
  one-line `@static = key: value` followed by prototype members needs braces.
- "exectuable class bodies" (pre-existing): `if true then b: 'b' else c: 'c'` as a class body line is
  expected to define `b`. Today it compiles to a discarded object expression (`({b: 'b'})`), so
  `(new A).b` is `undefined` and the checker warns "A has no member b". CoffeeScript 1 treats a
  conditional in a class body as defining members. MambaScript does not; keep skipped (the cost: a
  conditional member needs `A::b = 'b' if cond` after the class).
- "jashkenas/coffee-script#1534: class then 'use strict'" (pre-existing): directive prologues inside a
  class body (`class then 'use strict'; do -> ok this` must throw, and comments and other directives
  before `'use strict'` must not disable it). Depends on `CoffeeScript.run` and on an ES5 strict-mode
  subtlety nobody writes by hand; keep skipped.
- "`class extends this`" ("# Currently syntax error", pre-existing): `B = class extends this`
  inside a function called with `.call A`. **The comment is stale**: today the fast parser accepts
  it and the compiler emits `return .prototype.func.apply(this, arguments) + ' B'`, which is not
  JavaScript (the parent expression `this` is lost in the generated `super` call). Keep skipped, but
  this is a miscompile, not a syntax error; it belongs in `todos.md`.
- "jashkenas/coffee-script#1380: `super` with reserved names" ("# Currently syntax error",
  pre-existing): `do: -> super` and `0: -> super`. **Also stale**: `do: -> super` compiles correctly
  (`C.__super__['do'].apply`), but `0: -> super` emits `B.__super__..apply(this, arguments)`, invalid
  JavaScript (the numeric member name is dropped). Keep skipped; a bug for `todos.md`.

**Discarded**: none.

## comprehensions.spec.mamba — `suite 'Comprehensions'` (8 tests)

**Covers**: comprehensions over lists and ranges, filters, steps and the index variable (reference:
"Comprehensions", "`by` → step", "`when` as a loop filter"; coverage rows "Comprehensions", "`by`
steps, descending ranges", which names this file).

**The tests**

- "comprehensions with no body produce `undefined` for each entry": `(undefined for a in [0..9])`
  equals `for b in [0..9] then` (an empty `then` body collects `undefined`s rather than failing).
- "#66: `throw` as the final expression in the body of a comprehension": a function whose body is a
  loop ending in `throw {}` compiles (a `throw` cannot be collected as a value; the compiler must not
  try).
- "comprehensions over static, integral ranges": `(a for a in [0..9])` is `[0..9]`, same for `...`.
- "#234: value may be omitted in for-in comprehensions": `0 for in [0..3]` (no loop variable), with a
  call as the body so the body runs once per element, over literal and variable bounds. This is the
  MambaScript spelling of "loop n times"; the CoffeeScript-only `0 for [1..2]` is skipped in
  operators.spec.mamba.
- "filtered comprehensions", "#285: filtered comprehensions over ranges": `when a & 1`, `when a < 4`
  over a list and directly over a range literal.
- "comprehension over range with index": `(k for v, k in [5..8])` is `[0..3]`.
- "#286: stepped loops": `by 3` over a list and a range, with and without the index, and with no loop
  variable. Since 2.0 a range with a literal `by` is counted directly, so this test also guards the
  direct counting loop (CHANGELOG "Range loops").

**Skipped / discarded**: none.

## debugger.spec.mamba — `suite 'Debugger'` (4 tests)

**Covers**: the `debugger` statement. "should parse" (`debugger` alone), "cannot be used as value"
(`x = debugger` must not parse: it is a statement, like `return`), and two tests that put a
`debugger` as the last statement of a test function, bare and under `if x then debugger`, which
checks that the implicit return does not try to return a `debugger`. No skips, no changes.

## error-messages.spec.mamba — `suite 'Error Messages'` (1 test)

**Covers**: the stack-trace patch in `src/run.mamba` (`mamba` installs an `Error.prepareStackTrace`
that maps frames back to `.mamba` sources).

"patched stack trace prelude consistency with V8": writes a three-line program to the OS temp
directory, runs it with `bin/mamba`, and checks that `err.stack` starts with `Error\n` for a bare
error and `Error: message\n` for one with a message, exactly as V8 prints them. If the patch ever
changed the prelude (for instance by printing the mapped file name first), every tool that parses
stack traces would break.

**Discarded**: the original (`tdd/old-tests/error-messages.mamba`) made the same assertions in
process. Under jest the process-wide `prepareStackTrace` is jest's own, so the in-process version
tested jest, not MambaScript; the rewrite is the honest form.

## function-invocation.spec.mamba — `suite 'Function Invocation'` (56 tests, 6 skipped)

**Covers**: calls with and without parentheses, implicit objects as arguments, splats in calls,
implicit and explicit returns, `do`, soaked calls (reference: "Program structure", "Indentation and
lines", "`do` → call immediately", "`a?.b`, `a?[i]`, `a?()` → soak"; coverage row "Functions:
literals, implicit calls, splats, defaults, `=>`").

**The tests**

*Argument passing and layout*

- "basic argument passing", "passing arguments on separate lines" (arguments on their own indented
  lines inside parentheses; `eq b,` with the second argument on the next line), "optional parens can be
  used in a nested fashion" (`call ->` whose body is another `call ->`), "hanging commas and semicolons
  in argument list": `fn(0,1,)` is two arguments, `fn 0, 1,` followed by `2` on the next line **at the
  same indentation** is three, `fn(0, 1; 2)` is two (a `;` ends the call's argument list). Note the
  middle case: CHANGELOG "Breaking" says "a trailing comma continuing an implicit call" is rejected, and
  `tdd/AUTHORING.md` says `f 1,` then an indented `2` does not continue; this test shows the
  non-indented continuation is accepted. The docs could say so.
- "function invocation" (`return if true` returns `undefined`; `("hello".slice) 3` calls a
  parenthesised member), "And even with strange things like this:" (`funcs[1] 5`), "More fun with
  optional parens." (`fn(fn {prop: 101}).prop`, `okFunc -> true`), "chained function calls"
  (`identityWrap(identityWrap(nonce))()()` and the parenthesis-free spelling), "Multi-blocks with
  optional parens.", "method calls" (`obj.fastAdd (20), 20`: a parenthesised first argument with a
  space is still an argument, not a call on `fastAdd`).
- "Ensure that functions can have a trailing comma in their argument list": `mult(1, 2,)`, and a
  comprehension splatted as the argument list.
- "`this` should be able to invoke a function": `this nonce` when `this` is a function.
- "Trying an implicit object call with a trailing function.": `meth 'apple', b: 1, a: 13, ->` with
  an indented body: the implicit object ends before the function literal.
- "Ensure that empty functions don't return mistaken values.": `(@param, @rest...) ->` returns
  `undefined`, not the last `@` assignment.
- "Implicit call with a trailing if statement as a param." (`func 'one', if false then 100 else 13`),
  "TODO: find out what this test case is testing and rename it" (stale name inherited from Redux; it
  checks `x {one: ident 1}, (obj) ->` with a two-line body), "More paren compilation tests:"
  (`reverse([1, 2].concat 3)`), "Test for inline functions with parentheses and implicit calls."
  (`combine (-> 1 + 2), 3`), "Test for calls/parens/multiline-chains." (`(f 1).toString()` then an
  indented `.length`), "Test implicit calls in functions in parens:" (an IIFE written as `((val) ->
  ...)(10)`), "Ensure that chained calls with indented implicit object literals below are alright."
  (`.method(` newline `101` newline `).second(` with an implicit object inside), "Implicit objects
  with number arguments." (`prop: func "a", 1` inside an implicit object), "Non-spaced unary and
  binary operators should cause a function call." (`func +5`, `func -5` are calls because of the
  space before and none after), "Prefix unary assignment operators are allowed in parenless calls."
  (`func --val`).
- `#855`: `contextTest array...` calls with `this` being the global object (the call is not turned
  into `.apply(obj, ...)` with a wrong receiver).
- `#904` and "Simple Destructuring function arguments with same-named variables in scope": a
  destructuring parameter `([a, b]) ->` shadows outer `a` and `b` (they are parameters, not
  assignments to the enclosing scope).
- "caching base value": `obj[obj.index++].method([]...)`: the receiver expression is evaluated
  once when a splat forces `.apply`.

*Splats*

- "passing splats to functions" (`id id [0..4]...`; `fn range..., 4, [5...8]...` with a middle rest
  parameter), "splat variables are local to the function" (a rest parameter named like an outer
  variable does not clobber it), "Issue 894: Splatting against constructor-chained functions."
  (`new Foo().bar([101]...)`), "Functions with splats being called with too few arguments."
  (`(first, variable..., penultimate, ultimate) ->` called with two arguments gives `penultimate` the
  second), `#1011` (`11.toString [2]...` and `69.0.toString [4]...`: a number literal followed by a
  member access), "splats and the `new` operator" (two tests: a constructor returning `null` still
  constructs; one returning a function returns it).

*Returns and `new`*

- "implicit return" (the last expression is returned even when followed by block or line comments),
  "implicit returns with multiple branches" (an `if`/`else` as the last expression), "implicit returns
  with switches" (`when nonce then nonce` / `else return undefined`), "preserve context when generating
  closure wrappers for expression conversions" (`this.result = if false ... else ...` inside a method:
  the `if` becomes a closure that must keep `this`).
- "usage of `new` is careful about where the invocation parens end up": `new do -> ->` constructs the
  function returned by `do`. The sibling `new try Array` is commented out.
- "implicit call against control structures": `save switch ...`, `save if ... else ...`, `save
  unless ... else ...`, `save try ... catch error ...`, and the one-line `save try doesnt(exist) catch
  error then 'caught2'`. Every statement form is usable as an argument.
- `#1420` (`(fn() -> nonce)`: a call followed by a function literal passes the function to the call's
  result), `#1416` twice (`new new -> -> {}` and `new new fn(a)(b)` keep both `new`s), `#1840`
  (`protoAccess()::id` after a call), `#960` "improved 'do'" (`do (nonExistent = 'one') ->` declares
  and passes; `do (overridden = 2) ->` shadows; `do func = (_two) ->` returns the function and names it;
  `do o.f = (_two) ->`).
- "soaked function application": `f?(0, 1)`, `f? 0, 1`, `f?` with an indented implicit object, before
  and after `f` is defined.
- `#205`: `fn a: 0` followed by a dedented `b: 1` and `0` lines: the implicit object ends at the line
  (`'b' not of o`). Compare the classes test with the same number.
- `#220`: `do (i) =>` and `do =>` with a bound function.
- `#140`: a closing parenthesis closes every indentation opened inside it (`(->` newline body
  `nonce)()`, `id(` newline `nonce)`, `{a: ->` newline `nonce}.a()`).

**Skipped** (all six are "# Currently syntax error" and pre-existing in 0.x; checked by hand today)

- "Passing multiple functions without paren-wrapping is legal, and should compile." and "Test more
  function passing:": the second function argument starts on a line that begins with `,` (`sum ->`
  newline body newline `, ->`), and `sum(1` newline `, 2)`. Rejected: "unexpected ','". A leading comma
  is not a MambaScript continuation; the readable form is `sum (-> 7 + 9), (-> 1 + 3)`. Keep skipped.
- "Chained blocks, with proper indentation levels:" and "Test newline-supressed call chains with
  nested functions.": `counter` newline `.tick ->` newline body newline `.tick ->`. Rejected:
  "expected the indented block to end here, found '.'". This is item 1 of `todos.md`'s roadmap
  ("Leading-dot chaining past a trailing callback ... Make both parsers chain like CoffeeScript");
  the recipe today is to parenthesise the callback. Un-skip both when that lands.
- "splats with super() within classes.": `super nums...`. Not a syntax error any more: the compiler
  **crashes** with `this.instanceof is not a function` (an internal error, no diagnostic). A real bug
  for `todos.md`; keep skipped until fixed.
- "don't wrap 'pure' statements in a closure": a function whose last statement is a `for` loop with
  `return item if item is nonce` inside. Not a syntax error: the compiler crashes with "Cannot use a
  ReturnStatement as a value" (the loop in tail position is collected as the function's value, and the
  `return` inside it cannot be an expression). MambaScript's rule (`tdd/AUTHORING.md`: "A function
  that ends in a loop returns the collected list; add an explicit `return` when that is not wanted")
  makes the program questionable, but the answer should be a diagnostic, not a crash. Keep skipped;
  file the crash.

**Discarded**: none.

## functions.spec.mamba — `suite 'Function Literals'` (26 tests, 1 skipped)

**Covers**: function definition, bound functions, parameter lists (splats, `@` parameters, defaults,
destructuring) (reference: "Program structure"; coverage row "Functions: literals, implicit calls,
splats, defaults, `=>`", which names this file).

**The tests**

*Function Definition*: "basic functions", "empty functions" (`->`, `() ->`, `(->` newline `)` all
return `undefined`), "multiple nested single-line functions" (`(x) -> (x) -> (x) -> x`), "multiple
nested single-line functions mixed with implicit calls" (a one-liner with four nested arrows and three
implicit calls only has to compile), "self-referencing functions" (`changeMe = -> changeMe = 2`: the
assignment inside sees the outer variable), "#1859: inline function bodies shouldn't modify prior
postfix ifs" (`ok true if list.some (x) -> x is 2`: the inline body ends at the line, the postfix `if`
belongs to `ok true`).

*Bound Function Definition*: "basic bound functions" (`=>` keeps the object as `this`, `->` does not,
nested `=>` three deep still does), "fancy bound functions" (`do =>` nested three deep returning
`this.three`), "#1844: bound functions in nested comprehensions causing empty var statements" (a
nested comprehension whose body is `=>` must not emit an empty `var`).

*Parameter List Features*

- "splats" and "function length with splats": a rest parameter first, in the middle, last; the
  generated function's `.length` counts only the parameters before the rest (`(_, _1, splat..., _2)`
  has length 3).
- "destructured splatted parameters": `([a...]) ->` and `([a...], b...) ->`.
- "@-parameters: automatically assign an argument's value to a property of the context": `(@prop)
  ->` assigns `context.prop`; `(splat..., @prop) ->`; inside the body `@prop` is the value and `prop`
  is not a local (`typeof prop` is `'undefined'`). The `(@prop...) ->` case is commented out; "#288:
  at-splat" below parses it.
- "@-parameters and splats with constructors": `constructor: (@first, splat..., @last) ->`.
- "default values": a default on the last, a middle and the first parameter, with `undefined` and
  `null` triggering the default and `false` not (reference "Destructuring defaults": "the same `==
  null` rule as parameter defaults"); this is the rule that differs from a naive `||` default.
- "default values with @-parameters" (`(q = nonceA, @p = nonceB) ->`), "default values with splatted
  arguments" (`(a = 2, b..., c = 3, d = 5) ->` with zero to four arguments: the rest absorbs the
  middle), "default values with function calls" (a default is evaluated each call, only when needed:
  `counter` goes 1, then 2), "#229: default values with destructuring" (`({a} = {a: nonceA}) ->`).
- "arguments vs parameters" (`f (x) -> nonce` and `g(f) -> nonce`: a function literal after a call is
  an argument), "#2258: allow whitespace-style parameter lists in function definitions" (parameters on
  separate lines with or without commas), "#66: functions whose final expression is `throw` should
  compile" (bare and under a postfix `if`), "#270: splat in parameter list should shadow outer
  variables", "#273: destructuring in parameter list should shadow outer variables", "#288: at-splat"
  (`(@a...) ->`, `(a, @b...) ->`, `(@a..., b) ->` parse).

**Skipped**

- `test.skip "destructuring splats"` (pre-existing, no comment): `(([{a: [b], c}]...) -> ...) {a:
  [1], c: 2}` (a rest parameter that is itself a pattern). It compiles and runs correctly today
  (prints `1 2` by hand). Un-skip.

**Discarded**: none.

## macros.spec.mamba — `suite 'Macros'` (5 tests)

**Covers**: the compile-time macros (reference "Comments, embedded JavaScript and macros"; coverage
row "Comments, backtick JavaScript, macros").

"__LINE__" (`eq 6, __LINE__`: line 1 is the harness `require`, 2 blank, 3 `suite`, 4 blank, 5 `test`,
6 the assertion), "__DATE__" (`(new Date).toDateString()[4..]`, so the test is wrong around
midnight), "__TIME__" (`hh:mm:ss`), "__DATETIMEMS__" (at most `Date.now()` and between 1e12 and 1e13),
"__MAMBA_VERSION__" (equals `package.json`'s `version`).

**Discarded**: the original `tdd/macros/macros.mamba` asserted `eq 4, __LINE__`, `-6e4 <
(__DATETIMEMS__ - new Date) < 6e4` and `__COFFEE_VERSION__`. The line moved because of the harness
line; the window was dropped because jest caches the compiled spec and runs the cached JavaScript, so
the stamp is the time of the last compile (the test says so: "compile time, not run time: jest caches
the compiled file, so only sanity bounds hold"); the macro was renamed with the language. The 2.0
behaviour is the same macro semantics; what was lost is a check that `__DATETIMEMS__` is *recent*,
which only a fresh compile can prove (`tdd/lang/comments-embedded-js-macros.spec.mamba` compiles
sources itself).

## member-access.spec.mamba — `suite 'Member Access'` (4 tests)

**Covers**: `.`, `[]`, `::`, `::[]` and their soaked forms, and indented chains (reference "`a?.b`,
`a?[i]`, `a?()` → soak", "Indentation and lines").

- "various basic member accesses": thirty-two assertions over `obj.a`, `obj?.a`, `obj?.a.b`,
  `obj?.a[b]`, the same with `[a]`, `::b` and `::[b]`, each against a real object and against `nil =
  null`: the plain forms throw on `null`, the soaked forms yield `undefined` and soak the rest of the
  chain (`nil?.a.b` is `undefined`, not a throw). A regression here is a soak that stops protecting the
  accesses after it.
- "dynamically accessing non-identifierNames": `obj['a-b']`.
- "#171: dynamic member access on list comprehensions": `(x ** 2 for x in [0..4])[2]` (indexing a
  parenthesised comprehension).
- "indented member access": `o` newline `.a()` newline `.b` newline `.c()` at the same indentation,
  indented, and with uneven indentation (`.b` deeper than `.a()`, `.c()` back out); and the same
  without the trailing call. The deepest staircase without calls (`.a()`, `.b` deeper, `.c` deeper
  still) is commented out; it compiles and runs today (checked by hand) and could be restored. The
  2.0 rule (reference "Indentation and lines": a line starting with `.` continues the innermost
  expression) covers every live case here. `todos.md` records that the PEG parser used to drop
  accesses after the first in a call-free indented chain; the fast parser keeps them, and this test is
  what shows it.

No skips, no changes.

## module.spec.mamba — `suite 'Module'` (2 tests)

**Covers**: `module X` namespaces (reference "`module` → namespace"; coverage row "`module`
namespaces", which names this file as its only spec).

"module" (`module X` with `@x = 3` gives `X.x`), "nested module" (`module X.Y`). The file defines
`root._module_` itself before the tests because the compiled form is `_module_('X', function (X) {
this.x = 3 })` and the runtime helper is prepended by `mamba` only when a whole file is run (the jest
transform compiles the spec bare). The same two tests, with the same helper, open the type-walker
suite. No skips, no changes.

## objects.spec.mamba — `suite 'Object Literals'` (24 tests, 4 skipped)

**Covers**: explicit and implicit object literals, reserved words as keys, implicit objects inside
conditionals, loops and classes (reference "Values", "Indentation and lines"; coverage row "Objects and
arrays").

**The tests**

*Basic Objects*

- "basic literals": every spacing, a trailing comma, numeric keys (`{0: nonce}[0]`, `{0x0: nonce}[0]`,
  `{1e3: nonce}[1e3]`), quoted keys with spaces.
- "reserved words as keys": `{not: nonce}.not` (a MambaScript word) and `{default: nonce}.default`
  (a JavaScript word).
- "listed functions", "function context" (`{fn: -> @nonce}.fn()`), "implicit member shorthand"
  (`{nonce}` and `{@nonce}`), "function calls in object literals" (`{a: fn 0, 1, nonce, 2}`: the call
  takes every following argument).
- `#542`: `{f: -> a = true}.f() + 1` as a statement (an object literal at the start of a line is an
  expression, not a block).
- `#1436`: `obj.for = 'for' of obj` (`for` as a property name on both sides).

*Implicit Objects*

- "implicit object literals" (two levels of indentation), "implicit objects as part of chained calls"
  (`pluck pluck pluck a: a: a: 100`), "multiple dedentations in implicit object literals" (a function
  value whose body is an implicit object, followed by a dedented key), `#1961`/`#1974` (`obj ?=` and
  `obj or=` with an indented implicit object), `#2207` (`key: for i in [1, 2, 3] then i` as an
  implicit object's value in a function body), "#122 implicit object literal in conditional body"
  (`result: yes` as the body of `switch`/`when`, `if`, `unless ... else`, `while`, a `for ... in` and a
  `for ... of`: each produces an object or at least runs; `eq l, 3` and `eq n, '3'` check the loops
  ran), `#170` (implicit objects nested inside an explicit `{}`), `#266` (`a: aa: 0` inline inside a
  multi-line implicit object), `#258` (`a = class: 'b'`), `#259` (`attributes:` newline `class: 'c'`
  inside a class body, and `Bar::render.apply(this, arguments)`), `#253` (a value on its own indented
  line after `a:`).
- "explicit objects nested under implicit objects" has **no body**: it is an empty test that passes
  vacuously (stale since Redux). Either write the assertion or delete it.

**Skipped**

- `#1274` "`{} = a()` should not optimise away a()" (pre-existing): the object twin of the arrays
  case; still a real bug (`{} = fn()` drops the call, checked by hand).
- `#1513` "Top level bare objects need to be wrapped in parens for unary and existence ops"
  (pre-existing): `CoffeeScript.run '{}?', bare: true` and `'{}.a++'` must not throw. Both compile
  today (`{}?` is optimised to nothing, `{}.a++` to `({}.a++)`); the harness provides `run`. Un-skip.
- "invoking functions with implicit object literals" ("# Currently syntax error", pre-existing): a
  long CoffeeScript-1 layout catalogue (`getA` newline indented `a: 10`; `getA a,` newline indented
  `b:1` expected to be `undefined`; `getA b:1,` newline `a:43` (same indentation) expected to be 43 but
  `getA b:1,` newline indented `a:62` expected `undefined`; `throws -> CoffeeScript.compile 'a = b:1,
  c'`). Parts of it hold in 2.0 (`getA` with an indented `a: 10` gives 10), but the expectations encode
  CoffeeScript 1's lexer rather than a rule MambaScript wants (reference "Indentation and lines": an
  implicit object may continue below its call). Keep skipped under the not-a-superset principle; the
  live rule is pinned by `tdd/lang/indentation.spec.mamba` and `tdd/parser/fixtures/keyword-keys.mamba`.
- `#1871` "Special case for IMPLICIT_END in the middle of an implicit object" (pre-existing): `result
  = ident one: 1 if false` must leave `result` untouched, and `two: 2 for i in [1..3]` inside an
  implicit object must be a loop. The first is the bug recorded in `todos.md` ("a postfix `if`/`unless`
  after an implicit object argument binds to the last value, not the statement ... Express code writes
  `res.status(403).json msg: 'nope' unless ok` and silently always responds"); by hand it yields `{one:
  undefined}`. Keep skipped until the grammar fix lands in both parsers, then un-skip: this is the
  most user-visible open bug in the legacy suite.

**Discarded**: none.

## operators.spec.mamba — `suite 'Operators'` (49 tests, 1 skipped)

**Covers**: arithmetic, bitwise, `**`, `instanceof`, `::`, division versus regex, the existential
operators, `is`/`==`, `in`/`of`, chained comparison, `extends`, `until` (reference "Operators",
"Existence"; coverage row "Operators and word aliases, chained comparisons, `in`/`of`/`has`").

**The tests**

*Spacing and precedence*

- "binary maths operators do not require spaces" (`a*-b`, `a/-b`), "operators should respect new
  lines as spaced" (`a = 123 +` newline `456` at the same indentation; the reference rule "the right
  side continues on the next line at the same indentation"), "multiple operators should space
  themselves" (`(+ +1)` is not `++1`), "bitwise operators" (`& | ^ << >> >>>` and their compound
  forms), "instanceof", "not instanceof", "use `::` operator on keyword `this`" (`this::prop`),
  "variously spaced divisions following a dynamic member access" (`o[1]/1`, `o[p] /1`, `o[1]/ p`,
  `o[p] / p`: sixteen spellings, all division, none a regex: the lexer's regex-versus-division rule
  after `]`), `#2026` "exponentiation operator via `**`" (value, precedence over `*`, right
  associativity, `**=`). `**` compiles to `Math.pow` (reference "Operators"), which is why
  `tdd/lang/numbers.spec.mamba` and `todos.md` record that BigInt exponents are unsupported.

*Existential Operator (Binary)*: "binary existential operator" (`a ? nonce` when `a` is undeclared,
`null`, `false`, `0`: only `null`/`undefined` fall through), "... conditionally evaluates second
operand", "... with negative number" (`null ? - 1`), "binary existential with statement LHS" (`(if a
then b else c()) ? c`), "#85: binary existential with cached LHS" (`a?.b() ? c` as a statement).

*Existential Operator (Unary)*: "postfix existential operator" (`nonexistent?` on an undeclared name
is `false`, declared `true`/`false` values are `true`), "... only evaluates its operand once",
"negated postfix existential operator" (`!nothing?.value`), "... on expressions" (`(1 or 0)?`).

*`is`,`isnt`,`==`,`!=`*: "`==` and `is` should be interchangeable", "`!=` and `isnt` should be
interchangeable": `==` is strict equality. This is the rule that differs from JavaScript
(`tdd/AUTHORING.md`: "there is no `==`; `is` is always strict"), and `===` is rejected with a hint
(MS1124, "=== is JavaScript; MambaScript spells it is") so nobody writes the JavaScript spelling.

*[not] in/of*: "in, of" (`0 of arr` is `0 in arr` in JavaScript, `1 in arr` is membership), "not in,
not of", "`in` should be able to operate on an array literal" (plus the cache check: `val++ in arr`
evaluates `val++` once), "`in` with cache and `__indexOf` should work in argument lists" (`[Object()
in Array()].length`), `#737` (`1 in [1] and 1`: `in` binds tighter than `and`), `#768` (`a() not in
[b(), c()]` evaluates `a`, `b`, `c` in that order; this is the test whose `share` variable was renamed),
`#1099` twice (`5 in []` compiles to `false` and `0 not in []` to `true`), `#1354` (`9 in [3, a...]`:
a splat disables the `===`-chain optimisation; today it compiles to `in$(9, [3].concat(Array.from(a)))`),
`#1100` (precedence inside the literal: `0 in [1 and 0]`), `#1630` "`in` should check `hasOwnProperty`"
(`undefined not in {length: 1}`; the name is stale: the `in$` helper walks `0...length` with `i in list`
and compares with `===`, so a hole or a non-array is never a hit).

*Chained Comparison*: "chainable operators" (`100 > 10 > 1 > 0 > -1`), "`is` and `isnt` may be
chained", "different comparison operators may be combined" (`10 < 20 > 2+3 is 5`), "some chainable
operators can be negated by `unless`", "operator precedence: `|` lower than `<`", "preserve
references", "chained operations should evaluate each value only once" (`1 > a++ < 1` compiles to `1 >
(cache$ = a++) && cache$ < 1`), `#891` (`unless 0 > 1 > 2` and a `NaN` chain are inverted as a whole).

*Regressions*: `#1234` (`C::method arr...` applies to `C::`, not `C`), `#1102` (`'' +` newline
`"': '"`: a string containing `': '` does not stop the line continuation), `#1703` (`- --x`),
"Regression with implicit calls against an indented assignment" (`eq 1, a =` newline indented `1`),
`#2155` (`x ?= (-> if true then 'hi')`), `#2197` (`func()? ? 100` calls `func` once), "#85: operands
of ExistsOp must be coerced to expressions" (`f (a ? a?.b())`, `f (a ? while 0 then)`), "#89: extends
operator has side effects and should not be optimised away" (`B extends A` as a statement makes `new
B instanceof A`), "#195: "until" keyword should negate loop condition" (`x++ until x > 10`).

**Skipped**

- `#1714` "lexer bug with raw range `for` followed by `in`" ("# Currently syntax error",
  pre-existing): `0 for [1..2]` (a postfix `for` with no variable and no `in`). Rejected today ("the
  left side of = is not something that can be assigned to", because the parser reads on past the
  line). The MambaScript spelling is `0 for in [1..2]`, tested in comprehensions.spec.mamba. Keep
  skipped.

**Discarded**: `share` became `shared` (commit `7109876d`). `share` is a sentence keyword in 2.0
(`share {add, sub}` is `module.exports.add = ...`); a local variable cannot have the name, and the
test's meaning (evaluation order of `in`) does not depend on it. The cost of the keyword, that any
0.x program using `share` as a name must rename it, is listed in the CHANGELOG "Breaking" section.

## optimisations.spec.mamba — `suite 'Optimisations'` (8 tests)

**Covers**: things the optimiser must *not* do ("by definition, anything that is optimised away will
not be detectable at runtime, so we will have to do tests on the AST structure", says the header; in
practice the suite checks the surviving behaviour). The jest transform runs with the optimiser off,
so these tests pass trivially under jest and prove something only when a file is compiled with
`optimise: yes` (the CLI default): `tdd/compiler/regressions.spec.mamba` and the golden baselines are
where the optimiser is exercised.

"do not optimise away indirect eval" (`(1; eval) 'var ...'` must still create a global), "... declarations in
conditionals" (`if 0 then a = 0` leaves `a` declared and `undefined`), "... in while loops", "... in
for-in loops", "... in for-of loops" (`for own a of {}`), "... in logical not ops" (`not (a = 0)`), "#71:
assume JS literals have side effects, do not eliminate them" (a backtick literal assigning `a`), "#223:
infinite loop when optimising ineffectful code with declarations followed by code with possible
effects" (`a for a in b` then `do c`: the optimiser must terminate).

No skips, no changes.

## poe.spec.mamba and shakespeare.spec.mamba (1 test each)

**Covers**: the parser on English prose. "The Raven" and "Hamlet" feed two stanzas to
`CoffeeScript.parse` and expect them to parse: `Once upon a midnight dreary while I pondered, weak and
weary,` is an implicit call with implicit-call arguments, `While I nodded, nearly napping, ...` likewise,
`floor.` at a line end followed by `Eagerly` is a member access continued on the next line. The point
is not that prose means anything but that the grammar never falls over on it. The resurrection found
one real bug here: the fast parser rejected the trailing dot (`floor.` newline `Eagerly`), which the PEG
grammar and CoffeeScript always allowed; the fix is in the same commit with the fixture
`tdd/parser/fixtures/trailing-dot.mamba`. No skips, no changes.

## ranges.spec.mamba — `suite 'Range Literals'` (11 tests)

**Covers**: range literals as values (reference "Strings, ranges and regular expressions", "`by` →
step"; coverage row "Strings, heredocs, regexes, ranges, slices").

"basic inclusive ranges", "basic exclusive ranges" (including the empty `[1...1]`), "downward ranges"
(`[9..0]`, `[2..-1]`, `[4...1]`: a literal range with a smaller end counts down), "ranges with
variables as enpoints" (`[a..b]` with `b = 3` and then `b = -2`: the direction is decided at run
time, the 2.0 rule from CHANGELOG "Range loops"; `tdd/AUTHORING.md` warns that this is why
`forEvery i in [1...n]` with `n = 0` visits 1 once and `by 1` pins the direction), "ranges with
expressions as endpoints" (`[(a+1)..2*b]`), "large ranges are generated with looping constructs"
(`[99..0]` and `[0...100]` have 100 members: above a size threshold the literal becomes a loop rather
than an array literal), "#1012 slices with arguments object" (`[arguments[0]..9]` inside a function),
"#257: do not reference `arguments` outside of function context" (the generated JavaScript for `f
[a..b]` contains no `arguments`, while `fn -> f arguments, [a..b]` keeps the one the program wrote;
this is a test on `CoffeeScript.cs2js` output), "indexing inclusive ranges", "indexing exclusive ranges"
(`[1..10][-1]` is `undefined`: a range is an array, not a Python sequence), "toString method invocation
on ranges" (`[3..1].toString()` is `"3,2,1"`).

No skips, no changes.

## regexps.spec.mamba — `suite 'Regular Expressions'` (4 tests)

**Covers**: regex literals versus division and heregexes (reference "Strings, ranges and regular
expressions"; coverage row names this file).

- "differentiate regexps from division": with `a` a function whose `valueOf` is 1, `a / b`, `a/ b`,
  `a/b`, `a / b / i`, `b /= a`, `b/=a/i` are all division (value 1), while `a /b/i`, `a(/b/i)` and `a
  /b /i` call `a` with a regex (value 0). The rule: after a value, `/` with no space after it or with
  spaces on both sides is division; `/` preceded by a space and not followed by one starts a regex.
  `tdd/parser/lexer.spec.mamba` checks the same rule at the token level.
- "regexps can start with spaces and = when unambiguous": `a(/ b/i)`, `a(/= b/i)`, `+/ /.test ' '`,
  `+/=/.test '='`.
- "regexps can be empty": `ok /(?:)/.test ''`.
- "#190: heregexen can contain 2 or fewer consecutive slashes": `/// / // ///`.

**Discarded**: the original third test was `ok //.test ''`. Commit `ed8f4f4` ("// is rejected with a
hint (MS1025)") changed it: `7 // 2` had compiled to an empty regular expression applied as a call, a
silent wrong answer for anyone expecting integer division; now both parsers report MS1025 with the
`Math.floor(a / b)` fix, and the one legitimate meaning of `//` (an empty regex) is spelled `/(?:)/`,
as JavaScript itself prints it. The cost is that an empty regex literal cannot be written as `//`;
nobody needs one.

## scope.spec.mamba — `suite 'Scope'` (13 tests)

**Covers**: function-scoped, hoisted variables (reference "Program structure"; coverage row "Scope and
closures", which names this file).

"basics" (a variable assigned inside a function is not visible outside: `throws -> b`), "assignments
within assignments" (`a = b = 0` inside a function declares both there), "reassignments in a closure"
(`do -> a = true` and a named function both assign the outer `a`: first assignment declares, inner
assignments reuse), "vars are function-scoped, not block-scoped" (`a` assigned in both branches of an
`if` is visible after it), "function params are added to scope", "re-assignments of function params",
"... in a loop", "... in a loop used as a value" (assigning to a parameter inside a `while` used as a
value still assigns the parameter, not a fresh variable inside the collecting closure), "#46:
declarations in a loop used as a value" and "#46: declarations in a switch used as a value" (`b = 1`
inside a `while` used as a value, `a = b` inside a `switch` used as a value: the variable is declared in
the enclosing function and readable after the loop), "loop iterators available within the loop", "loop
iterators available outside the loop (ew)" (`v` and `k` survive the loop, the CoffeeScript/MambaScript
rule that `tdd/AUTHORING.md` warns about: closures in a loop share the variable), "`do` acts as `let`"
(`do (nonce) ->` shadows).

No skips, no changes. Note that the whole suite pins the `var` model; `todos.md` records the author's
reason for keeping it ("the output declares every variable with a hoisted `var`, so a real `const`
would change scoping rules").

## slices.spec.mamba — `suite 'Slices'` (8 tests, 1 skipped)

**Covers**: slicing arrays and strings (reference "Strings, ranges and regular expressions": "a slice
is a copy; to replace a stretch, call `splice`").

A `setup` hook stores `@shared = [0..9]`, which is the reason the harness shares `this` between hooks
and tests. "basic slicing" (`[7..9]`, `[2...4]`), "slicing with variables as endpoints", "slicing with
expressions as endpoints" (`[(a+1)..2*b]`, `[a+1...(2*b)]`), "unbounded slicing" (`[7..]`, `[-2..]`,
`[-1...]`, `[...3]`, `[..-7]`, `[..-1]` is the whole list, `[...-1]` drops the last, and two loops that
compare `[a..]` with `[a...]` and `[..a][...-1]` with `[...a]` for every `a` in range), "#930, #835,
#831, #746 #624: inclusive slices to -1 should slice to end" (`[0..-1]`, `[..-1]`, `[1..-1]` end at the
end rather than at `length - 1 + 1 = 0`), "string slicing" (`str[1...1]` is `""`, `str[-5..]`), "#2349:
inclusive slicing to numeric strings" (`[0..10][.."1"]` is `[0, 1]`).

**Skipped**

- `#1722` "operator precedence in unbounded slice compilation" ("# Currently syntax error",
  pre-existing): `list[..n]`, `list[..n or 0]`, `list[..if n then n else 0]`. The first two work
  today. The third is rejected as MS1124 "if cannot be used here"; parenthesised, `list[..(if n then n
  else 0)]` **crashes** the code generator ("Unknown expression type: IfStatement": the `if` is not
  lowered to an expression in a slice bound). Un-skip the first two assertions now; file the crash.

**Discarded**: none. (Slice *assignment*, `a[1..2] = x`, is rejected in 2.0, CHANGELOG "Breaking"; no
legacy test asserted it, so nothing had to be dropped.)

## string-interpolation.spec.mamba — `suite 'String Interpolation'` (14 tests)

**Covers**: `"#{...}"` (reference "Strings, ranges and regular expressions"; coverage row "Strings,
heredocs, regexes, ranges, slices").

One, two and numeric variables at the start, middle and end; "interpolations always produce a string"
(`"#{0}"` is `'0'`); a function call with and without parentheses inside `#{}`; the four arithmetic
operators; "nested interpolation with double quotes" (`"a#{b + "#{c}"}d"`); "nested interpolation with
single quotes (should not interpolate)" (`'#{c}'` inside an interpolation stays literal, the rule
`tdd/AUTHORING.md` lists first); "multiline interpolation" (a double-quoted string spanning lines keeps
the line breaks and the leading spaces of each line, and a `"""` heredoc strips the common indentation:
the 2.0 rule "strings may span lines and keep the line break" from CHANGELOG "Breaking", compared
against an identically laid out literal without interpolation).

No skips, no changes.

## truthiness.spec.mamba — `suite 'Truthiness'` (4 tests)

**Covers**: `Optimiser.isTruthy` and `Optimiser.isFalsey` on AST nodes (a unit test of the
optimiser, not of the language). A `setup` hook defines `@truthy`, `@falsey`, `@neither`. "ints" (0 is
falsey, 1 and `9e9` truthy), "floats" (`0.0` falsey, `0.1`, `1.1`, `1.2e+3` truthy), "strings" (`''`
falsey, `'0'` truthy: JavaScript's rule, not Python's), "assignment" (`a = 1` is truthy, `a = 0` falsey:
the optimiser may fold `if a = 0`). `@neither` is defined but unused. No skips, no changes.

## try-catch-finally.spec.mamba — `suite 'Try/Catch/Finally'` (7 tests)

**Covers**: `try`/`catch`/`finally` in the classic spelling (reference "`attempt` / `onFail` /
`regardless` → `try` / `catch` / `finally`": "`try`, `catch` and `finally` remain synonyms").

"simple try-catch-finally" (counts `t`, `c`, `f` with and without a throw: `finally` always runs,
`catch` only on a throw), "try without catch just suppresses thrown errors" (`try throw {}` on one
line), "a try with a finally does not supress thrown errors" (an inner `try ... finally` rethrows into
the outer `catch`), "catch variable is not let-scoped as in JS" (`catch e then` and `eq nonce, e` after
the statement: the caught value is a function-scoped variable, because the output is `catch (e$) { e =
e$ }`; this differs from JavaScript's block-scoped catch parameter and is the rule the reference shows),
"destructuring in catch" (`catch {nonce: a}`), "parameterless catch" (`catch then ok yes`), "catch with
empty body" (`try throw {} catch finally ok yes`).

No skips, no changes. The 2.0 change that `regardless` no longer returns its last expression
(CHANGELOG "Changed") is not touched by this suite, which never uses `try` as a value;
`tdd/lang/exceptions.spec.mamba` pins it.

## Summary of this area

| Suite | Tests | Skipped | Changed by the port |
|---|---|---|---|
| arrays | 13 | 2 | – |
| classes | 52 | 6 | – |
| comprehensions | 8 | 0 | – |
| debugger | 4 | 0 | – |
| error-messages | 1 | 0 | rewritten as a child process |
| function-invocation | 56 | 6 | – |
| functions | 26 | 1 | – |
| macros | 5 | 0 | `__LINE__`, `__DATETIMEMS__`, `__MAMBA_VERSION__` |
| member-access | 4 | 0 | – |
| module | 2 | 0 | – |
| objects | 24 | 4 | – |
| operators | 49 | 1 | `share` renamed |
| optimisations | 8 | 0 | – |
| poe, shakespeare | 2 | 0 | – |
| ranges | 11 | 0 | – |
| regexps | 4 | 0 | `//` → `/(?:)/` |
| scope | 13 | 0 | – |
| slices | 8 | 1 | – |
| string-interpolation | 14 | 0 | – |
| truthiness | 4 | 0 | – |
| try-catch-finally | 7 | 0 | – |
| **total** | **315** | **21** | |

Of the 21 skips, four could be un-skipped today after a hand check (`destructuring splats`,
`jashkenas/coffee-script#1513`, `#1722` for its first two assertions, and "basic classes, again, but in
the manual prototype style"); five hide compiler crashes
or miscompiles that their "Currently syntax error" comments no longer describe (`class extends this`,
`super` with reserved names, `super nums...`, the `return` inside a collected loop, the `if` in a
slice bound); three are live bugs (`#1274` twice, `#1871`); two wait for the leading-dot chaining fix
(`todos.md` item 1); the remaining eight are CoffeeScript-only layouts that 2.0 does not want.
