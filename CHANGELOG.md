# Changelog

## 2.0.4

- New projects created with `mamba init` use Jest 30.5.2 and pin the packages that match test files. Existing projects keep their own test settings.
- Refresh the compiler’s development dependencies and verify the vendored libraries against their upstream versions. Compiler behavior and runtime requirements are unchanged.

## 2.0.3

- Update the language reference, examples and installation commands for the signed release branch.
- Refresh generated version headers. Compiler behavior is unchanged from 2.0.2.

## 2.0.2

- Build multi-file CommonJS projects with `createProject()`. Check local imports, forwarded names and record shapes. Reuse unchanged modules until a public signature changes.
- Reuse printed fragments in plain JavaScript output while keeping the original source map generator.

- Preserve property reads that can invoke getters or throw, and loop bindings used after iteration, when optimization is enabled.
- Keep a matched `consider` arm from falling through when its final conditional produces no value.
- Accept commented multiline destructuring in both parsers. Point at a nested keyword assignment and the opening quote of an unfinished string.
- Check nullable generic records separately from their fields and array elements.
- Warn when a trailing condition changes just one field of a call (MS2011) or a postfix loop reads a collection before the inner loop supplies it (MS2013). Strict builds reject both. Use an indented guard or explicitly group the field. Put the outer loop last.
- Include warning severity in the CLI's JSON compile diagnostics. Resolve namespaces and map runtime frames when running native ES modules.
- Keep MambaView options local to each render. Continue to escape untrusted text explicitly or enable `autoescape`.

## 2.0.1 — 2026-12-06

- Refresh the README with MambaScript 2.0 branding, a runnable native-language
  introduction, current starter instructions and public documentation links.
- Remove stale sibling-directory links, test counts and already-shipped roadmap items.
- Describe the indentation-based syntax directly and correctly identify `present`
  as an existing MambaScript builtin, not a new 2.0 keyword.
- Include the approved README logo in the npm package and point package metadata
  to the public documentation site and HTTPS source repository.

## 2.0.0 — 2026-12-06

MambaScript 2.0 is the "final form" release: the language reads like a sentence,
the type checker actually speaks up, the package has **zero runtime
dependencies**, the parser is hand-written and fast, and every feature is
documented next to the JavaScript it becomes and proven by tests that run under
both parsers. Two sibling applications, three rebuilt sites, a book and a
course corpus compile and run against it.

### Added

**The language**

- **Sentence keywords**: `waitForIt` (await, implicit async), `waitForAll`
  (await `Promise.all`), `panic` (throw), `attempt` / `onFail` / `regardless`
  (try / catch / finally), `complain` (`console.warn`), `otherwise` (else and
  the default branch of `consider`), `keepGoing` (continue), `bail` (break),
  `consider` (switch), `x exists` (existential check), `a orElse b` (existential
  default), `aint` (isnt), `nothing` (null), `missing` (undefined),
  `obj has 'key'` (`'key' in obj`), `grab … from …` (require), `share …`
  (module.exports) and `make` (new).
- **Async/await**: a function whose body contains `waitForIt` or `waitForAll` is
  emitted as `async function`; a top-level `waitForIt` wraps the program (or is
  a top-level `await` in an ES module).
- **ES modules**: `grab`/`share` stay the syntax; `modules: 'esm'` (API),
  `mamba -c --esm` or a `"type": "module"` package produce `import`/`export`:
  `grab x from 'm'`, `grab {a, b: c} from 'm'`, `grab * as ns from 'm'`,
  `grab 'm'`, `share X` (default), `share {a, b}`, `share {name: expr}`,
  `share {a, b} from 'm'`, `share * from 'm'`, and `waitForIt import('m')` in
  both modes. ES-module output is bare, imports first, the stdlib imported.
  CommonJS output is unchanged (the new forms lower to `require`). Node runs
  `.mamba` files as ES modules through `node --import mambascript/esm.js app.mamba`
  (`esm.js`, `lib/esm-hooks.js`); `mamba app.mamba` picks the mode from
  `package.json`; the jest transform emits ES modules when jest runs in ESM
  mode. Errors MS3001–MS3004 cover nested grab patterns, grab/share below the
  top level, two default shares (or a default after named shares in CommonJS)
  and `grab *` without `as`. `-z/--svelte` is an alias of `--esm`.
