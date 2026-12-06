# Language conformance suites: tdd/lang

The twenty-six files in `tdd/lang` are the suites that define MambaScript 2.0. They were written
fresh for 2.0 (commits `be63f00` through `d2f3aa9`, 2026-12-05); none is a port of a CoffeeScript
or 0.x suite, so there is no "original" they discarded from. What they drop is CoffeeScript: each
suite pins the MambaScript reading of a construct, and where that reading differs from
CoffeeScript 2 or JavaScript the section below says so and names the rule in `docs/reference.md`.

**Totals (jest, 2026-12-05):** 26 files, 859 tests, 858 passing, 1 pending (`MS1117` in
error-messages, below), 0 failing. The files hold 413 written `it` blocks; the rest are generated
(one per row of a table in error-messages and modules) and every `describe.each(parsers)` suite
runs each `it` twice, once per parser.

## How the suites run

`tdd/lang/_support.mamba` is the shared harness. Every suite that imports it is wrapped in
`describe.each([['fast'], ['peg']])`, so each test runs against the hand-written parser (the
default) and against the PEG fallback. The helpers:

- `js(src, parser)`: parse (type check off, optimiser on, raw positions) and print bare JavaScript.
- `run(src, parser, globals)`: run that JavaScript in a fresh `vm` context whose `console.log`
  collects into `out`; a program's `present` lines are what the test reads. The context has its own
  `Array`/`Object`, which is why a few suites build their own `run` with `JSON`, `Map`, `Promise`
  and so on injected.
- `first(src)`: the first `present`ed value; `evaluate(expr)`: wraps `expr` in `present (...)`.
- `code(src)`: the JavaScript without the banner, for tests that pin what a construct compiles to.
- `agree(src)`: compiles with both parsers and insists on byte-identical JavaScript. Every suite
  ends with one of these ("parity"); together with `tdd/parser/parity.spec.mamba` (see gates.md)
  they are what lets the PEG stay the oracle for the fast parser.
- `rejects(src, parser, pattern)`: expects a compile error, and checks the message against
  `pattern` **for the fast parser only**: the fallback's messages are generic (`MS1900`) by
  design. Every `rejects` case is therefore half-guarded under the PEG: the PEG must still reject
  the program, it just need not say why. There are 21 such cases, listed per suite and again at
  the end.
- `failure(src)`: returns the error object (code, headline, position) for inspection.

Suites that do not use `_support` (computed-keys, destructuring-defaults, generators,
labeled-loops, modules, numbers, object-rest-spread, tagged-templates) carry a three-line copy of
`js`/`run`, because they were written with their feature (one commit each) before `_support`
existed. They behave the same way. Each of those files ends with a `describe '... (fast parser
diagnostics)'` block that is deliberately fast-only: it asserts error codes and hints, which the
PEG cannot produce.

The transform honours `MAMBA_LIB=lib.stage2` so a freshly built compiler can be tested before it is
swapped into `lib/`.

## The skip and guard inventory

Jest reports one pending test. The rest of the "skips" are parser guards: an `it` that runs under
both parsers but does part (or all) of its work only under `fast`, so it shows as passing.

| Suite | Test | Form | Reason | Un-skip? |
|---|---|---|---|---|
| error-messages | `MS1117 class A⏎  f: ->⏎    super().x.y()` | `it.skip` (`skip: yes` in CASES) | Skipped since the suite was created (`be63f00`). The case's input does not trigger the code: `super().x.y()` is a call followed by a chain, which the fast parser accepts (todos.md notes the PEG keeps only the first access after `super(...)`). `src/fast-parser.mamba:996` raises MS1117 for a property access directly after the keyword, `super.x`, `super[x]`, `super::x`, with no call. | Yes, today: change the case's `src` to `super.x.y()` (verified to raise MS1117 with the same headline) and drop `skip: yes`. |
| classes | `make(X).method() constructs X and then calls the method (the PEG fallback rejects the form)` | `if parser is 'fast'` | todos.md: the PEG rejects `make(Date).getFullYear()` with `unexpected "("`. | When the PEG rule is fixed or the PEG retired. |
| comments-embedded-js-macros | `an unknown macro is an error` | `if parser is 'fast'` | The PEG reads `__NOPE__` as a plain identifier (tdd/parser/parity-exceptions.txt). | Same. |
| indentation | `trailing whitespace and a whitespace-only last line are ignored` (second assertion) | `if parser is 'fast'` | The PEG stops at a whitespace-only last line with no final newline (todos.md; scripts/parity.js KNOWN). | Same. |
| types | `generic functions declared on one line, with structural and generic return types` | `return unless parser is 'fast'` | todos.md: the PEG loses the type parameters of `identity<T> :: T -> T = (x) -> x` and rejects `wrap<T> :: T -> Box<T> = …`. | Same. |
| types | `make of a parenthesised call expression (the PEG fallback rejects the form)` | `if parser is 'fast'` | Same PEG `make(` limitation. | Same. |
| cli (whole suite) | all 17 | spawns with `MAMBA_PARSER: 'fast'` | The suite is about the default parser's rendering; under a `MAMBA_PARSER=peg` run it still tests the fast parser (commit `a92345c`). One test, `--parser peg …`, covers the fallback explicitly. | Not a skip; by design. |
| error-messages (whole suite) | all | `parser: 'fast'` default | Diagnostics with codes are a fast-parser feature; one test checks the PEG's generic MS1900. | By design. |
| eight "fast parser diagnostics" blocks | see per suite | separate `describe` | Error codes and hints. | By design. |

Every guard is a recorded PEG gap; none hides a fast-parser failure.

---

## assignment.spec.mamba

