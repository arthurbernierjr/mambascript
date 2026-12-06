# The classic suites (`tdd/<area>/test.spec.mamba` and `tdd/compiler/regressions.spec.mamba`)

These eighteen files are the jest suites that sit one directory per topic under `tdd/`. They come from
three periods, and the period explains most of what is odd about them:

- **2020-2021 (MambaScript 0.x, the "kofu" years)**: `anagrams`, `arrays`, `assignments`, `booleans`,
  `bst`, `capitalize`, `chunk`, `classes`, `fib`. The first jest suites of the project (commit
  `f3b05aac`, 2020-09-08, "Added Testing with Jest"), written while the mocha suite inherited from
  CoffeeScript Redux sat unused in `tdd/old-tests/`. Five are coding-interview katas with an
  `index.mamba` next to the spec; `arrays`, `assignments`, `booleans` and `classes` are hand copies of
  Redux tests with a local `eq`/`arrayEq` helper pasted at the top (the "I wanna be the best" header
  comment marks them).
- **2026-12-03/04 (the 2.0 rewrite)**: `decision`, `examples`, `keywords`, `mambaview`, `stdlib`,
  `typecheck`, `waitForIt` (commit `9ce545b`, "MambaScript 2.0: sentence keywords, working type checker,
  waitForIt, zero deps") and `register` (commit `6dc7d58`). These pin the 2.0 additions and the
  library surface.
- **2026-12-05**: `compiler/regressions` (commit `0fe5ae0`), bugs that `../mamba-cookout` found.

**Totals (jest, 2026-12-05):** 18 files, 211 tests, 205 passing, 6 pending (5 in classes, 1 in
assignments), 0 failing. None of these files uses `describe.each(parsers)` except
`compiler/regressions`; the rest run under whichever parser the run selects (`MAMBA_PARSER=peg` in the
second CI job), through the jest transform `tdd/testprocessor.js` with the type checker off and the
optimiser off.

The language itself is covered more thoroughly by `tdd/lang` ([lang.md](lang.md)) and the inherited
suite ([legacy-language.md](legacy-language.md)); what the classic files add is the 2.0 library
surface (Decision, MambaView, `_`, the require hook), the sentence keywords as a list, and a
`blueprint`-spelled copy of the classes suite.

## The skip inventory

| Suite | Test | Reason (quoted) | Today | Un-skip? |
|---|---|---|---|---|
| assignments | `compound assignment should be careful about caching variables` | in the file since `f646d17a` (2021): "This isn't possible because it compiles to `list[++count] \|\| (list[++count] = 1);` so you will end up incrementing the value twice" | **passes**: re-run by hand, every assertion holds; the compiler now emits `cache$ = ++count` and uses the cached index (both parsers) | Yes, now; delete the stale comment |
| classes | `basic blueprints, again, but in the manual prototype style` | no comment; pre-existing (the Redux original was `test.skip`) | **passes** under both parsers (both `ok`s true) | Yes, now |
| classes | `blueprints with static-level implicit objects` | no comment; pre-existing | fails: `@static = one: 1` followed by `two: 2` puts `two` inside the static object in both layouts | No: the 2.0 implicit-object rule (an implicit object continues on the next line at the same indentation) is deliberate; see legacy-language.md, classes |
| classes | `exectuable blueprint bodies` | no comment; pre-existing | fails: an `if` in a blueprint body is an expression statement, not a member definition | No: CoffeeScript 1 behaviour MambaScript does not adopt |
| classes | `` `blueprint inheritsFrom this` `` | "# Currently syntax error." | the body is entirely commented out, so the test is empty either way; the legacy twin shows the form now *miscompiles* (`.prototype.func.apply`) | Not as is: un-skipping an empty body proves nothing. Fix the miscompile (legacy-language.md), then restore the body |
| classes | `` `super` with reserved names `` | "# Currently syntax error." | body entirely commented out; the legacy twin shows `do: -> super` compiles and `0: -> super` miscompiles | Same |

There is also one **disabled suite** that jest never sees: `tdd/splices/splices.kofu.disabled`
(79 lines). It was added as `test/splices.coffee.disabled` by CoffeeScript Redux in 2012 (commit
`9bea8ea3`, "added slice support") and has been renamed four times since without being enabled. It
tests splice assignment (`ary[5..9] = [0, 0, 0]`), which 2.0 rejects on purpose (CHANGELOG 2.0.0,
Breaking: "a slice is not an assignment target (use `splice`)"; today `ary[5..9] = …` is MS1105, "the
left side of = is not something that can be assigned to"). It should be deleted rather than kept as
a reminder: the decision is recorded in the CHANGELOG and the reference ("a slice is a copy; to
replace a stretch, call `splice`").

The directories `tdd/{comprehensions,functions,macros,memberAccess,module,objects,operators,
optimizations,poe,ranges,regexps,repl,scope,shakespeare,slices,stringInterpolation,truthiness,
tryCatchFinally,typeChecker,typeWalker}` are empty on disk: their files moved to `tdd/legacy/` in
`7109876d` and git does not track empty directories, so they exist only in working copies that
predate the move. `tdd/assignments/example.{mamba,js}`, `tdd/booleans/example.mamba`,
`tdd/classes/example.mamba` and `tdd/examples/basics.mamba` are 2020 scratch files that no spec
requires.

---

## anagrams/test.spec.mamba

**Covers:** a kata, not a language feature: `index.mamba` is a typed function
(`anagrams :: String * String -> Boolean`) built on `replace`/`toLowerCase`/`split`/`sort`/`join`.
3 tests.

- `anagrams function exists`: the module exports a function. Catches a broken `module.exports` or a
  `require` of a `.mamba` file failing under the transform.
- `'hello' is an anagram of 'llohe'` / `'One One' is not an anagram of 'One One c'`: the two
  outcomes. What they really prove about the compiler is that a file with type annotations
  (`::` before `=`) compiles and runs with the checker off.

No skips, no changes since 2020.

## arrays/test.spec.mamba

**Covers:** array literals (reference "Values"; coverage row "Objects and arrays"). 2 tests.

- `can parse simple arrays`: empty arrays with and without inner space, nested empty arrays, indexing
  into nested literals, and a three-line literal whose elements are themselves nested arrays.
- `arrays spread over many lines`: every multi-line layout: an empty literal across two lines, one
  element with and without a trailing comma, two elements with commas, newlines or both, and two
  function literals separated by a comma (`-> 5 * 5,` then `(x)-> x ** x`). This is the test that
  would catch a lexer regression in how a newline inside `[ ]` separates elements, which is the
  first thing a CoffeeScript user writes.

The file's local `eq` is `expect(test is value).toBeTruthy()`: identity only, so a failure says
"expected true" without the values. No skips, no changes.

## assignments/test.spec.mamba

**Covers:** assignment, compound assignment, destructuring, `@` assignment, `?=` (coverage rows
"Assignment and destructuring", "`?=`"; reference "Values", "`a ?= b` → assign when null"). A 2021
copy of Redux's assignment tests with the issue numbers kept where they were. 24 tests, 1 skipped.

- `assign to the result of an assignment`, `context property assignment (using @)`: `a = b = nonce`
  and `@method = …` inside a function called with `.call({})`.
- `boolean operators`: `or=` assigns only when falsy, `and=` only when truthy, and
  `e and= f or true` groups the whole right side (the comment: "ensure that RHS is treated as a
  group"). A regression would read it as `(e and= f) or true`.
- `compound assignment as a sub expression`: `a + (b += c)` is 6 and leaves `b` at 5.
- `empty destructuring assignment` (`{} = [] = undefined` compiles and runs), `chained destructuring
  assignments` (`[a] = {0: b} = {'0': c} = [nonce = {}]`), `variable swapping to verify caching of
  RHS values when appropriate` (`[a, b, c] = [b, c, a]` twice, then inside a function whose return
  value is the new array), `double swap` (`[a, b] = [c, d] = nonces` returns `nonces`). These pin
  that the right side is evaluated once into a temporary before any target is written; a swap that
  wrote `a` before reading it would lose a value.
- `destructuring assignment with splats`, `deep destructuring assignment with splats`, `… with objects`,
  `deep … with objects`, `… with objects and splats`: the pattern grammar (rest in the middle,
  nested arrays in objects, quoted keys on both sides).
- `destructuring assignment against an expression` and `destructuring with statement-like RHS`: an
  `if` as the right side of a pattern (MambaScript's every-statement-is-an-expression rule).
- `bracket insertion when necessary`: `[a] = [0] ? [1]` parenthesises the existential default.
- `destructuring assignment with context (@) properties`: `[@a, {b: @b, c: @c}, @d, @e] = local`
  inside a method; nothing is set before the call.
- `Fro was ligned up yellin kobe but plaing pewee`: `2 * ([] = 3 + 5)` is 16, i.e. an empty array
  pattern still evaluates to its right side. (The name is a lyric, not a description; the test is
  CoffeeScript's `"#1024"`, imported into Redux in `da405dbb` and renamed in the 2021 copy.)
- `#2055: destructuring assignment with new`: `{length} = new Array`.
- `existential assignment`, `more existential assignment`: `?=` assigns for `null` and `undefined`
  but not for `false`; `obj.temp ?= 0` then `or= 100` replaces the `0`.
- `#1838: Regression with variable assignment`: `name =` followed by `'dave'` on the next line at the
  same indentation is one assignment (a trailing `=` takes its value from the next line). Contrast
  a trailing binary operator followed by an *indented* operand, which 2.0 rejects (MS1107; gates.md,
  `indent-after-operator`).
- `#72: parsing assignment fails when the assignee is member access of a result of a call`:
  `f(obj).a = nonce` and `obj.g().a = nonce`.

**Skipped:** `compound assignment should be careful about caching variables` (see the inventory
table). The skip comment is stale: the compiler caches the index (`cache$ = ++count`) and the
member base (`base()` is called once) today, and all ten assertions pass when the body is run by
hand. This is the test that proves `list[++count] or= 1` evaluates `++count` once, a real
correctness property; it should be un-skipped and the comment removed.

**Discarded:** none. The file has not changed since 2021.

## booleans/test.spec.mamba

**Covers:** the boolean literals and their aliases (reference "Values": `yes`/`on`/`true`,
`no`/`off`/`false`). 1 test.

- `Booleans should be indexable`: `true['toString']`, `yes.toString`, `on.toString` and the other
  nine spellings are all `Boolean::toString`. It pins that each alias compiles to a boolean literal
  that can be indexed directly (a lexer that emitted `on` as an identifier would fail here).

The helpers `egal`, `arrayEgal`, `arrayEq` at the top are pasted from the template and unused. No
skips, no changes.

## bst/test.spec.mamba

**Covers:** a kata: a binary search tree blueprint in `index.mamba` (`blueprint Node` with
`constructor: (data, left = null, right = null)`, recursive `insert` and `contains`). 5 tests.

- `Node is a function or constructor`, `Node creates a BST` (`bst areYouA Node`): a blueprint is a
  constructor function and `areYouA` is `instanceof`.
- `Node can insert correctly`: three inserts land left, right, right-right.
- `Contains returns node with the same data`, `Contains returns null if value is not found`.

What it proves about the compiler: blueprint methods calling themselves recursively through `@left`,
default parameters, explicit `return @`. No skips, no changes.

## capitalize/test.spec.mamba, chunk/test.spec.mamba, fib/test.spec.mamba

**Covers:** three katas with typed parameters (`(str :: String) ->`, `(array :: Int[], size :: Int)
->`, `(n :: Int) ->`). 1, 2 and 2 tests.

- `capitalizes a string`: `'arthur is cool'` becomes `'Arthur Is Cool'`.
- `is a function`, `can create chunked arrays`: `chunk [1, 2, 3, 4], 2` is `[[1, 2], [3, 4]]`. The
  first test writes `typeof chunk == 'function'`, which 2.0 compiles to `===` (lang.md, operators).
- `is a function`, `can find the nth fibonacci number`: `fib 4` is 3.

**A bug in the fixture, not in the compiler:** `tdd/fib/index.mamba`'s `memoize` never returns a
cached value. Its body is `if cache[args]` / `cache[args]` with no `return`, so the cached value is
computed and discarded on every call, and `slowFib` recurses into itself, not into the memoised
wrapper. The test (`fib 4`) is too small to notice. Harmless, but a reader who opens the kata to
learn memoisation learns the wrong thing; the fix is `return cache[args] if cache[args]?` and
recursing through `fib`.

No skips, no changes.

## classes/test.spec.mamba

**Covers:** `blueprint`, `inheritsFrom`, `super`, `@`, statics, bound methods, external constructors
(reference "`blueprint` → `class`", "`inheritsFrom` → `extends`, `super`", "`make` → `new`", "`@` →
`this`"; coverage row "`blueprint`"). 51 tests, 5 skipped.

This file is the Redux classes suite with `class` replaced by `blueprint` and `extends` by
`inheritsFrom`, made in 2021 (`f646d17a`), when the sentence keywords first appeared. The same tests
in the original spelling are `tdd/legacy/classes.spec.mamba`, and every test is described there
([legacy-language.md](legacy-language.md), "classes.spec.mamba"); the two run side by side so
`blueprint`/`class` and `inheritsFrom`/`extends` are proven to compile the same way. The
differences between the two files:

- **Names**: the issue numbers were dropped from the test names (`Issue #924: Static methods in nested
  classes` is `Static methods in nested blueprints`; the four `jashkenas/coffee-script#1182` tests are
  `a subblueprint should be able to set its constructor to an external function`, `external
  constructors continued`, `execution order needs to be considered as well`, `external constructors
  with bound functions`; and so on).
- **Mixed spellings**: the bodies still use `new`, `instanceof` and `delete` (`delete TwoClass.new`)
  next to `blueprint`, which is a useful check that the classic words keep working in 2.0 code
  (reference: "`try`, `catch` and `finally` remain synonyms", and the keyword table).
- **One test fewer**: the skipped `jashkenas/coffee-script#1534: class then 'use strict'` was not
  copied (a pre-2.0 omission; it is still in the legacy file, still skipped).
- **The `ok` helper was broken until 2.0.** The pasted helper read `ok = (test) -> (test).toBeTruthy`,
  a property read with no call and no `expect`. Every `ok` assertion in this file (47 lines call it)
  proved nothing from 2021 until commit `9ce545b` (2026-12-03) changed it to
  `ok = (test) -> expect(test).toBeTruthy()`. All of them pass now, so nothing was hiding a bug, but
  any history of this suite before that date is not evidence.

Tests whose behaviour is specific to MambaScript and worth noting here (the rest are as in the
legacy file):

- `nothing blueprints`: `c = blueprint` alone is a function. The name is Redux's "null classes"
  (`213d948d`) after `null` was renamed `nothing`; it is about an empty blueprint, not the value.
- `blueprints with reserved words as determined names`: `blueprint @for`, `blueprint @eval`,
  `blueprint @arguments` compile to functions whose generated names are not the reserved word.
- `Passing blueprint definitions as expressions`: `ident blueprint A then x = 1` returns `A`
  (a blueprint is an expression, which is how `share blueprint …` and decorators work).
- `blueprints with a four-level inheritance chain`: as in the legacy file, two assertions are
  commented out (`# eq result, '9two/three/four' # can't pass super('one/').length + string` and the
  `@array` check). The first one is the reason this file is in `tdd/parser/parity-exceptions.txt`
  ("grammar.pegjs:630 `super(...).length`: PEG keeps only the first access after super"); the fast
  parser gets it right. Restore it when the PEG parser is retired.

**Skipped:** the five rows in the inventory above. Two of them deserve emphasis: `basic blueprints,
again, but in the manual prototype style` passes today and should be un-skipped; the two "Currently
syntax error" tests have fully commented-out bodies, so they would pass vacuously if un-skipped, and
their legacy twins show that both forms now compile to invalid JavaScript in at least one case
(recorded in legacy-language.md; neither is in `todos.md` yet).

**Discarded:** `#1534` (above), and the `ok` fix, which is a repair rather than a change of meaning.

## decision/test.spec.mamba

**Covers:** Decision, the React/pragma element builder (`require 'mambascript/decision'`, reference
"Decision"; coverage row "Decision"). Tested against a fake pragma whose `createElement` returns a
plain record. 11 tests.

- `is reachable as require("mambascript/decision") and MambaScript.Decision`: the two entry points
  are the same function; `tags.div` and `tags.br` exist; and `button`, `em`, `hgroup`, `object`,
  `section`, `tfoot`, `param` are functions. That last loop was added in `d1d18f0` ("Decision's
  element lists span lines: button, em, hgroup, object, section, tfoot, param are bound trimmed"):
  the tag list in the source is a multi-line string, and the name that began each line kept its
  leading whitespace, so `tags.button` was undefined. The goat-cafe rebuild found it.
- `builds elements through the pragma`, `accepts components (functions) as element types`,
  `passes element children straight through`: the pragma receives the type, props and children
  unchanged.
- `parses #id.class selectors and merges className`: `'#app.dark.wide'` plus `className: 'extra'`
  gives `id: 'app'` and the three classes.
- `expands data attributes`: `data: {icon: 'x'}` becomes `data-icon` and the `data` prop disappears.
- `collects nested children from a function body`, `text pushes strings onto the current stack`:
  the builder's implicit child stack (calls inside a callback become children; `text 1` becomes
  `'1'`).
- `self-closing tags refuse content`: `tags.br 'content'` throws `/self closing/`.
- `pureComponent isolates the child stack`: a component's own elements do not leak into the
  caller's stack.
- `exposes the class for advanced use`: `parseSelector('#x.a.b')`.

No skips. Changed once (the `d1d18f0` loop above, an addition).

## examples/test.spec.mamba

**Covers:** every `examples/*.mamba` compiles (coverage.md names an example program for each feature;
this is the test that keeps them compiling). One generated `it` per file: 25 tests today.

Each file is compiled with `cs2js` (`bare`, `raw`, `typeCheck: 'warn'`), and the test asserts the
result is a non-empty string. Two limits the reader should know:

- **Warnings are collected and ignored.** Today two examples warn and nobody sees it:
  `classes.mamba:29` ("Region implements Size but does not define width") and `sandbox.mamba:120`
  ("expected (String, Int, Any) -> Any, but this value is (Int, String) -> Void"). An example that
  teaches a feature should not warn, or should say why; adding `expect(warnings).toEqual []` (with an
  allow-list for deliberate ones) would make this a real gate.
- **Compile, not run.** An example that compiles to JavaScript that throws at run time passes.
  `examples/modules/` and `examples/require-extension/` are not read (the walk is not recursive).
  Running examples is left to the parity corpus (which compiles them with both parsers) and to
  `tdd/golden` (whose programs are separate files).

The file was added in `9ce545b`. No skips, no discards.

## keywords/test.spec.mamba

**Covers:** the 2.0 sentence keywords, one `describe` each, asserting both behaviour and the shape
of the generated JavaScript (reference sections named in each item; coverage rows for each keyword).
20 tests.

- `panic` (reference "`panic` → `throw`"): `throws a new Error for a string` (`panic 'boom'` compiles to
  `throw new Error('boom')`), `rethrows an existing error` (`panic err` is `throw err`), `wraps
  interpolated strings`. **Differs from CoffeeScript**, where `throw 'boom'` throws the bare string.
  The 2.0 rule (CHANGELOG Breaking: "`panic 'text'` throws an `Error`") gives every thrown value a
  stack and a `message`; the cost is that a program cannot throw a bare string with `panic` (it can
  with a non-string value or `throw`).
- `attempt / onFail / regardless`: `runs all three blocks` (order `try`, `catch x`, `finally`) and
  `compiles to try/catch/finally` (`catch (e$)` with the variable assigned inside, the
  function-scoped catch variable of reference "`attempt` / `onFail` / `regardless`").
- `complain`: `is console.warn`, declared as `var complain = console.warn`.
- `otherwise`: `is else in if-chains` and `is the default in consider/switch`.
- `keepGoing / bail`: `continue and break` over `[1..10]` gives `[1, 3, 5, 7]`.
- `exists / orElse`: `exists is the existential check` (compiles to a `typeof`/`!= null` test),
  `orElse is the existential default`.
- `aint`: `is isnt` (`a !== b`).
- `nothing / missing`: `are null and undefined` (`void 0`).
- `has`: `is key membership with natural operand order`: `obj has 'k'` compiles to `'k' in obj`. This
  is the readable spelling of JavaScript's `in`, which MambaScript's `in` does not mean (array
  membership); reference "Operators".
- `grab`: `is require`, in three forms (default, destructured, side-effect only) and live.
- `share`: `exports a single value` (`share Server` → `module.exports = Server`, then required from
  `fixtures/single.mamba`) and `exports each member of an object` (`share {add, sub}` assigns each
  member, from `fixtures/shared.mamba`).
- `make`: `is new`.
- `present and the stdlib`: `present is declared as console.log` only when used (`x = 1` produces no
  `present` declaration), and `a free _ pulls in the stdlib` (`var _ = require('mambascript/stdlib')`
  only when `_` is free; `_ = 1` assigns a local and requires nothing).

**Changed:** commit `83fe85e` renamed the switch keyword in this file (`whenever` → `consider` in the
test name and both sources). The commit message gives the reason: "whenever read like a time clause
and sat one line above when. A cold review of consider / given / match picked consider: it opens a
case analysis the way English does, it is an imperative verb like grab, make and attempt, and it is
almost never used as an identifier. match collides with regex results everywhere; given collides
with the Cucumber Given/When/Then reading. whenever is an ordinary identifier again." No skips.

## mambaview/test.spec.mamba

**Covers:** MambaView (BlackMamba), HTML templates written as MambaScript functions (reference
"MambaView"; coverage row "MambaView"). 14 tests.

- `is exported under both names and as require("mambascript/mambaview")`.
- `renders nested tags to an HTML string`: the reference's own example (`doctype 5`, nested `html`,
  `head`, `body`, an `h1 '#top.big'` selector) produces the exact string the reference prints.
- `renders attributes, booleans and data attributes`: `checked: yes` → `checked="checked"`,
  `data: {role: 'x'}` → `data-role`, void elements self-close.
- `knows every tag in its lists, including the ones that began a line` (added in `7f86af5`): every
  tag name is lowercase alphanumeric, and `button`, `em`, `hgroup`, `object`, `section`, `tfoot`,
  `dialog`, `template`, `svg`, `path` are present. The same line-start trimming bug as Decision's.
- `self-closes void elements`, `passes data as @`, `supports locals`.
- `autoescapes when asked, and h() always escapes`: without `autoescape` the content is raw
  (`<p><b></p>`); this is the template author's responsibility, and the test pins it so a change of
  default is deliberate.
- `formats with indentation when format is on`, `renders comments, text and the mambascript helper
  block` (a `mambascript ->` block becomes a `<script>`), `compile returns a standalone function`,
  `accepts a MambaScript source string as the template`.
- `has the standard library available as _ inside templates` (added in `e8f4299`: "templates get the
  standard library as `_` (template bodies are re-created with Function and had no module scope)").
- `uses present inside templates without a declaration`.

Background for why these tests exist at all: a template is a function whose source is turned back
into a string and re-created with `Function`, so anything the compiler normally declares at the top
of a file (`present`, `_`, helpers) is absent inside the template unless MambaView supplies it. Each
of the last three tests is a bug of that kind that a site found. No skips, no discards.

## register/test.spec.mamba

**Covers:** the `.mamba` require hook (reference "API"; CHANGELOG "Changed": loading the package
installs the hook). 4 tests, each in a child `node` process because jest replaces Node's module
loader.

- `loads a .mamba file after require("mambascript") alone`: a temp directory with two `.mamba`
  files; one `require` of `lib/module.js` and the app loads and prints `5`, with empty stderr (so
  the typed `add` produces no warning).
- `resolves grab/from between .mamba files through the hook`.
- `still accepts the old register() call`: calling `register()` twice is harmless (the sister sites
  and 0.5 code call it).
- `fails clearly without the package loaded`: only asserts a non-zero exit status. "Clearly" is not
  checked; Node's own "Unexpected identifier" would satisfy it.

Added in `6dc7d58`, whose message is the rationale: "require('mambascript') used to install
placeholder hooks that threw 'make sure to use MambaScript.register()'. It now installs the real
hook, so one require (or node -r mambascript) is all a program needs". No skips.

## stdlib/test.spec.mamba

**Covers:** the standard library `_` (Underscore ported to MambaScript; reference "Standard
library"). 7 tests.

- `is the same object as require("mambascript/stdlib")` and `MambaScript.stdlib`.
- `collections`, `arrays`, `objects`, `functions and utilities`: one or two calls per function. They
  include `_.find undefined` and `_.last undefined` (the reference: "`each`, `find` and `last`
  tolerate `null`"), and `_.template('<%= name %>!')`.
- `cloneDeep copies nested plain data and keeps cycles`: arrays, nested objects, a `Date` and a
  regexp are copied, not shared, and a self-referencing object stays self-referencing.
- `does not leak a global`: `global._` is undefined after the suite has used `_` freely (the
  reference: "No global is created").

**A documentation gap:** the suite calls `countBy`, `indexBy`, `initial`, `union` and `difference`,
none of which is in the reference's function table (which lists `intersect` and not the other
two set operations). Either the table is incomplete or the tests use undocumented functions; the
table should be regenerated from `src/underscore.mamba`. No skips, no discards.

## typecheck/test.spec.mamba

**Covers:** the type checker's surface: modes, locations, state reset, and the gradual rules
(reference "Types" → "Modes"; coverage rows "Type annotations, structs, generics", "Type-check
modes"). 19 tests, all through `MambaScript.parse` with `typeCheck: 'error'` unless overridden.

- Location and shape: `rejects a bad assignment and names the location` (`inline.mamba:1:col`),
  `accepts a good assignment`, `reports a typed function returning the wrong type`, `throws a real
  Error carrying the structured entries` (`instanceof Error`, `instanceof MambaScript.TypeError`,
  `e.errors[0].line`, `e.file`), `includes a code frame pointing at the line` (`2 | b :: String = 2`).
- Reach: `checks bodies under while and try`, `checks the right side of and / or`. The 0.x walker
  did not descend into these (commit `9ce545b`: "Walker covers while/try/logical ops/switch/soaked
  calls").
- State: `resets checker state between compiles` (an error in one compile does not leak into the
  next). Commit `9ce545b` lists the fix: "Per-compile reset of reporter, root scope and compiler
  helpers"; the same commit records that in 0.x "has_errors() always returned false".
- Modes: `warn mode reports through the warn callback without throwing`, `is warn mode by default`,
  `off mode skips the checker entirely`.
- Gradual typing and false positives the sister sites hit: `lets untyped (Any) values flow into
  typed slots - gradual typing`, `does not report double bind for plain reassignment` (the same name
  assigned in two `if`s or two `when` branches), `still reports a conflicting re-declaration`,
  `allows a subclass to redeclare an inherited field with a compatible type` (and rejects an
  incompatible one), `does not check positions after a spread argument`, `keeps array types through
  generic substitution` (`map<Int, String>` gives `String[]`), `accepts an object literal for the
  Object type`, `rejects a bad argument to a typed function`.

**Changed:** commit `be63f00` ("Diagnostics: one renderer for every error, with span, why, fix and a
stable code") rewrote three expectations to the new wording: the code frame `/2 : b :: String = 2/`
became `/2 \| b :: String = 2/`, and `/double bind/` became `/declared again with a different type/`
twice (MS2002). The meaning is unchanged; the old message named an implementation detail ("double
bind"), the new one says what the user did. Commit `83fe85e` changed `whenever` to `consider` in two
sources. Commit `e8f4299` added the `Object` test.

**A weakness:** `throws a real Error …` and `includes a code frame …` put their expectations inside a
`try`/`catch` with no `expect.assertions` and no assertion after the `try`. If `typed(...)()` stopped
throwing, both would pass with zero assertions. Adding `expect.assertions(n)` (or asserting the
`try` reached the `catch`) closes it. No skips.

## waitForIt/test.spec.mamba

**Covers:** `waitForIt` and `waitForAll` (reference "Async"; coverage rows "`waitForIt`",
"`waitForAll`"). 14 tests in two groups. The `it` bodies themselves use `waitForIt`, so each compiles
to an async function that jest awaits: the suite tests the feature by depending on it.

*Behaviour*

- `awaits inside a thin arrow function`, `awaits inside a fat arrow function`, `works in blueprint
  methods` (two awaits in a method, `42`), `awaits inside comprehensions` (`[2, 4, 6]`),
  `waitForAll awaits Promise.all`, `rejections become exceptions` (`attempt`/`onFail` around an
  awaited rejection). The fat-arrow test builds an object `obj` with an awaiting `get` and never
  calls it; only `g` is exercised.

*Compiled output*

- `marks the enclosing function async` and `does not mark unrelated functions async` (exactly one
  `async function` for two functions): the 2.0 rule "Any function whose own body contains
  `waitForIt` is emitted as `async`". A regression that marked every function async would change
  every return value into a promise.
- `compiles implicit call arguments` (`present waitForIt fetchThing()` → `present(await
  fetchThing())`), `compiles assignment and return`, `parenthesises correctly` (`(waitForIt p).name`,
  `waitForIt a + b` → `await a + b`, `make Thing waitForIt cfg()`): the unary-operator precedence the
  reference states.
- `wraps top-level waitForIt in an async IIFE`: `async function` plus `.call(this)`.
- `rejects waitForIt in a blueprint constructor`: the error mentions `constructor` (reference:
  "`waitForIt` inside a `blueprint` constructor is a compile error"; JavaScript constructors cannot be
  async).
- `waitForAll compiles to Promise.all`.

Added in `9ce545b`; unchanged since. No skips.

## compiler/regressions.spec.mamba

**Covers:** three compiler bugs found by `../mamba-cookout` on 2026-12-05 (commit `0fe5ae0`,
"Compiler: raw-mode member-access guard, comprehension-in-comprehension, declared return types
kept"). Wrapped in `describe.each([['fast'], ['peg']])`: 3 `it` blocks, 6 tests.

- `compiles a sliced comprehension of interpolated strings in raw mode (member-access column
  arithmetic)`: `(("#{r.file}" for r in list)[0...10]).join "\n"` used to crash in raw mode because
  the interpolation's leading empty string has no raw text (`todos.md`: "(fixed 2026-12-05) Compiler
  crash in raw mode (both parsers) … Guarded; tdd/compiler/regressions.spec.mamba"). The CLI turns
  raw mode on for `--raw`, source maps and `--eval` (`src/cli.mamba:192`), so a user would have seen
  a crash on valid code.
- `compiles a comprehension whose iterable is another comprehension`: three shapes (a mapped
  comprehension over a mapped one, filters on both levels, `own k of` over an indexed comprehension),
  run in a fresh `vm` context.
- `keeps a declared return type when the body is a comprehension`: `f = (v :: String) :: String[] ->
  (p for p in …)` feeding a struct field type-checks in error mode; and the check is not simply
  switched off (`(v :: String) :: Int -> v` still throws).

The `compile` helper deletes `global._root_` before each compile (`thanos global._root_`), the
same reset `scripts/compat.js` and `scripts/parity.js` perform between files. No skips, no
discards.

---

## Summary

| Suite | Tests | Skipped | Changed in 2.0 |
|---|---|---|---|
| anagrams | 3 | 0 | none |
| arrays | 2 | 0 | none |
| assignments | 24 | 1 | none (the skip comment is stale) |
| booleans | 1 | 0 | none |
| bst | 5 | 0 | none |
| capitalize | 1 | 0 | none |
| chunk | 2 | 0 | none |
| classes | 51 | 5 | `ok` helper repaired (`9ce545b`) |
| decision | 11 | 0 | tag-list assertion added (`d1d18f0`) |
| examples | 25 | 0 | new (`9ce545b`) |
| fib | 2 | 0 | none |
| keywords | 20 | 0 | new; `whenever` → `consider` (`83fe85e`) |
| mambaview | 14 | 0 | new; two regressions added |
| register | 4 | 0 | new (`6dc7d58`) |
| stdlib | 7 | 0 | new |
| typecheck | 19 | 0 | new; messages reworded (`be63f00`) |
| waitForIt | 14 | 0 | new |
| compiler/regressions | 6 | 0 | new (`0fe5ae0`) |
| **total** | **211** | **6** | |

Two of the six skips pass today and should be un-skipped (`compound assignment should be careful
about caching variables`, `basic blueprints, again, but in the manual prototype style`); two are
CoffeeScript 1 layouts that 2.0 does not adopt; two have empty bodies and stand for miscompiles
recorded in legacy-language.md. Nothing was discarded in 2.0 except the disabled splice suite, which
was never enabled.