- **Generators**: a function that contains `yield` is a generator; `yield`
  receives the value passed to `next`, `yield from` delegates, the last
  expression is the final value. `for x from iterable` / `forEvery x from …`
  walk any iterable (also as comprehensions, with `when`). A function with both
  `waitForIt` and `yield` is an async generator; `forEvery waitForIt x from
  source` is `for await`. Bound generators (`=>` with `yield`) keep `@`. A loop
  in tail position of a generator collects through `yield*`; end the generator
  with `return` when the values are not wanted. Errors MS4001–MS4003.
- **Tagged template literals**: a string glued to a value (`upper"hello
  #{name}"`, `sql"""…"""`, `a.b"x"`, `f()"x"`) calls it with the string pieces
  (and `strings.raw`) and the interpolated values. `tag "x"` with a space stays a
  call; `` tag`x` `` is an error with a hint (MS1132).
- **Object rest and spread**: `{id, password, safe...} = user` collects the keys
  the pattern did not name (own enumerable keys, shallow); `{defaults...,
  options..., version: 2}` copies objects into a literal in source order, later
  keys winning; `nothing`/`missing` spread adds nothing; `{@state..., c: 3}`,
  `{{a: 1}..., b: 2}` and `{(f x)..., c: 3}` spread members of `this`, objects
  written in place and parenthesised expressions. The dots go after the
  expression, as in `f args...`; `{...a}` gets a hint (MS1128); a second
  `rest...` is an error (MS1302).
- **Destructuring defaults**: `{name, age = 18, address: {city = 'NYC'}} =
  person`, `[first = 'a', second] = letters`, `({a = 1}) ->`, loop variables and
  `onFail` patterns. A default applies when the value is `nothing` or `missing`
  (the same `== null` rule as parameter defaults), runs only when needed, left
  to right, and may use names bound earlier in the pattern. `x = {a = 1}` in
  value position is an error (MS1301).
- **Computed object keys**: `{[key]: 10, ["#{key}Max"]: 100, total: 1}` keeps
  source order and evaluates each key once; `{[key]: v} = obj` reads `obj[key]`.
  Braces are required (MS1129).
- **Labeled loops**: `rows: forEvery row, r in grid` on its own line labels the
  loop; `bail rows` / `keepGoing rows` leave or advance it from a nested loop.
  As a value (the last line of a function) the line stays an implicit object,
  and `bail name` with no enclosing label says so (MS1131).
- **Numeric separators and BigInt**: `1_000_000`, `0b1010_1010`; `10n`, `0xFFn`,
  `9_007_199_254_740_993n` printed verbatim. BigInt literals have the `BigInt`
  type; mixing a BigInt with an Int in arithmetic is a type error (MS2007).
  Misplaced separators and fractional BigInts are diagnostics.
- `make(X).method()` constructs `X` and then calls the method, as CoffeeScript's
  `new(X).method()` (the fast parser used to construct `X.method`).
- **Typed `@` parameters**: `constructor: (@name :: String, @age :: Int = 1) ->`
  (the checker does not yet check calls against the annotation; see todos).
- Regular expressions accept every JavaScript flag (`g i m s u y d v`).
- Spreads accept any iterable: `[m.values()...]`, `Math.max set...`,
  `f iterator...` lower to `Array.from(x)`.

**Types and diagnostics**