**Covers:** Assignment and destructuring (reference: Values; coverage rows "Assignment and
destructuring", "Destructuring defaults", "Object rest and spread", "`?=`", "Reserved words").
19 `it` blocks, 38 jest tests.

**variables**

- `a variable is declared once, at the top of its scope, however often it is assigned`: the
  output starts with one `var f, x;` for a file that assigns `x` twice, and a function body gets its
  own `var a;`. This is the scoping rule everything else rests on (first assignment declares;
  `var`, hoisted). A regression here would double-declare or leak declarations.
- `assignment is an expression that evaluates to the value`: `(a = 5) + 1` is 6 and `a = b = c = 2`
  chains. Everything-is-an-expression applied to `=`.
- `an inner function assigning an outer name reuses it; a new name is local to the function`:
  `count += 1` in `bump` changes the outer `count`; `local` assigned only inside is `undefined`
  outside. Pins that assignment never shadows (reference: Program structure; ydkjs
  scope-closures makes the same point with the "differs from JavaScript" marker).

**array destructuring**

- `positional, nested, with holes and splats`: `[a, [b, c]]`, `[d, _, e]` (the `_` convention,
  because `[d, , e]` holes are an error, see objects-and-arrays), `[f, rest...]`, `[init..., last]`.
- `a splat in the middle`: `[a, mid..., z]`.
- `swapping two variables`: `[a, b] = [b, a]` really swaps (needs a temporary in the output).
- `destructuring a string or a function result`: `[h, t...] = 'hey'` and `[x, y] = (-> [1, 2])()`.
- `the whole right side is the value of the expression`: `r = ([a, b] = [1, 2])` gives `r` the
  array, not `b`.

**object destructuring**

- `shorthand, renamed, nested, string keys`: `{a, b: c, d: {e}, 'f-g': fg}`.
- `into @ properties`: `{@x, y: @y} = o` in a constructor sets instance properties.
- `mixed arrays inside objects inside arrays`.
- `with defaults and rest together`: `{a = 1, b, others...}` (the two 2.0 additions in one pattern).
- `the source is evaluated once`: a function on the right is called once however many names the
  pattern binds (a naive expansion would call it per name).
- `in function parameters, loop variables and onFail`: patterns work in all three positions,
  including `onFail {message}`.

**compound assignment**

- `every arithmetic and bitwise operator`: `+= -= *= /= %= &= |= ^= <<= >>= >>>= **=` with
  checked results.
- `or=, and=, ?= with properties, evaluating the target once`: `o[key()] or= 1` calls `key()` once
  per statement (3 calls for 3 statements), and the three operators have the right semantics
  (`or=` assigns when falsy, `and=` when truthy, `?=` when null).

**rejected** (4 + 2 `rejects` cases, message pattern checked on the fast parser only)

- `keywords, literals and the value words cannot be assigned to`: `yes = 1`, `3 = x`,
  `nothing = 1`, `'s' = 1` (pattern `/cannot be assigned to|left side of =/`; codes MS1106 and
  MS1105). This is the reserved-word rule: `yes`/`no`/`nothing`/`missing` are values, not names.
- `a call or an operator result cannot be assigned to`: `f() = 1`, `a + b = 1`.

**parity**: one `agree` over splats, nested defaults, rest, `@` targets, `or=`, `?=`, swap and a
computed member target.

**Skipped:** none. **History:** unchanged since `8157a01`.

## async.spec.mamba

**Covers:** `waitForIt` → `await`, `waitForAll` → `await Promise.all` (reference: Async). 12 `it`,
24 jest tests. The suite's `settle` helper runs the program with a real `setTimeout` and awaits a
top-level `done` promise the program stores.

- `a function with waitForIt is async and returns a promise`: `done areYouA Promise` and the
  resolved value is 2. The headline feature: no `async` keyword, the body decides.
- `waitForIt unwraps in sequence; waitForAll runs promises together`: two awaited 5 ms delays give
  `['a', 'b']`; `waitForAll` over a 5 ms and a 1 ms delay returns results in input order.
- `the compiled function is async and the awaited expression is wrapped`: output matches
  `async function … await g()` and `await Promise.all([`.
- `waitForIt in a method and in a bound function`: a `->` method and a `=>` method both become
  async and keep `@`.
- `a rejection becomes an exception for attempt / onFail`: `waitForIt Promise.reject …` inside
  `attempt` lands in `onFail`.
- `an error thrown in an async function rejects its promise`: `panic 'later'` after an await
  rejects with that message (and the message is on an Error, see exceptions).
- `waitForIt inside a loop runs the iterations in order`: `[2, 4, 6]`, not interleaved.
- `waitForIt inside a comprehension makes the enclosing function async`: the await is inside the
  collecting loop's body; the function must still be marked async.
- `synchronous code runs before any awaited continuation`: `['in f', 'after call', 'after await']`,
  the event-loop ordering a user relies on.
- `a top-level waitForIt wraps the program in an async function`: CommonJS output gets an async
  IIFE (the ESM case, a bare top-level `await`, is in modules).
- `an async function returning a value resolves to it, and undefined when nothing is returned`:
  a bare `return` resolves to `undefined` rather than the collected value of a preceding loop.
- `parity`.

**Skipped:** none. **History:** unchanged since `d2f3aa9`.

## classes.spec.mamba

**Covers:** `blueprint` → `class`, `inheritsFrom`/`super`, `make`, `@`, bound methods, `::`
(reference: Classes). 14 `it`, 28 jest tests.

- `a blueprint with a constructor and methods`: `constructor: (@name) ->` and a method using `@`.
- `inheritsFrom, super in the constructor and in methods, and method overriding`: `super name` in
  the constructor, `super()` in an overriding method, `areYouA` across the chain, a default
  `@tricks = []` parameter.
- `a four-level chain keeps super straight`: A→B→C→D, each method calling `super()`, gives `'abcd'`.
  The ES5 lowering wires `super` by hand; a mistake shows as a recursion or a skipped level.
- `statics with @ and prototype access with ::`: `@count = 0` and `@make: ->` in the body are
  statics; `Counter::tick()` reaches the prototype.
- `bound methods stay bound when detached`: `show: => @id` survives `f = w.show; f()`.
- `the body runs as code: computed members and local helpers`: a `forEvery` in the body assigning
  `@::[name]`, and a local `helper` captured by a method. This is a MambaScript/CoffeeScript trait
  JavaScript classes do not have (ydkjs this-objects repeats it as "the blueprint body runs as
  code").
- `anonymous and nested blueprints, blueprint as an expression`: `Outer = blueprint …` with an
  inner `make (blueprint …)`.
- `class and extends are accepted as aliases`: the CoffeeScript spellings still parse (reference:
  `blueprint` → `class` says `class` is a synonym).
- `a typed @ parameter in a constructor`: `(@name :: String, @age :: Int = 1)` compiles and runs
  (added in `f53a657`; the checker side is in types).
- `make(X).method() constructs X and then calls the method (the PEG fallback rejects the form)`:
  fast parser only (guard above). Added in `dcd5475`, when the fast parser was changed to read
  `make(Clock).year()` as CoffeeScript reads `new(Clock).year()`; before that it constructed
  `Clock.year`. The cost: the two parsers disagree on this input until the PEG is fixed.
- `an external constructor function`: `constructor: ctor` where `ctor = (@x) ->`.
- `a blueprint inheriting from an expression`: `inheritsFrom base()`.
- `instances see methods added to the prototype later`: `P::late = -> …` after `make P`.
- `parity`.

**Skipped:** the `make(X).method()` guard. **History:** two tests added after creation
(`f53a657`, `dcd5475`); nothing removed.

## cli.spec.mamba

**Covers:** the `mamba` and `mambascript` commands, type-check modes from the command line,
`--json` diagnostics (reference: Command line, Modes, Environment variables). 17 `it`, 17 jest
tests; runs the binaries in child processes against files in a temp directory, with
`NODE_DISABLE_COLORS=1` and `MAMBA_PARSER=fast` pinned.

**mamba**

- `runs a file and passes the arguments`: `process.argv.slice(2)` is `a,b`.
- `-p prints the compiled JavaScript instead of running or writing it`: output has
  `var present = console.log;` (the built-in global declared with a real `var`, CHANGELOG) and the
  call. `-p` implies `-c` (commit `d2f3aa9`).
- `-c -o compiles files into a directory`: `c.js` appears with `module.exports.answer = 42`.
- `--esm emits import/export, --cjs emits require`.
- `a syntax error prints the frame and exits with 1`: stderr has `SyntaxError`, the headline
  `the right side of + is missing` and a `Fix:` line; status 1.
- `--json prints the diagnostics as JSON for editors`: an array with `code` matching `MS\d{4}`,
  `line`, `headline`, `see` pointing at mambascript.org.
- `--strict turns a type error into exit 1; the default is a warning`: three runs of
  `x :: Int = 'a'`: `--strict` exits 1 with `TypeError` on stderr; the default exits 0, warns on
  stderr and still prints `ran`; `--no-typecheck` is silent. This pins the 2.0 default mode
  (`warn`), the decision that lets untyped 0.x code keep running while typed code gets told.
- `-v prints the version`.

**mambascript**

- `compiles stdin to stdout with --js`; `--cli compiles a string` (expects `var x;\nx = 1;`).
- `-i and -o compile a file to a file, and --source-map-file writes the map` (a v3 map).
- `the banner names the compiler; --bare drops the function wrapper`: `// Generated by
  MambaScript`, `void function () {` without `--bare`, none with it.
- `--parser peg uses the fallback parser and produces the same JavaScript`: the CLI-level parity
  check.
- `--tokens prints the token stream` (`IDENT`, `NUMBER|INT`); `--parse prints the syntax tree`
  (`type: 'Program'`, `AssignOp`).
- `an unknown option is an error with the usage text` (`unrecognized option`, non-zero status).
- `runs a script with --eval implied`.

**Skipped:** none (parser pinned, see inventory). **History:** `a92345c` added the
`MAMBA_PARSER: 'fast'` pin so a `MAMBA_PARSER=peg npx jest` run does not turn the whole suite into a
PEG-rendering suite; nothing removed.

## comments-embedded-js-macros.spec.mamba

**Covers:** Comments, embedded JavaScript and macros (reference section of that name). 13 `it`,
26 jest tests.

**comments**

- `line comments and trailing comments are dropped from the output` and `block comments are
  dropped too`: exact output `var x, y;\nx = 1;\ny = 2;` (comments are not preserved; a pin, since
  CoffeeScript keeps `###` blocks as `/* */`).
- `comments inside objects, arrays, calls and blocks are fine`; `a comment-only line does not
  change indentation` (a flush-left `#` inside an indented block does not dedent); `a # inside a
  string or regex is not a comment`.

**embedded JavaScript**

- `a backtick literal is evaluated as JavaScript where it stands, with the local scope`: it
  compiles to `eval('1 + 1')` and sees `secret`. This is the 2.0 lowering (direct eval), not
  CoffeeScript's verbatim splice; the cost is that embedded code is not optimised and runs through
  `eval`. AUTHORING.md documents the consequence: a function expression needs parentheses, which
  the next test pins: `it can be called like any value (a function needs parentheses, as eval sees
  a statement otherwise)`.
- `an unclosed backtick is an error` (`rejects`, pattern `/JavaScript literal/`, MS1015).

**macros**

- `__LINE__ and __FILENAME__ are replaced at compile time` (line 3; filename from the parse
  option); `__MAMBA_VERSION__ is the compiler version` (equals `MambaScript.VERSION`); `__DATE__,
  __TIME__ and __DATETIMEMS__ are build-time strings and a number`.
- `an unknown macro is an error`: `rejects "x = __NOPE__"` with `/macro/` (MS1115), fast parser
  only (guard above).

**parity**. **Skipped:** the macro guard. **History:** unchanged since `d2f3aa9`.

## comprehensions-ranges-slices.spec.mamba

**Covers:** Comprehensions, `forEvery … in`/`of`, `own`, `by`, `when`, ranges, slices (reference:
Loops; Strings, ranges and regular expressions). 18 `it`, 36 jest tests. This is the suite that
holds the 2.0 range-direction decision.

**comprehensions**

- `array comprehension with when and by`; `index and value` (`for v, i in`); `object comprehension
  with own` (inherited keys appear without `own`, not with it; `for own k, v of`).
- `nested comprehensions and a comprehension over a comprehension`; `the loop variable is not
  leaked into an enclosing comprehension` (inner `j` loop does not disturb the outer count).
- `destructuring in the loop variable` (array and object patterns).
- `keepGoing and bail inside a collecting loop`: `out = for …` with `keepGoing if x is 2` and
  `bail if x is 4` collects `[1, 3]`: skipped iterations contribute nothing.
- `the step is evaluated once, and the bounds are cached`: `by step()` calls `step` once;
  `[lo()..hi()]` calls each bound once, in order.
- `a negative step walks a range down and a list from its end`: `[10..0] by -5`, a list `by -1`
  visits from the end, `by 2` over a list.
- `a variable step decides the direction at run time`: `walk(-2)` is `[6, 4, 2, 0]`, `walk(3)` over
  `[6..0]` is `[]` (wrong sign gives nothing, never an endless loop); same for a list.

**ranges**

- `inclusive, exclusive, descending, empty`: `[1..4] [1...4] [3..1] [2...2] [-1..1]`.
- `variable bounds count in either direction; a step with the wrong sign gives an empty list`:
  `[b..a]` with `b > a` counts down, as a literal and as a loop; `[1..5] by -1` is empty.
- `a static range counts down when its bounds say so; a written by 1 pins the count upwards`:
  `[3..1]` is `[3, 2, 1]`; `[3..1] by 1` is `[]`; with `n = 0`, `[1...n]` visits 1 once but
  `[1...n] by 1` visits nothing; index/value pairs and a `when` filter over a descending range.
  **This is the `by 1` rule** (reference: `by` → step): a range follows its bounds at run time, so
  `forEvery i in [1...n]` with `n = 0` runs once; writing `by 1` pins the direction. CoffeeScript
  has the same run-time direction for variable ranges but treats `by 1` as a no-op; MambaScript
  makes the written step authoritative. The win is the loops in the course corpus
  (`insertionSort` over `[1...a.length] by +1` on an empty list) that would otherwise visit index
  1 of an empty array; the cost is that `by 1` is not a no-op, which surprises a CoffeeScript
  reader, and the authoring guide has to tell corpus writers to add it.
- `large static ranges compile to loops, small ones to literals`: `[1..3]` becomes a literal,
  `[1..100]` a `for`.

**slices and splices**

- `slices with inclusive, exclusive, open and negative ends`; `string slices`.
- `a slice is not an assignment target: use splice`: `rejects "a[1..2] = ['x']"` with `left side
  of = is not something that can be assigned to`, then the `a.splice 1, 2, 'x'` form works.
  **Discard of a CoffeeScript feature:** CoffeeScript's splice assignment `a[1..2] = x` is gone. The
  2.0 reasoning (AUTHORING pitfalls, CHANGELOG Breaking): the form hides a mutation behind
  assignment syntax and has odd semantics for exclusive/negative ends; `splice` says what happens.
  The cost is one more rewrite when porting CoffeeScript.

**parity** over `by`, `own`, nested, open slices, `from`, descending ranges.

**Skipped:** none. **Rejects:** 1. **History:** created in `8157a01` ("Range loops count in the
right direction"); `4e1a362` renamed the static-range test and added the two `by 1` assertions
when the course corpus found `[2..n]` counting down for `n < 2`. Nothing removed.

## computed-keys.spec.mamba

**Covers:** Computed keys (reference section; 2.0 addition `5c5f136`). 10 `it`, 19 jest tests.

- `a computed key in a literal`; `keys are inserted in source order` (`{a: 1, [k]: 2, c: 3}` keeps
  `a, b, c`: the lowering builds the object member by member instead of merging); `an interpolated
  computed key`; `the key expression runs once` (two `next()` keys give `k1`, `k2` and `n` is 2).
- `computed keys mix with spreads`; `a computed key in a pattern reads that property`; `a computed
  key with a default and a rest`.
- `compiles to assignments on a temporary`: `cache$ = {}, cache$[key] = 10, cache$.total = 1,
  cache$`. The output shape is pinned because source order depends on it.
- `both parsers agree on the tree`.
- fast-only: `needs braces in an implicit object`: `f a: 1, [k]: v` is `MS1129` with the headline
  `computed key needs braces` (an implicit object with a computed key is ambiguous with an array
  argument).

**Skipped:** none. **History:** unchanged.

## control-flow.spec.mamba

**Covers:** `if`/`then`/`otherwise`, `unless`, postfix forms, `consider`/`when`/`otherwise`,
`while`/`until`/`loop`, `keepGoing`/`bail`, everything-is-an-expression (reference: Conditionals,
Loops). 26 `it`, 52 jest tests. The header states the authoring rule: "the CoffeeScript 2 edge
cases that still apply are kept, the ones that conflict with MambaScript's indentation rules are
not" (see Discarded below).

**if, unless, otherwise**

- `if/otherwise chains pick the first true branch` (`else if` and `otherwise` in one chain);
  `unless is if not; it takes otherwise too`; `a single-line body uses then`.
- `an if without an else used as a value is undefined when false`.
- `the condition may be an assignment` (`if (m = 'abc'.match /b/)`).
- `else if versus a nested if: the else binds to the nearest if`: the dangling-else case, decided
  by indentation.

**postfix conditionals**

- `statement if / unless`; `stacked postfix conditions apply inside out` (`a if yes if yes`,
  `b if yes unless yes`).
- `a postfix if after an implicit object binds to the last value: braces make it a statement
  guard`: `f a: 1 if c` compiles to `f({a: c ? 1 : void 0})` and `f {a: 1} if c` to `if (c) f(…)`.
  **Read this one carefully.** The test's comment calls it "the documented MambaScript rule (see
  the reference)", but `docs/reference.md` only says "Postfix form: `go() if ready`" and never
  states the implicit-object binding, while `todos.md` ("Still open") lists exactly this behaviour
  as a grammar bug inherited from the PEG: Express code writing `res.json msg: 'nope' unless ok`
  silently always responds. So the test pins the current behaviour (so a change is noticed), but
  the behaviour is one the author has marked for fixing, and the comment overstates its status.
  Flagged in the final report.
- `return/break/continue take a postfix condition`.

**consider**

- `matches with when, several values per when, and otherwise; no fallthrough`; `consider without
  a subject tests conditions in order` (the fizzbuzz shape); `consider with no matching when and
  no otherwise is undefined`; `switch is accepted as an alias of consider`.
- `bail inside a consider leaves the consider, not the loop around it`: `consider` is a `switch`,
  so `bail` is `break` out of the switch; `[1, 2, 4]`. A known trap (AUTHORING pitfalls) pinned so
  nobody "fixes" it silently.
- `to leave the loop from inside a consider, label the loop`: `outer: forEvery` and `bail outer`
  gives `[1, 2]`. Labeled loops (2.0) are the answer to the trap.

**while, until, loop**

- `while and until as statements`; `a while loop used as a value collects its body values`
  (`(while i < 3 then i += 1)` is `[1, 2, 3]`); `loop runs until bail`; `bail and keepGoing inside
  while`; `postfix while and until`.

**everything is an expression**

- `the last expression of a function is returned through if, consider and attempt`;
- `a loop as the last expression returns the collected list`; `an explicit return turns the
  collecting off`: this pair is the rule generators and the course corpus trip on (a function
  ending in a loop returns the list unless it says `return`).
- `panic is an expression too`: `if ok then 'fine' else panic 'boom'`.

**parity**.

**Skipped:** none. **Discarded (by authorship):** the header says the suite keeps the
CoffeeScript 2 edge cases that still apply and leaves out "the ones that conflict with
MambaScript's indentation rules"; the file does not list which, and no earlier version of it
exists to diff against. The shapes MambaScript's lexer rejects are the ones pinned in
indentation.spec (a line between two levels, an indented line with no opener, an indented
operator continuation, a trailing-comma continuation: MS1021/MS1101/MS1107), so any CoffeeScript
control-flow test built on them is what was left out. The decision (todos.md "Principle":
MambaScript is not a CoffeeScript superset) is that stricter indentation is the readability
guarantee; the cost is that some CoffeeScript files need reflowing. **History:** unchanged since
`8157a01`.

## destructuring-defaults.spec.mamba

**Covers:** Destructuring defaults (reference section; 2.0 addition `d7ab8f5`). 17 `it`, 34 jest
tests.

- `object pattern: default when the key is absent`; `object pattern: the value wins when present`.
- `nothing counts as absent (== null), unlike JavaScript`: `{age = 18} = {age: null}` gives 18.
  This is the rule the reference states (Destructuring defaults: a `== null` check, the same as
  parameter defaults). JavaScript applies defaults only for `undefined`. The 2.0 choice keeps one
  rule for parameters and patterns; the cost is a difference from JavaScript that ydkjs es6-beyond
  also marks.
- `renamed member with a default`; `nested patterns with defaults`; `array pattern with defaults
  and holes` (`[a = 1, b = 2, c] = [undefined, 3]`); `array pattern: default then rest`.
- `a later default can use an earlier binding` (`{a, b = a * 2}`); `a default expression runs only
  when needed` (`f()` called once for two patterns).
- `defaults inside a destructured parameter`; `defaults inside an array parameter`; `a destructured
  parameter that is itself defaulted` (`({a = 1} = {}) ->`); `in a forEvery loop variable`; `in an
  onFail pattern`.
- `compiles to a null-checked conditional, caching the value once`:
  `null != (ref$ = person.age) ? ref$ : 18`.
- `a default in an object literal used as a value is an error`: `x = {a = 1}` and `f {a = 1}`
  throw `default value … only belongs in a destructuring pattern` (MS1301) under both parsers.
- `both parsers agree on the tree`.

**Skipped:** none. **History:** unchanged.

## error-messages.spec.mamba

**Covers:** Error messages and codes (reference: Error messages; the catalogue in
`src/diagnostics.mamba`; snapshots in `tdd/errors`, see gates.md). 8 written `it`, 69 jest tests
(one generated per catalogue case). Fast parser by design.

**error messages (fast parser)**: one test per entry of `CASES` (58 run, 1 skipped). Each asserts
the code, a headline pattern, the exact `line:column`, that the span has an end, that `why` and
`fix` are non-trivial, that the rendered message starts `demo.mamba:L:C  SyntaxError`, contains
`Fix: ` and a `See` link ending in the lower-case code, and **that the program the Fix describes
compiles**. That last assertion is the point of the suite: a diagnostic whose advice does not
compile is a bug. The cases, by family:

- Indentation and blocks: MS1101 (indented with nothing open), MS1119 (`if` without a block or
  `then`), MS1120 (`consider` body without `when`/`otherwise`; `x = switch`), MS1020 (first line
  sets the base), MS1021 (between two levels), MS1022 (dedent while a bracket is open).
- Missing operands and statements: MS1107 for `price *`, `a +`, `b +\n    c` ("is indented"),
  `else` with nothing after, `by` with no step, `if = 1`.
- JavaScript spelled in MambaScript: MS1124 for `import`, `export`, `function`, `const`, each with
  the MambaScript spelling in the fix (`grab`, `share`, `->`, plain assignment). The 2.0 decision
  that these are errors, not aliases, is what keeps one spelling per construct.
- Top-level `return`/`bail` (MS1104); `missing = …` (MS1106, keyword) and `3 = x` (MS1105).
- Unclosed and mismatched brackets: MS1108/1109/1110 (`(`, `[`, `{`), MS1111 (call), MS1127
  (range), MS1112 (dot with no name), MS1113 (object key), MS1023 (`]` closing a `(`, `)` closing
  nothing), MS1125 (`x = ,`).
- Lexical: MS1010 (string), MS1011 (interpolation), MS1016/1017/1018/1019 (regex: unterminated,
  bad or repeated flag, heregex, character class), MS1013 (lone backslash), MS1014 (block
  comment), MS1015 (backtick), MS1024 (`\` mid-line), MS1025 (`//`: "not an operator, and an
  empty regular expression"), MS1001 (`§`), MS1002 (`12abc`, `0x`), MS1012 (octal escape).
- Constructs: MS1115 (unknown macro), MS1114 (interpolated object key), MS1121 (`own` with `in`;
  missing `in`/`of`), MS1122 (`grab` without `from`), MS1123 (`::` with no type), MS1103 (struct
  member without `::`), MS1118 (bare `make`), MS1108 (`(a, b = 1) 3`, a parameter list with no
  arrow).
- Skipped: MS1117 (`super().x.y()`), see inventory.

**type errors**: one test per `TYPE_CASES` entry in `typeCheck: 'error'`: MS2001 (declared Int,
value String; declared return type), MS2009 (`Point has no member z`, added `efdff13`), MS2008
(`implements` without defining the member, added `5e85d34`), MS2002 (redeclared with another
type). Each is a real `MambaScript.TypeError`, renders as `demo.mamba:L:C  TypeError`, has a
`Fix:` and a `See`, and the fix compiles under the checker. Then `type warnings render the same
way, in warn mode`.

**the PEG fallback**: `reports the position with the generic code MS1900 and says which parser to
use` (the message mentions `--parser peg`).

**the catalogue**: three tests that keep the catalogue honest by scanning `src/*.mamba` for
`'MSnnnn'` strings: `lists every code the compiler can emit` (no code in src without an entry),
`has no entry the compiler never emits` (no stale entry), `is exercised: every code appears in a
test or a snapshot` (every entry is in CASES/TYPE_CASES, MS1900, or a `tdd/errors/*.expected.txt`;
four codes are exempted as "reachable only through inputs the lexer and parser reject earlier":
MS1102 "the file ended inside an open construct", MS1116 "expected a function literal", MS1300
"the compiler could not lower this construct", MS2004 "unknown type"). The exemption list is the
one place a dead code could hide; it is short and each is a defensive path.

**JSON output**: `carries the fields an editor needs` (kind, code, file, line, column, endColumn,
headline, see).

**Skipped:** MS1117. **History:** created `be63f00`; `d7ab8f5` added MS1300 to the exemption
list; `ed8f4f4` added the `//` case; `5e85d34`/`efdff13` added the MS2008/MS2009 type cases.
Nothing removed.

## exceptions.spec.mamba

**Covers:** `attempt`/`onFail`/`regardless` → `try`/`catch`/`finally`, `panic` → `throw`
(reference: Errors). 13 `it`, 26 jest tests.

- `attempt / onFail / regardless map to try / catch / finally` (order `try, x, finally`); `try and
  catch are accepted as aliases`; `attempt without onFail swallows the error`; `onFail without a
  variable`.
- `attempt is an expression: the value is the last expression of the branch that ran`.
- `panic with a string throws an Error carrying it as the message`: `e areYouA Error` is true and
  the output is `throw new Error('plain')`. **The `panic 'x'` decision** (CHANGELOG Breaking;
  marked "differs from JavaScript" in the course, ydkjs and book corpora): JavaScript and
  CoffeeScript throw the bare string, which has no stack and no `.message`; 2.0 wraps a string
  literal. The win is that every thrown thing from a sentence like `panic 'not found'` is a real
  Error; the cost is that `onFail e` sees `e.message`, not `e`, and that a non-string value is
  still thrown as is (the course corpus notes this).
- `rethrowing from onFail`.
- `the last expression of regardless is not returned; the attempt body's value is`: `f()` returns
  `'try'` although `regardless` ends in `log.push`; `r = attempt 'a' regardless 'b'` is `'a'`. This
  fixed a 2.0 bug (AUTHORING "Fixed on 2026-12-05": `regardless` no longer returns its last
  expression); as a `finally` it must not change the value.
- `regardless runs on return and its own return wins` (`'finally'`): JavaScript truth, pinned.
- `onFail can destructure the error`; `errors inside loops with bail and keepGoing` (`keepGoing`
  from an `onFail` inside a loop); `make Error subclasses with blueprint` (`inheritsFrom Error`,
  both `areYouA` checks, `code` and `message` set by the constructor).
- `parity`.

**Skipped:** none. **History:** `4e1a362` added the two `regardless` tests with the fix.

## existence-and-soaks.spec.mamba

**Covers:** `x?`/`exists`, `a ? b`/`orElse`, soaks, `?=` (reference: Existence). 8 `it`, 16 jest
tests. The operator-level semantics are in operators; this suite is about what each compiles to.

- `nothing is null, missing is undefined` (and `nothing is missing` is false: strict).
- `x? on an undeclared name compiles to a typeof check` (`typeof neverDeclared && null != …`,
  so it never throws a ReferenceError); `x? on a declared name compiles to a null check`.
- `?= assigns only when the variable is nothing or missing` (`b = 0; b ?= 2` keeps 0).
- `a soaked call on a non-function is undefined` (`f = 3; f?()`); `a soaked call on nothing is
  undefined, not an error`.
- `soaks chain and short-circuit the whole rest of the chain`: `o?.a(mark()).b` with `o = nothing`
  never calls `mark`. (JavaScript's `?.` short-circuits the same way; the ES5 lowering has to do it
  by hand.)
- `parity` over `?=`, `?.`, `?()`, `?[]`, `exists`, `orElse`.

**Skipped:** none. **History:** unchanged.

## functions.spec.mamba

**Covers:** Functions: literals, implicit calls, splats, defaults, `=>`, `do` (reference: Program
structure, `do` → call immediately). 20 `it`, 40 jest tests.

**literals and calls**

- `the last expression is returned; an empty function returns undefined`.
- `implicit calls take the rest of the line, trailing implicit objects included` (`f 1, name: 'x',
  size: 2`); `implicit call arguments may continue on indented lines` (`f\n  n: 5`).
- `a function as the last argument` (`.sort (a, b) -> a - b`).
- `calls chain across lines with a leading dot`: `.map((x) -> x * 2)` then `.filter(…)`, with the
  callbacks parenthesised. The unparenthesised form is todos.md item 1 (the fast parser attaches
  `.filter` to the callback body); the test deliberately uses the recipe that works, so it does
  not pin the open bug either way.
- `do calls a function immediately, capturing loop variables`.

**parameters**

- `defaults apply when the argument is nothing or missing` (`f(1, nothing)` gets the default,
  `f(1, 0)` keeps 0); `a default may refer to an earlier parameter`.
- `splats at the end, in the middle and at the start`; `spreading arguments into a call`.
- `@param assigns the property`; `destructured parameters with defaults and rest`.
- `arguments inside a collected loop is the enclosing function's`: a comprehension over
  `arguments` sees the function's arguments (the collecting IIFE must not shadow them).
- `arguments inside => is the bound function's own (=> compiles to a function with this captured,
  not to an arrow)`: `(=> arguments.length)()` is 0. **A difference from JavaScript arrows**,
  pinned and documented (AUTHORING, ydkjs es6-beyond "differs from JavaScript"): `=>` is an ES5
  function with `this` bound, so `arguments` is its own. The cost is a JavaScript reader's
  expectation; the recipe is `(args...) ->`.

**bound functions**: `=> keeps this` (detached method); `=> nested in -> still binds the outer
this`.

**return**: `the trailing return is dropped from the output` (no `return;`); `a function whose
last statement is a loop collects`; `a function whose last statement is an assignment returns
the value`.

**parity**.

**Skipped:** none. **History:** `4e1a362` touched the chain test (parenthesised callbacks);
nothing removed.

## generators.spec.mamba

**Covers:** Generators, `yield`, `yield from`, `for … from`, async generators (reference:
Generators; 2.0 addition `f1505f1`). 16 `it`, 28 jest tests.

- `a function that yields is a generator; the last expression is the return value`: four `next()`
  results, the third `{value: 'done', done: yes}`.
- `yield receives the value passed to next`; `yield from delegates and returns the inner value`.
- `for … from walks any iterable, with a filter and as a comprehension`: a generator, a string, a
  `Map` with `[k, v]` destructuring.
- `a loop in tail position of a generator collects through yield*`: `for x in xs` ending a
  generator yields each value twice as written and does not return a list. Pins the CHANGELOG
  rule (a tail loop collects through `yield*`; end with `return` when unwanted).
- `yield inside consider and attempt used as values`; `bound generators keep @` (`deal: =>` with
  `yield`); `generator methods and generators as arguments` (`do -> yield 'x'; yield 'y'`).
- `yield as an operand needs parentheses and gets them in the output`: `(yield 1) + (yield 2)`
  evaluates to 15 and the output keeps the parentheses (the reference: `yield` binds looser than
  every operator except `=`).
- `async generators and for waitForIt … from`: `yield waitForIt …` makes an async generator;
  `forEvery waitForIt t from ticks()` is `for await`.
- `compiles to function*, yield*, for (x of …) and for await`.
- `both parsers agree on the tree`.
- fast-only diagnostics: `yield at the top level` (MS4001, `yield outside a function`); `yield in
  a constructor and in a blueprint body` (headlines `inside a constructor`, `directly in a
  blueprint body`); `yield from without an iterable` (MS4002); `from loops take one variable and
  no own or by` (MS4003 for `x, i from`, `own x from`, `from xs by 2`, and `waitForIt x in`).

**Skipped:** none. **History:** unchanged.

## indentation.spec.mamba

**Covers:** Program shape: indentation, lines, chains, `;` (reference: Indentation and lines).
16 `it`, 32 jest tests; 5 `rejects` cases. This suite is where MambaScript's strictness over
CoffeeScript is pinned.

- `any width works as long as a block is consistent; tabs work too`.
- `a line indented between two levels is an error` (`rejects`, "indented more than the block it
  ends and less than the block above it", MS1021); `mixing a tab and spaces in one block is an
  error` (same code: a tab is not two spaces); `a line indented without an opener is an error`
  (`rejects`, "nothing opened a block", MS1101); `the first line of the file sets the base
  indentation and every statement must respect it` (`rejects "  x = 1\ny = 2"`, MS1020).
  CoffeeScript accepts the first and last of these silently (it re-syncs on dedent); 2.0 makes
  them errors because a stray indent is almost always a mistake, and the readability promise
  depends on indentation meaning one thing. The cost: CoffeeScript files with uneven dedents stop
  compiling and must be reflowed.
- `dedenting several levels at once closes them all`; `blank lines and comment-only lines do not
  count`; `CRLF line endings work`; `the file may end inside a block`.
- `trailing whitespace and a whitespace-only last line are ignored` (second assertion fast-only,
  see inventory).
- `then puts the body on the same line; a block puts it below`.
- `arguments may continue on indented lines inside parentheses; a trailing comma does not
  continue an implicit call`: `f(\n  1\n  2\n)` works; `rejects "f 1,\n  2"` with "nothing opened a
  block". **Discarded CoffeeScript form:** CoffeeScript continues an implicit call after a trailing
  comma. 2.0 does not (AUTHORING pitfalls): the next line is a block with no opener. The reasoning
  is consistency with every other line-ending rule (operator or `.` or open bracket continue;
  nothing else does); the cost is a common CoffeeScript idiom becoming an error with a clear
  message.
- `a chain may continue on lines starting with a dot`; `an implicit object may continue below the
  call`; `a semicolon separates statements on one line`.
- `parity` (tabs, parenthesised multi-line arguments, trailing implicit object, dotted chain).

**Skipped:** the whitespace-only-last-line guard. **History:** unchanged since `d2f3aa9`.

## labeled-loops.spec.mamba

**Covers:** Labeled loops (reference section; 2.0 addition `b2fa0a6`). 10 `it`, 17 jest tests.

- `bail label leaves the outer loop` (grid search returns `[1, 0]`); `keepGoing label advances the
  outer loop` (`[1, 3, 4]`); `labels on while, until and loop`; `a plain bail still leaves the
  nearest loop`.
- `a key: value line that is not a loop is still an implicit object`: `present name: 'x'` and
  `o = rows: 2` are objects. The label syntax reuses the implicit-object shape, so this guards
  against the parser eating objects.
- `compiles to a JavaScript label` (`rows:` before `for (` and `break rows;`); `both parsers agree
  on the tree`.
- fast-only diagnostics: `an unknown label is reported with the labels in scope` (MS1131, "labels
  in scope are: outer"); `a label outside any labeled loop` (MS1131); `a labeled loop that ends a
  function is an object, and the diagnostic says so`: `f = ->\n  a: forEvery …` ending the function
  is an implicit object (the value of the function), so `bail a` has no label and the message says
  "last line of its block"; adding `return` after the loop makes it compile. This is the rule
  todos.md states as the principle example ("the same shape as a value is an implicit object, which
  is the MambaScript reading of that line"). The cost: a labeled loop cannot be the last line of a
  function without a `return`; the diagnostic carries the fix.

**Skipped:** none. **History:** unchanged.

## modules.spec.mamba

**Covers:** Modules: `grab`, `share`, ESM and CommonJS output, `import()`, the Node loader
(reference: Modules; 2.0 addition `372069d`). 11 written `it`, 34 jest tests (one generated per
`ROWS` row per parser).

- `<form> compiles to CommonJS and ESM`, ten rows, each asserting the exact CommonJS and ESM text
  (after the `var` line): `grab x from 'm'`, `grab {a, b: c} from 'm'` (CommonJS caches the
  require), `grab * as ns from 'm'`, `grab 'm'` (side effect), `share X` (default), `share {a, b}`,
  `share {name: 1 + 1}` (ESM needs a temporary `name$` exported `as name`), `share {a, b} from
  'm'`, `share * from 'm'` (`Object.assign(module.exports, require('m'))`), and `waitForIt
  import('./chart.mamba')` (a real dynamic import in both modes). The CommonJS column is also the
  promise that 0.x output did not change.
- `ESM output is bare, imports come first, and _ is imported` (the stdlib `_` becomes an import;
  no function wrapper); `top-level waitForIt is not wrapped in an async IIFE in ESM output`
  (top-level `await`); `CommonJS output for the forms that existed before is unchanged` (exact
  text for `grab {join} from 'path'` / `share {join}`).
- `both parsers agree on the tree` in both modes.
- fast-only diagnostics: `grab and share must be top level in ESM output` (MS3002); `grab cannot
  destructure deeper than one level in ESM output` (MS3001, since `import` cannot); `one default
  share, and named shares before a default share in CommonJS` (MS3003: two defaults; in CommonJS a
  default after named shares would overwrite `module.exports`); `grab * needs as` (MS3004).
- **running an ES module project with the loader** (child processes, no parser matrix):
  `node --import mambascript/esm runs .mamba files as ES modules` (a `"type": "module"` project with
  named, namespace and dynamic imports between two `.mamba` files; stderr must be empty); `mamba
  runs a "type": "module" project file as an ES module` (`grab {sep} from 'path'` and a top-level
  `waitForIt`).

**Skipped:** none. **History:** unchanged.

## numbers-and-booleans.spec.mamba

**Covers:** Values (`yes`/`no`/`on`/`off`, `nothing`/`missing`), Numbers (reference: Values,
Numbers). 15 `it`, 30 jest tests; 1 `rejects`.

**number literals**

- `decimal, float, exponent, hex, binary, octal` (and `1_000`).
- `a float needs a digit before the point`: `rejects "x = .5"` with `unexpected '.'`. A 2.0 pin
  (AUTHORING, ydkjs types-grammar "differs from JavaScript"): `.5` is ambiguous with member access
  in a language with implicit calls; `0.5` is the spelling.
- `negative numbers and unary minus on expressions` (`- -4`, `5 - -1`); `number methods on
  literals need a space or parentheses, as in JavaScript`.
- `floating point is IEEE 754, so 0.1 + 0.2 is not 0.3`; `NaN, Infinity and the ways to test them`;
  `integer division and remainder are spelled with Math.floor and %` (there is no `//`, see
  operators); `parsing and conversion`; `safe integers and precision` (incl. a BigInt compare).

**booleans**

- `yes, no, on, off, true, false` (all six, and `yes is on`); `the falsy values are exactly these`
  (seven falsy values incl. `0n`, six truthy incl. `'0'`, `[]`, `{}`); `not not makes a boolean;
  Boolean() is the same`; `comparisons return booleans, and/or return operands`; `is compares by
  value for primitives and by identity for objects` (`[] is []` is false; `nothing is missing` is
  false).

**parity**. **Skipped:** none. **History:** unchanged since `d2f3aa9`.

## numbers.spec.mamba

**Covers:** Numeric separators and BigInt (reference: Numbers; 2.0 addition `3feba94`). 12 `it`,
20 jest tests.

- `digit separators are dropped` (in decimal, binary, hex, octal, fraction and exponent);
  `_1 is a plain identifier`; `a digit separator needs digits on both sides` (`1__0`, `1_`, `0x_FF`
  throw under both parsers).
- `BigInt literals keep every digit and print with the n suffix` (the output is the literal
  verbatim: a number parse would lose precision); `BigInt arithmetic is BigInt arithmetic`
  (`7n / 2n` is `3n`); `a BigInt is truthy unless it is zero`; `a BigInt cannot have a decimal point
  or an exponent`.
- `both parsers agree on the tree`.
- fast-only: `MS1003 for a misplaced separator`; `MS1002 for a fractional BigInt`; `MS2007 when a
  BigInt meets an Int in arithmetic (strict types)` (`1n + 1` is a TypeError because JavaScript
  would throw at run time; `Number(x) + 1` passes); `a BigInt literal has the BigInt type`.

A comment in the suite records the cost of the `**` → `Math.pow` lowering: `2n ** 64n` throws at
run time (todos.md "Output target"); the test multiplies instead.

**Skipped:** none. **History:** unchanged.

## object-rest-spread.spec.mamba

**Covers:** Object rest and spread (reference section; 2.0 addition `4f48457`). 18 `it`, 34 jest
tests.

- `rest collects the keys the pattern did not name`; `rest can come first or in the middle`;
  `rest is a shallow copy of own enumerable keys only` (inherited key absent, nested object shared);
  `rest with string keys and defaults in the same pattern`; `nested rest`.
- `spread copies and later keys win` (and the source is untouched); `spreading two objects and a
  member expression` (`c.opts...`); `spreading nothing or missing adds nothing`; `a spread alone is
  a shallow copy`.
- `rest in a parameter pattern and in a loop variable`.
- `compiles spread to Object.assign and rest to a helper` (`objectWithoutKeys$`): ES5 output, no
  native `...` (todos.md: native output is behind a future target option).
- `two rests are an error` (`collect the rest only once`, MS1302, both parsers).
- `both parsers agree on the tree`.
- fast-only errors: `prefix dots get a hint` (`{...a}`: "dots go after the expression", MS1128:
  the JavaScript spelling is caught and redirected to the MambaScript one, `{a...}`, consistent
  with `f args...`); `a member expression inside braces must be spread` (`{a.b}`: "expected ...
  after a").
- **spreads in awkward places** (both parsers): `an object or array with a spread as an inline
  function body` (`(o) -> {o..., k: 1}`); `a spread of an object written in place, of a
  parenthesised expression, or of a value word` (`{{a: 1, b: 2}..., {b: 3}..., (pick c: 4)...,
  nothing..., missing...}`). These came from the goat-cafe rebuild and the corpora (AUTHORING
  "Fixed on 2026-12-05").
- **spreading members of this**: `{@state...} and {@props.style...} spread a member of this`
  (`d1d18f0`).

**Skipped:** none. **History:** the last two describes added after creation; nothing removed.

## objects-and-arrays.spec.mamba

**Covers:** Objects and arrays (reference: Values; Computed keys). 18 `it`, 36 jest tests;
1 `rejects`.

**objects**

- `braces are optional on their own lines` (nested implicit objects); `an implicit object spans a
  line when given as an argument`; `shorthand {a, b} and mixed shorthand with pairs`.
- `reserved words, numbers and strings as keys` (`class`, `if`, `3`, `'two words'`, `1.5`);
  `MambaScript word keywords are keys when written before a colon` (`{is: 1, has: 2, yes: 3}`: a
  word keyword followed by `:` is a key, the fix from the mamba-cookout session, todos.md); `keys
  are accessed with dots even when they are reserved words`.
- `trailing commas and one member per line with commas are both fine`; `functions and nested
  objects as values`; `an object literal in an expression position needs braces or parentheses`
  (`present (a: 1)`); `computed keys and spread (braces required)`.

**arrays**

- `multi-line arrays without commas, with trailing commas, nested`; `splats inside array literals
  concatenate`; `an array of objects, one per line`.
- `holes are not allowed in literals (use undefined)`: asserts only that `[1, undefined, 3]` has
  length 3; it does **not** assert that `[1, , 3]` is rejected (the rejection is pinned elsewhere:
  the course corpus javascript-objects-destructuring and -equality-coercion mark holes as a syntax
  error, and MS1125 covers `x = ,`). A weak test; noted in the report.
- `negative indexes and length` (`[1, 2, 3][-1]` is `undefined`: no Python-style indexing; slices
  take negatives, indexes do not).

**brace-less objects in calls**

- `a trailing spread after an implicit object is a spread argument, not an object spread`:
  `f a: 1, rest...` is `f({a: 1}, 2, 3)`.
- `a computed key needs braces`: `rejects "f a: 1, [k]: v"` with `/braces/` (MS1129).

**parity**. **Skipped:** none. **History:** unchanged since `8157a01`.

## operators.spec.mamba

**Covers:** Operators and word aliases, chained comparisons, `in`/`of`/`has`, existential
operators, `**`, bitwise (reference: Operators, Existence). 30 `it`, 60 jest tests; 4 `rejects`.

**word aliases**

- `is / isnt / aint are strict equality` (`1 is '1'` is false; output `===`/`!==`).
- `== and != are also strict`: `a == b` compiles to `a === b`. So `==` is accepted and means
  strict. Note that `docs/reference.md` does not list `==`, `tdd/AUTHORING.md` says "there is no
  `==`", and ydkjs types-grammar says "there is no `==` in MambaScript". The test is right about
  the compiler; the three documents describe the intent (write `is`). Flagged in the report as a
  documentation inconsistency to settle one way or the other.
- `=== and !== are errors with a hint`: `rejects` with "=== is JavaScript; MambaScript spells it
  is" / "isnt" (`d1d18f0`). **Decision:** the JavaScript spelling is an error, not an alias. The
  benefit is one spelling for strict equality in every program, and a message that teaches the
  word; the cost is a line to change in every pasted JavaScript snippet.
- `and / also / or / not`; `and / or return an operand, not a boolean`; `yes / no / on / off`.
- `areYouA is instanceof, thanos is delete, typeof works as usual`; `make is new`.

**in, of, has**

- `in tests array membership; of tests keys; has is of with the operands swapped` (and `not in`,
  `not of`). The swapped `in`/`of` is the CoffeeScript inheritance that most surprises JavaScript
  readers; ydkjs this-objects marks it "differs from JavaScript".
- `in with an array literal still evaluates the left side once` (the `x === 1 || x === 2` lowering
  must cache `f()`); `in [] is false`.

**chained comparisons**

- `a < b < c evaluates each operand once`; `mixed and negated chains`; `is can be chained`
  (`1 is 1 is 1`). The course corpus (equality-coercion-gotchas) marks `3 > 2 > 1` as "differs from
  JavaScript".

**arithmetic and bitwise**

- `the usual operators and **` (`2 ** 10` via `Math.pow`).
- `there is no // integer division: it is rejected with a hint`: `rejects "x = 7 // 2"` with "not
  an operator" (MS1025, `ed8f4f4`). **Decision:** CoffeeScript 2 has `//` (floor division);
  MambaScript rejects it because `//` reads as a comment to most programmers and as an empty regex
  to the lexer; `Math.floor 7 / 2` says what it does. The cost: one more CoffeeScript 2 operator
  that does not port.
- `bitwise operators`; `binary operators do not need spaces` (`1+2*3-4`).
- `a line may end with an operator; the right side continues on the next line at the same
  indentation`: works at the same indentation; `rejects "x = 1 -\n  4"` with "right side of - is
  indented" (MS1107). CoffeeScript allows the indented continuation; 2.0 does not, for the same
  indentation-means-one-thing reason as in indentation.spec.
- `unary plus and minus coerce once`; `compound assignment, including or= and and=`; `compound
  assignment evaluates the target once` (`arr[next()] += 5`).

**existential operators**

- `postfix ? / exists test for nothing and missing` (incl. an undeclared name); `binary ? /
  orElse pick the right side only when the left is nothing or missing` (`0 ? 1` is 0: nullish,
  not falsy); `orElse evaluates the right side only when needed`.
- `soaks: ?. ?[] ?() and ?:: give undefined instead of throwing` (incl. `o?.a.b.c` short-circuit);
  `a soak evaluates its base once`.

**precedence**: `in and of bind tighter than and/or`; `? is weaker than arithmetic and stronger
than comparisons`.

**parity** over every word alias, chains, `has`, `?`, `orElse`, soak chains, `**`, `areYouA`,
`thanos`.

**Skipped:** none. **History:** `d1d18f0` added the `===` test, `ed8f4f4` the `//` test; nothing
removed.

## scope.spec.mamba

**Covers:** Scope and closures (reference: Program structure; Hard Parts tier). 13 `it`, 26 jest
tests.

- `all variables of a function are declared once at its top` (`var a, b, c;` for names assigned in
  nested blocks: there is no block scope).
- `an assignment inside a function never shadows an outer variable` (`x` becomes `'inner'`);
  `parameters are local even when an outer variable has the same name`. The pair is the scoping
  rule and its one escape hatch; ydkjs scope-closures repeats both with "differs from JavaScript".
- `do creates a fresh scope, which fixes closures in loops` (`[3, 3, 3]` without `do`, `[1, 2, 3]`
  with); `the loop variable is still visible after the loop` (`n` is 3); `comprehension variables
  do not leak out of a function`.
- `the onFail variable is an ordinary variable of the surrounding scope` (`err.message` readable
  after the handler: unlike JavaScript's block-scoped `catch (err)`; ydkjs marks it).
- `user variables named like compiler helpers are left alone` (`slice`, `extend`, `hasOwnProperty`
  as user names, with a splat destructure that needs the helper); `generated names never collide
  with user names` (`cache$`, `accum$` as user names).
- `this at the top level is the module context; @ in a method is the receiver`.
- `closures keep their variables alive`.
- `blueprint names are scoped like variables, inside functions too`: `var A, f;` at the top, a
  `var B;` inside the function, and `typeof B` is `'undefined'` outside (`d1d18f0`: an inner
  blueprint used to leak).
- `parity`.

**Skipped:** none. **History:** `d1d18f0` renamed and extended the blueprint-scope test (the old
name was `blueprint names are scoped like variables`); nothing removed.

## strings.spec.mamba

**Covers:** Strings, heredocs, regexes (reference: Strings, ranges and regular expressions).
14 `it`, 28 jest tests; 1 `rejects`. The programs are written in single-quoted strings so the
suite's own `#{}` is not interpolated.

- `double quotes interpolate, single quotes do not`; `any expression goes inside, including nested
  strings and conditionals`; `a backslash before #{ keeps it literal`; `interpolation compiles to
  string concatenation` (`'a ' + b + ' c'`: no template literal in the output, which is why
  `"#{x}"` coerces through `valueOf` first, a point ydkjs types-grammar and the course corpus both
  mark "differs from JavaScript").
- heredocs: `strip the common indentation and the surrounding newlines`; `double-quoted heredocs
  interpolate, single-quoted ones do not`; `quotes inside heredocs need no escaping`.
- escapes: `the usual escapes work`; `a string may span lines and keeps the line break as
  written`.
- regular expressions: `regex literals with flags; division is told apart by context`;
  `heregexes ignore whitespace and comments and allow interpolation`; `every JavaScript flag is
  accepted: g i m s u y d v` (plus `rejects "r = /abc/gq"` with "not a regular expression flag",
  MS1017; the `s u d v` flags were a 2.0 fix); `a regex followed by .test is a value, a slash
  after a value is division`.
- `parity`.

**Skipped:** none. **History:** `4e1a362` added the flag test with the fix.

## tagged-templates.spec.mamba

**Covers:** Tagged templates (reference section; 2.0 addition `665141a`). 11 `it`, 21 jest tests.

- `strings has one more entry than values`; `an empty string and an interpolation-only string`;
  `adjacent interpolations get an empty string between them`: the three shape rules of the
  JavaScript tagged-template protocol, reproduced exactly.
- `single quotes, heredocs and nested tags` (a `tag'plain'`, a `tag"""…"""` with indentation
  stripped, a tag inside an interpolation).
- `the tag can be a member, a call result or an index` (`o.t"a"`, `o.f()"b"`, `o[k]"c"`).
- `a space before the string is an ordinary call` (`f "x"` passes a string). The whole feature
  hangs on "no whitespace between tag and string"; this test keeps the ordinary implicit call
  intact.
- `escapes in the cooked and raw views` (`strings.raw` keeps the backslashes and an escaped
  backtick).
- `is passed as an argument like any value`.
- `compiles to a JavaScript tagged template` (``upper`hello ${name}, you are ${age}` ``: the one
  place the output uses a template literal, because the protocol needs it).
- `both parsers agree on the tree`.
- fast-only: `a backtick glued to a tag is an error with a hint` (`` tag`abc` `` is MS1132; the
  hint shows `tag"…"`), since backticks are embedded JavaScript.

**Skipped:** none. **History:** unchanged.

## types.spec.mamba

**Covers:** Type annotations, structs, generics, `implements`, modes (reference: Types: Grammar,
Modes). 34 `it`, 68 jest tests. `check` parses with the checker in `error` mode; `passes` expects
no error, `fails` an error whose message matches. This suite grew the most after creation (five
commits) because the corpora and the docs pages kept finding gaps (todos.md "Type checker
regressions").

**annotations**

- `a declared variable must keep its type` (`x :: Int = 'a'` and a later `x = 'later'` both fail);
  `Int, Float and Number form a chain; String and Boolean are separate` (`Float = 1` ok, `Int =
  1.5` not; `Boolean = 'yes'` not).
- `untyped values flow anywhere (gradual typing)` (`n :: Int = JSON.parse '1'` passes): the
  principle behind every `passes` with an `Any` source.
- `nullable types accept nothing; plain types do not`; `arrays of a type`; `structural object
  types`.
- `a mixed array literal is rejected; it fits Any[]; objects differing in optional members fit a
  struct array` (`[1, 'two']` is a list of mixed values, not `Int[]`; `Day[]` accepts `{id: 'b'}` without the
  optional `chips`).
- `an if or consider used as a value must agree with the annotation in every branch` (`if yes
  then 1 else ''` is `Mixed`); a comprehension body too.
- `nested array types: T[][] and deeper` (`99c0f02`): `String[][]`, `Int[][][]`, empty `Int[][]`;
  depth mismatches both ways are MS2001 with both types named; loop variables and destructured
  rows are one level down; `Int[][]` as a parameter, a struct member, nullable, and a generic
  argument `Box<Int[][]>`.

**functions**

- `parameter and return types are checked at the call and in the body`; `function types on
  variables, in both spellings` (`(Int, Int) -> Int` and `Int * Int -> Int`); `a callback passed to
  a typed parameter is checked`.

**structs and blueprints**

- `struct declares a named structural type`; `implements checks a blueprint against a struct`
  (member type mismatch).
- `a blueprint must define every member of the struct it implements` (MS2008; a method typed
  `() -> String` is satisfied by a method). Was `it.skip` with a `TODO(type-checker)` until
  `5e85d34`, as was the mixed-array test above; both are now live.
- `a member the type does not have is an error: structs, blueprint instances and @` (MS2009,
  `efdff13`): `p.z` on a struct value, in a typed parameter, as an assignment target; `d.nmae` on an
  instance; `@nmae` inside a method; a parent-typed variable does not see a child's member;
  `toString`/`hasOwnProperty` from `Object.prototype` are fine.
- `members a blueprint defines anywhere are known: methods in any order, @ assignments in methods,
  :: patching, inheritance, implements`; `a blueprint with an unknown parent, a plain object
  literal and an Any value stay open` (`inheritsFrom Error`, `inheritsFrom React.Component`,
  `JSON.parse` results); `a member the program gives an instance from outside is not a typo
  (structs stay strict)` (`Object.defineProperty d, 'model'` makes `@model` known; a struct does
  not pick up `o.z`). Together these three define the boundary of MS2009: closed only where the
  checker can see the whole shape. The cost is that a typo on an instance of an open blueprint goes
  unreported, by design.
- `typed constructor parameters give make its argument types` (`make G 5` for `@name :: String`
  fails; an untyped constructor accepts anything); `the instance carries the constructor's @
  members, so it can be destructured`.
- `@ inside a plain -> callback is Any; inside a method it is the instance` (`s.get -> f @`
  passes; `m: -> f @` in a blueprint that is not an `OS` fails).
- `a pattern member with a default may be missing from a literal; one without may not`; `a
  nullable array member (T[]?) is optional`.
- generics: `generic functions declared on two lines, called with or without type arguments`
  (both parsers); `generic functions declared on one line, with structural and generic return
  types` (fast only: structural `T -> {v :: T}`, generic `T -> Box<T>` instantiated at the call,
  `Box<String>` vs `Box<Int>` mismatch reported); `generics instantiated with an array type keep
  the array` (`Box<String[]>`); `generic structs are instantiated at the use site`.
- `a redeclaration with another type is an error; plain reassignment is not` (MS2002).

**odd shapes the checker must survive**: `make of a parenthesised call expression (the PEG
fallback rejects the form)` (`make(Dog 'x', 4)` then `.describe()`; fast only; from `ed8f4f4`,
"checker survives make(f x).prop").

**modes**: `warn mode reports and continues; off mode skips the checker` (one warning naming
`inline.mamba:1:`; none in `off`); `the message names the file, position, both types and a fix`.

**output**: `types leave no trace in the JavaScript` (no `Int` in the output); `parity` over a
generic struct, a nullable, a typed function with a generic return and an `implements`.

**Skipped:** the two fast-only generics/`make(` tests (inventory). **History:** created
`d2f3aa9` with two `it.skip` cases recorded as checker gaps; `5e85d34` un-skipped and rewrote them
as the live tests above; `99c0f02` and `efdff13` added the nested-array and MS2009 blocks. Nothing
removed.

---

## The `rejects` cases, all 21

| Suite | Program | Pattern (fast parser) | Code |
|---|---|---|---|
| assignment | `yes = 1`, `3 = x`, `nothing = 1`, `'s' = 1` | cannot be assigned to / left side of = | MS1106, MS1105 |
| assignment | `f() = 1`, `a + b = 1` | left side of = | MS1105 |
| comments-embedded-js-macros | ``x = `1 + 1`` | JavaScript literal | MS1015 |
| comments-embedded-js-macros | `x = __NOPE__` (fast only) | macro | MS1115 |
| comprehensions-ranges-slices | `a[1..2] = ['x']` | left side of = is not something that can be assigned to | MS1105 |
| indentation | `if a⏎  if b⏎    c()⏎   d()` | indented more than the block it ends and less than the block above it | MS1021 |
| indentation | `if yes⏎  present 1⏎\tpresent 2` | indented more than the block | MS1021 |
| indentation | `x = 1⏎  y = 2` | nothing opened a block | MS1101 |
| indentation | `f 1,⏎  2` | nothing opened a block | MS1101 |
| indentation | `  x = 1⏎y = 2` | indentation | MS1020 |
| numbers-and-booleans | `x = .5` | unexpected '.' | MS1125 |
| objects-and-arrays | `f a: 1, [k]: v` | braces | MS1129 |
| operators | `x = a === b`, `x = a !== b` | === / !== is JavaScript; MambaScript spells it is / isnt | hint |
| operators | `x = 7 // 2` | not an operator | MS1025 |
| operators | `x = 1 -⏎  4` | right side of - is indented | MS1107 |
| strings | `r = /abc/gq` | not a regular expression flag | MS1017 |

Under the PEG each of these must still fail to compile; only the message is unchecked.

## Where the 2.0 rules differ from CoffeeScript, as pinned here

- No `//` operator (operators). No `===`/`!==`, `import`/`export`/`function`/`const`/`let`
  (operators, error-messages, ydkjs). No splice assignment (comprehensions-ranges-slices). No
  trailing-comma call continuation, no indented operator continuation, no between-level or
  unopened indentation (indentation, operators). `by 1` pins direction (comprehensions). A tail
  labeled loop is an object (labeled-loops). `panic 'x'` throws an Error (exceptions). `=>` has
  its own `arguments` (functions). A default applies for `nothing` too (destructuring-defaults).
  `.5` is an error (numbers-and-booleans). Comments are dropped (comments-embedded-js-macros).
  Backticks are a direct `eval` (same). Spreads walk iterators through `Array.from` (not pinned
  in tdd/lang; CHANGELOG and the course corpus, see corpora.md).

## What looks wrong or stale (for the report)

1. control-flow `a postfix if after an implicit object binds to the last value`: the comment
   claims a documented rule; the reference does not document it and todos.md calls it an open bug.
   The test should say it pins current behaviour pending the fix, or the reference should state
   the rule.
2. operators `== and != are also strict` versus AUTHORING.md, the ydkjs types-grammar comment and
   the reference's silence on `==`: either document `==` as an accepted strict spelling or reject
   it with a hint like `===`.
3. objects-and-arrays `holes are not allowed in literals (use undefined)` does not test a hole.
4. error-messages MS1117 is the only `it.skip`, and it is skipped because its input is wrong, not
   because the code is dead: `super.x.y()` raises MS1117 today, `super().x.y()` compiles. Fix the
   case and un-skip it. (The "no stale entry" test only checks that `src/` mentions the code, so
   it could not catch this.)