- **The checker checks what it claimed to** (2026-12-05, after the corpora and the docs pages found
  the gaps): the value of an `if`, `consider` or comprehension must agree with the annotation in
  every branch (`n :: Int = if c then 1 else ''` is MS2001, as is a mixed list `xs :: Int[] = [1,
  'two']`; a list of objects that differ only in optional members fits `Day[]`); nested `return`s
  and method bodies are checked against the declared return type; `implements` requires the
  blueprint to define every member of the struct (MS2008); the typed parameters of a constructor
  give `make` its argument types; an instance carries the constructor's `@` members, so `{x, y} =
  pt` type-checks; `@` inside a plain `->` callback is `Any` (a method's `@` stays the instance); a
  pattern member with a default, and a struct member typed `T[]?`, may be missing; generic
  functions work when declared on one line (`identity<T> :: T -> T = (x) -> x`), when called
  without type arguments (the parameters are `Any` for that call), with structural return types
  (`T -> {v :: T}`), with generic return types (`T -> Box<T>` is `Box<Int>` at `wrap<Int> 1`) and
  with array type arguments (`Box<String[]>`), none of which crash the checker any more. Arrays
  nest: `String[][]`, `Int[][][]` and `Box<Int[][]>` are types, a list literal of lists is inferred
  as one, a loop variable or a destructured row is one level down, and depths must match
  (`grid :: String[][] = ['a']` is MS2001). A member the type does not have is an error (MS2009
  "Point has no member z"): on structs, on blueprint instances whose parents are known, and on `@`
  inside such a blueprint; members defined anywhere in the blueprint, inherited, implemented, patched
  through `::` or assigned to an object from outside count as known, and blueprints extending
  something the checker cannot see, object literals and `Any` values stay open.
- **Type checking that reports**: errors print `file:line:col  TypeError` with a
  code frame (`x is declared as Int, but this value is String`). Modes `off` /
  `warn` (default) / `error`; `--strict` and `--no-typecheck` on both CLIs;
  `MAMBA_TYPECHECK` for the `require` hook and jest; `MambaScript.TypeError` is a
  real `Error` subclass carrying `.errors` and `.file`. The walker visits
  `while`, `try`, logical and comparison operators, string interpolation, soaked
  calls and everything else it used to skip.
- **Error messages rewritten**: every diagnostic renders as `file:line:col  Kind
  headline`, a code frame with the whole span underlined (and the opener's
  frame for an unclosed bracket), a paragraph on why, a `Fix:` with a concrete
  rewrite built from the program's own names, and a `See` link to a stable code
  (`MS1101` …) on the errors reference. Syntax errors name the construct
  (`the right side of + is missing`, `this line is indented but nothing opened a
  block`, `import is JavaScript; MambaScript spells it grab`, `=== is
  JavaScript; MambaScript spells it is`, `// is not an operator`); unclosed
  brackets show where they were opened; keyword assignments are explained;
  `__NAME__` is reserved for macros. `mamba --json` prints diagnostics as JSON
  for editors. `src/diagnostics.mamba` holds the renderer and the catalogue;
  `tdd/errors/*.expected.txt` snapshot every rendering;
  `tdd/lang/error-messages.spec.mamba` checks that every code has a test whose
  `Fix:` compiles.

**Compiler and tooling**

- **Hand-written lexer and parser** (`src/lexer.mamba`, `src/fast-parser.mamba`)
  replace the preprocessor + PEG.js pipeline as the default, building the same
  tree with the same positions. Parsing is about 150x faster (15 MB/s against
  100 KB/s); the back end was then made 3x faster (a full compile with type
  checking runs at over 500 KB/s, byte-identical output). `--parser peg` and
  `MAMBA_PARSER=peg` select the previous parser, kept for one release as a
  fallback and as the oracle for `scripts/parity.js`; `mambascript --tokens`
  prints the token stream.
- **Builtin bindings**: the existing `present` output helper now uses a real
  `var` declaration; `complain` and `_` also receive declarations when used. **Standard library**: `_` (Underscore ported
  to MambaScript) is auto-available as `var _ = require('mambascript/stdlib')`,
  also `MambaScript.stdlib`; added `_.cloneDeep` and `_.once`.
- **Automatic `require` hook** (`require 'mambascript'` or `node -r
  mambascript` registers `.mamba`); entry points `mambascript/stdlib`,
  `mambascript/mambaview`, `mambascript/register`, `mambascript/jest`,
  `mambascript/esm`; `MambaScript.BlackMamba` is an alias of `MambaView`.
- **`mamba init <dir>`** scaffolds a project; `mamba -p`, `--esm` and `--cjs`
  imply `-c`; `--json` for editors.
- **Build**: `scripts/build.js` performs a three-stage self-hosted bootstrap to
  a byte-identical fixpoint, runs smoke tests, the parity gate (both parsers),
  the compat gate over the sister projects (both parsers) with the golden gate
  (`scripts/compat.js --golden lib`: the new compiler's JavaScript must equal
  the committed compiler's on every sister file unless `scripts/golden-allow.txt`
  says so), swaps `lib/` atomically, runs jest, the coverage-matrix gate and the
  sister suites, and rolls back if anything fails. `scripts/perf-gate.js`
  enforces the speed in CI; `npm run profile`, `npm run bench`, `npm run
  bench:ts` (against TypeScript), `npm run golden`, `npm run coverage`.
  `MAMBA_LIB=lib.stage2` runs the whole suite against a build that has not been
  swapped in.
- **Tests**: `tdd/lang` (conformance suites for every feature, both parsers,
  output executed; the CLI through child processes), `tdd/legacy` (the 695 0.x
  tests behind an adapter), `tdd/course` (the Super Coder prep library: 13
  JavaScript and 19 algorithm files, every assertion kept), `tdd/ydkjs` (an
  original suite over every topic of You Don't Know JS, 315 tests), `tdd/book`
  (Smooth MambaScript, restored under `book/` and run chapter by chapter against
  its expected output), `tdd/golden` (35 JavaScript baselines), `tdd/errors`
  (rendered-diagnostic snapshots), `tdd/parser` (parity, positions, tables),
  `tdd/skill.spec.mamba` (the agent skill's examples compile). 2480 tests.
- **Docs**: rewritten README, `docs/reference.md` (every construct next to its
  JavaScript, the error-code table generated from the catalogue),
  `docs/coverage.md` (one row per feature with its page, specs and example; the
  build fails when a row is missing), `docs/vs-typescript.md` and `docs/perf.md`
  (measured against TypeScript 5.9), project integration work (how the sibling projects
  were produced), `tdd/AUTHORING.md` (how to write corpora),
  `skills/mambascript/` (a Claude Code skill that writes MambaScript the
  readable way and comments every fancy form with a docs link).
- VS Code extension `language-mambascript` 0.1.0 and the Atom package highlight
  every keyword (separate repositories).

### Changed

- All runtime dependencies are gone. escodegen 0.0.28, estraverse 1.3.2,
  source-map 0.1.11 and mambacodegen 0.1.1 are vendored under `vendor/` (patched
  in-house: `async`, generators, template literals, `for … of`,
  `import`/`export`); the pinned pegjs commit lives under `tools/pegjs/` as a
  build tool. lodash → the stdlib, nopt and kofu-optimist → `src/optparse.mamba`,
  StringScanner → `src/string-scanner.mamba`, colors → the `colourise` helper.
- `bin/mamba` is generated from `src/mamba.mamba`; `module.mamba` is a thin
  layer over `light-module.mamba`; the type scope and reporter are reset on every
  compile (`persistScope: yes` keeps the REPL's state); root `decision.js` is
  regenerated from `lib/decision`; `engines.node` is `>=18`.
- **Range loops**: a range is counted directly (no intermediate array) in the
  direction of its bounds (`[10..0]` counts down; `[a..b]` decides at run time)
  or of its step: a negative step counts down, a written `by 1` pins the count
  upwards, a step with the wrong sign gives no iterations, a negative step over a
  list walks it from the end, and a non-literal bound or step is read once
  before the loop.
- **`regardless` only runs**: the value of `attempt` comes from its body or its
  `onFail`, as JavaScript's `finally` works (the last expression of `regardless`
  used to be returned).
- **`arguments` inside a collected loop** means the enclosing function's
  arguments, not the collecting helper's.
- **`when not x` filters** compile to `if (x) continue`; a `struct` definition
  leaves no `0;` behind; a name assigned twice at the top level is declared
  once; bare output declares the temporaries its top level uses (`cache$`);
  `o[key()] or= v`, `and=` and `?=` evaluate a computed target once; a
  `blueprint` declared inside a function gets its `var`.
- Compile-stage errors render as diagnostics too; the parity gate treats "both
  parsers reject" as agreement and pins error positions to the fast parser's.
- REPL: Ctrl-V multiline mode and `.history` work with today's Node (`getPrompt()`,
  `defineCommand`).

### Fixed

- A spread in a `super` call (`super args...`, `super 'x', args...`) crashed the compiler with an
  internal error; it compiles to `.apply(this, …)` in constructors, methods and statics.
- `x = await p` and `f = async -> 1`, written by JavaScript habit, compiled to calls of undefined
  functions; they are MS1124 with the `waitForIt` fix (fast parser; the PEG fallback still reads
  them as calls).
- Type errors were silently dropped (`has_errors` always returned false).
- Generated symbols at the top level of bare programs were never declared
  (an implicit global, a ReferenceError in strict code and in ES modules).
- A function whose inline body is an object or array with a spread
  (`(o) -> {o..., k: 1}`) crashed the compiler; `make(f x).prop` and a typed
  function assigned to an imported constructor's member crashed the type
  walker; a rest parameter with an `Any` pre-annotation crashed it.
- The optimiser deleted `nothing orElse f()` as dead code.
- `7 // 2` compiled to an empty regular expression applied as a call; it is now
  MS1025 with the `Math.floor(a / b)` fix.
- `===` and `!==` reported "unexpected '='"; `x or= v` on an unassigned name
  spoke of `?=`.
- MambaView's and Decision's tag tables carried newlines in `button`, `em`,
  `hgroup`, `object`, `section`, `tfoot` and `param`; MambaView's `'#id.class'`
  shorthand threw inside compiled templates; `dialog`, `picture`, `search`,
  `slot`, `template` and the basic SVG elements are new.
- The fast parser rejected keywords as implicit object keys (`label for:
  'email'`), `make X` followed by an indented implicit object, a trailing dot
  continuing a member access on the next line, a spread of an object written in
  place, and a typed `@` parameter; the PEG parser crashed on a slice as an
  assignment target.
- Raw mode no longer crashes on a member access whose object is a sliced
  comprehension; a comprehension may iterate over another comprehension; a
  declared return type is kept instead of being replaced by the inferred body
  type; an array of untyped values (`Any[]`) fits any array type.
- stdlib: `_.flatten`, `_.range`, `_.template` and `_.bind` were broken in the
  port. The option parser could not consume a flag's argument; `--no-<flag>` is
  understood by both CLIs.
- Line numbers after a backslash-newline inside a string are correct; `offset`
  and `range` are offsets into the original file; indented member chains keep
  every access; `super(...)` can be followed by accesses; `f (a)` with a space
  no longer crashes the parser.
- The `mambascript/jest` cache key includes the compiler's own files, so a
  project that links a checkout is never served output from the previous build.

### Removed

- `--minify` (esmangle), `--nodejs`, the `--svelte`/`--typed2cs` placeholders
  and the `--watch` stub from `mambascript`; the `coffeescript` package and the
  `--self` switch (`.coffee` files compile through MambaScript itself).
- Dead files: root `build.js`, root `mamba`, `msast.js`, `lib/esm.js`,
  `lib/module-esm.js`, `lib/processor-esm.js`, `lib/prodParser.js`,
  `lib/pegjs-mamba-plugin.js`, `bin/updateImports`, `utils/gulpfile.js`,
  `utils/gulp-mamba.js`, `utils/msast.*`, `utils/kocky.cr`, `examples/compiled/`,
  the Makefile bootstrap.

### Deprecated

- The PEG parser, `src/preprocessor.mamba` and `tools/pegjs/`; removed in the
  next release. `src/grammar.pegjs` stays as the reference grammar
  (`tdd/parser/tables.spec.mamba` checks the tables against it). Known PEG
  deviations are listed in `tdd/parser/parity-exceptions.txt`.

### Breaking

- New reserved words: `waitForIt`, `waitForAll`, `panic`, `attempt`, `onFail`,
  `regardless`, `otherwise`, `keepGoing`, `bail`, `consider`, `exists`,
  `orElse`, `aint`, `nothing`, `missing`, `has`, `grab`, `share`, `make`, plus
  `yield` and `as` in their positions. Rename any variable using one of them
  (`from` stays usable; it is only a keyword after `grab` and in `for … from`).
- `complain` and `_` are built-ins; a program that assigns them keeps its own
  value and gets no injection. The `present` declaration is a real statement.
- Type warnings print (to stderr); `--no-typecheck` or `MAMBA_TYPECHECK=off`
  silences them. `MambaScript.parse` rethrows `TypeError` objects instead of
  bare strings; `typeCheck: 'error'` makes them throw.
- Not CoffeeScript: `===`/`!==` and `//` are errors with hints; a slice is not an
  assignment target (use `splice`); `while … when` guards, holes in array
  patterns, `.5`, a trailing comma continuing an implicit call, and an indented
  operand after a trailing operator are rejected; `panic 'text'` throws an
  `Error`; `bail` inside `consider` leaves the consider (label the loop); a line
  starting with `.` continues the innermost expression (wrap a trailing callback
  to chain past it); strings may span lines and keep the line break.
- Behaviour changes from the fixes above: a range with a variable end counts
  down when the end is below the start (write `by 1` to count up only); a
  spread of a sparse array fills the holes and a spread of a string walks code
  points (`Array.from`); the last expression of `regardless` is no longer the
  value of `attempt`; `arguments` inside a collected loop is the enclosing
  function's.

Unchanged for existing projects: `require('mambascript').register()`,
`{MambaView} = require 'mambascript'`, `Decision = require 'mambascript/decision'`
and `Decision(React).$`.

### Verified against

- `../mamba-cookout`: the production private reference API rewritten in 2.0 (Express 5,
  JWT, an in-memory Mongoose-shaped store, MambaView pages, a supertest suite
  under both parsers and strict types).
- `../mamba-goat-cafe`: the goat-cafe full-stack application rebuilt in 2.0
  (Express 5 API, Decision/React client, webpack through a MambaScript loader);
  API, model, client and Playwright end-to-end parity proofs.
- `../mamba-sites`: three styled static sites (kingchrissy, Eleven28, Devonie's
  trip) rebuilt in 2.0 with DOM, behaviour, asset and visual parity proofs.
- `../create-mamba-app`: the project generator (`npx create-mamba-app --template static|fullstack|api`),
  whose templates are extracted from the three reference repositories and kept byte-identical to
  them by its own sync tests; each generated project installs, checks and tests green.
- `../mambascript.org`: the site generator ported to 2.0 (registry-driven
  build, eleven gates, the compiler bundled for the browser playground).
- The original `private-reference-api` (43 files of 0.5.x code), `../mamba-playground`
  and `../bigpoppacode.io` compile under the compat gate; the sisters' suites
  run at the end of every build.

## 0.5.5

Last release of the 0.x line: CoffeeScript 2.5 dependency, `blueprint`,
`forEvery`, `also`, `thanos`, `areYouA`, MambaView and Decision, type checker
present but inert.
