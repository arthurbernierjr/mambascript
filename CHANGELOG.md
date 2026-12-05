# Changelog

## 2.0.0 — parser update, 2026-12-04 (before the release)

- **Hand-written lexer and parser are now the default.** `src/lexer.mamba` and
  `src/fast-parser.mamba` replace the preprocessor + PEG.js pipeline. They build
  the same syntax tree with the same positions, so the type checker, optimiser,
  compiler and source maps are unchanged. Parsing is about 150x faster
  (15 MB/s against 100 KB/s of source on the repository corpus); a full compile
  with type checking is 2.8x faster (160 KB/s against 58 KB/s), and the
  compiler's own 67 KB source compiles in 0.7 s instead of 1.5 s. The parse
  stage is no longer the bottleneck; the compiler back end is.
- **`--parser peg`** on both CLIs and **`MAMBA_PARSER=peg`** (require hook,
  jest) select the previous PEG.js parser, kept for one release as a fallback
  and as the oracle for `scripts/parity.js`. `mambascript --tokens` prints the
  token stream.
- **Behaviour differences, all improvements**: line numbers after a
  backslash-newline inside a string are correct (the preprocessor used to
  delete it, so every later line was one too low); `offset` and
  `toBasicObject().range` are offsets into the original file; indented member
  chains such as `x = o\n  .a\n  .b` keep every access (the PEG grammar
  silently dropped all but the first when the chain had no call); `super(...)`
  can be followed by accesses; `f (a)` with a space no longer crashes the
  parser; syntax errors name the construct and the opener (`unclosed "(": the
  ( on line 2, column 11 is never closed`) with the same line:column and code
  frame as before.
- **Verification**: `scripts/parity.js` compares both parsers on every
  `.mamba` file (positions, raw text the compiler reads, generated JavaScript,
  source maps, type warnings, error positions), with `--fuzz` mutation testing
  and `tdd/parser/errors/` fixtures. `scripts/build.js` refuses to swap `lib/`
  unless `src/` compiled with both parsers is byte-identical and the
  differential test is clean; the compat gate runs with both parsers;
  `scripts/perf-gate.js` enforces the speed-up in CI; a nightly workflow fuzzes.
- Known deviations are listed in `tdd/parser/parity-exceptions.txt`;
  pre-existing compiler bugs found along the way are in `todos.md`.
- **Spreads accept any iterable** (2026-12-05): `[m.values()...]`, `Math.max set...` and `f iterator...`
  lower to `Array.from(x)` instead of `[].slice.call(x)`, which returned `[]` for a Map's or Set's
  views and for generators (array-likes such as `arguments` and strings still work). A written `by 1`
  pins a range loop upwards (`forEvery i in [2..n] by 1` runs zero times when `n < 2`), while a loop
  without `by` keeps following its bounds at run time.
- **Fixes from the course and YDKJS corpus ports** (2026-12-05): a function whose inline body is an
  object or array with a spread (`(o) -> {o..., k: 1}`) crashed the compiler (the body was taken for
  a parameter pattern); the last expression of a `regardless` block was returned, overriding the
  `attempt` body's value (JavaScript `finally` semantics: `regardless` only runs); regex literals and
  heregexes accept the `s`, `u`, `d` and `v` flags; the fast parser accepts a spread of an object
  written in place (`{{a: 1}..., b: 2}`, `{(f x)..., c: 3}`) as the PEG already did, and spreads a
  value word (`{nothing..., a: 1}`) as the value, not as a bare name; `arguments` inside a collected
  loop (`(arg * 2 for arg in arguments)`) means the enclosing function's arguments, not the
  collecting helper's (the Smooth MambaScript book's `print` helper).
- **Fixes from the goat-cafe rebuild and the docs pages** (2026-12-05): a `blueprint` declared
  inside a function gets its `var` (it was an implicit global: the class wrapper's inner function
  declaration was counted as the outer declaration); `{@state..., c: 3}` and `{@props.style...}`
  spread members of `this`; `a === b` and `a !== b` report "=== is JavaScript; MambaScript spells it
  is" instead of "unexpected '='"; `x or= v` on an unassigned name names `or=` (not `?=`) and says
  what to do; Decision's tag table no longer carries newlines in `button`, `em`, `hgroup`, `object`,
  `section`, `tfoot`, `param` (the element lists span lines); the type walker no longer crashes on a
  typed function assigned to a member of an imported constructor's instance.
- **Typed `@` parameters** (2026-12-05): `constructor: (@name :: String, @age :: Int = 1) ->` parses in
  both parsers (it used to compile to a call of a declaration placeholder, `0(function () {})`); the
  checker does not yet check calls against the annotation (todos).
- **`//` is rejected with a hint** (2026-12-05): `7 // 2` used to compile to an empty regular
  expression applied as a call (`7(/(?:)/(2))`); both parsers now report MS1025 "// is not an
  operator, and an empty regular expression is not allowed" with the `Math.floor(a / b)` fix. The type
  checker no longer crashes on `make(f x).prop`.
- **REPL** (2026-12-05): Ctrl-V multiline mode works again (it threw `initialPrompt is not defined`;
  the prompt text is read with `getPrompt()` as today's Node exposes it) and `.history` is a real REPL
  command (it was registered under a key Node no longer reads). The legacy REPL tests only passed
  because a `return` inside their `finally` swallowed the failures; they now test the REPL as it is.
- **Cleaner output** (2026-12-05): a `struct` definition leaves no `0;` behind (it used to survive
  in programs with a top-level `grab` or `waitForIt`); a `when not x` loop filter compiles to
  `if (x) continue` instead of `if (!!x) continue`.
- **Range loops count in the right direction** (2026-12-05): `forEvery i in [10..0]` and
  `for i in [a..b]` with `a > b` used to run zero times, `by -1` over a range or a list looped
  forever, and a `by step()` expression was re-evaluated every iteration. A range is now counted
  directly (no intermediate array) in the direction of its bounds or of its step; a negative step
  walks a list from its end; the step is evaluated once. The optimiser no longer deletes a
  statement of the form `nothing orElse f()` (it treated the right side as dead code). The PEG
  parser rejects a slice as an assignment target (`a[1..2] = x`) with the same message as the
  fast parser instead of crashing. Bare output (`--bare`, the jest transform, ES modules) now
  declares the temporaries its top level uses (`var a, b, cache$;` for `[a, b] = c`) instead of
  leaking them as implicit globals, which was a ReferenceError in strict code; a name assigned twice
  at the top level is declared once (`var x;`, not `var x, x;`); `o[key()] or= v`, `and=` and `?=`
  evaluate a computed target once. Conformance suites `tdd/lang/{control-flow, operators,
  existence-and-soaks, strings, functions, classes, comprehensions-ranges-slices, assignment,
  objects-and-arrays, scope, exceptions, numbers-and-booleans, async, comments-embedded-js-macros,
  indentation, types, cli}.spec.mamba` (both parsers, output executed; the CLI through child
  processes) pin these and the rest of the core language. `mamba -p file.mamba` prints the compiled
  JavaScript as the README says (`-p`, `--esm` and `--cjs` imply `-c`; before, `-p` alone ran the
  file).
- **ES modules** (2026-12-05): `grab`/`share` stay the syntax; `modules: 'esm'` (API), `mamba -c --esm`
  or a `"type": "module"` package produce `import`/`export`: `grab x from 'm'`, `grab {a, b: c} from
  'm'`, `grab * as ns from 'm'`, `grab 'm'`, `share X` (default), `share {a, b}`, `share {name: expr}`,
  `share {a, b} from 'm'`, `share * from 'm'`, and `waitForIt import('m')` in both modes. ES-module
  output is bare, imports first, the stdlib imported, top-level `waitForIt` a top-level `await`.
  CommonJS output is byte-identical to before (the two new forms lower to `require`). Node runs
  `.mamba` files as ES modules through `node --import mambascript/esm app.mamba` (`esm.js`,
  `lib/esm-hooks.js`) and `mamba app.mamba` picks the mode from `package.json`; the jest transform
  emits ES modules when jest runs in ESM mode. Errors: MS3001 nested grab pattern, MS3002 grab/share
  not at top level, MS3003 two default shares or a default share after named shares in CommonJS,
  MS3004 `grab *` without `as`. `-z/--svelte` is now an alias of `--esm`; the regex rewriter
  (`jsEsm`) is kept only for compatibility.
- **Tagged template literals** (2026-12-05): a string glued to a value (`upper"hello #{name}"`,
  `sql"""…"""`, `a.b"x"`, `f()"x"`) calls it with the string pieces (and `strings.raw`) and the
  interpolated values, compiled to a JavaScript tagged template. `tag "x"` with a space stays a call;
  `` tag`x` `` is an error with a hint (MS1132), because backticks hold embedded JavaScript. Both
  parsers; `examples/tagged-templates.mamba`; `tdd/lang/tagged-templates.spec.mamba`.
- **Generators** (2026-12-05): a function that contains `yield` is a generator (`function*`); `yield`
  receives the value passed to `next`, `yield from` delegates and returns the inner value, the last
  expression is the final value. `for x from iterable` / `forEvery x from …` walk any iterable
  (generators, strings, Maps, Sets), also as comprehensions and with `when`. A function with both
  `waitForIt` and `yield` is an async generator and `forEvery waitForIt x from source` walks an async
  iterable (`for await`). Bound generators (`=>` with `yield`) keep `@`. A loop in tail position of a
  generator collects through `yield*`; end the generator with `return` when the values are not wanted.
  Errors: `yield` outside a function / in a constructor / in a blueprint body (MS4001), `yield from`
  without an iterable (MS4002), a `from` loop with two variables, `own`, `by` or `waitForIt` without
  `from` (MS4003). Both parsers; `examples/generators.mamba`; `tdd/lang/generators.spec.mamba`; a
  generators smoke test in the build.
- **Labeled loops** (2026-12-05): `rows: forEvery row, r in grid` on its own line labels the loop, and
  `bail rows` / `keepGoing rows` leave or advance it from inside a nested loop (compiled to a
  JavaScript label). The line keeps its usual reading as an implicit object with one member; in
  statement position that object would be thrown away, so it is a label; as a value (the last line
  of a function) it stays an object, and `bail name` with no enclosing label says which case it hit
  (MS1131). Both parsers; `examples/labeled-loops.mamba`; `tdd/lang/labeled-loops.spec.mamba`.
- **Computed object keys** (2026-12-05): `{[key]: 10, ["#{key}Max"]: 100, total: 1}` keeps source
  order and evaluates each key once (lowered to assignments on a temporary); `{[key]: v} = obj`
  reads `obj[key]`, with defaults and rest allowed alongside. Braces are required (MS1129). Both
  parsers; `tdd/lang/computed-keys.spec.mamba`.
- **Numeric separators and BigInt** (2026-12-05): `1_000_000`, `0b1010_1010`, `1_000.000_1`; `10n`,
  `0xFFn`, `9_007_199_254_740_993n` printed verbatim so no digit is rounded. BigInt literals have the
  `BigInt` type; mixing a BigInt with an Int in arithmetic is a type error (MS2007). A misplaced
  separator (`1__0`, `1_`) and a fractional BigInt (`1.5n`) are diagnostics. Both parsers;
  `examples/numbers.mamba`; `tdd/lang/numbers.spec.mamba`. `**` still compiles to `Math.pow`, which
  does not take BigInt (noted in todos.md).
- **Object rest and spread** (2026-12-05): `{id, password, safe...} = user` collects the keys the
  pattern did not name (own enumerable keys, shallow); `{defaults..., options..., version: 2}`
  copies objects into a literal in source order with later keys winning; `nothing`/`missing`
  spread adds nothing. The dots go after the expression, as in `f args...`; `{...a}` gets a hint
  (MS1128), a second `rest...` is an error (MS1302). Lowered to `Object.assign({}, …)` and a small
  `objectWithoutKeys$` helper. Both parsers; `examples/object-rest-spread.mamba`;
  `tdd/lang/object-rest-spread.spec.mamba`.
- **Destructuring defaults** (2026-12-05): `{name, age = 18, address: {city = 'NYC'}} = person`,
  `[first = 'a', second] = letters`, `({a = 1}) ->`, loop variables and `onFail` patterns. A
  default applies when the value is `nothing` or `missing` (the same `== null` rule as parameter
  defaults), runs only when needed, left to right, and may use names bound earlier in the pattern.
  `x = {a = 1}` in value position is an error (MS1301). Both parsers; `examples/destructuring-defaults.mamba`;
  `tdd/lang/destructuring-defaults.spec.mamba`. Compile-stage errors now render as diagnostics
  too (the compiler keeps the source on the Program node).
- **Error messages rewritten** (2026-12-05). Every diagnostic now renders as
  `file:line:col  Kind  headline`, a code frame with the whole span underlined, a
  paragraph on why the rule exists, a `Fix:` with a concrete rewrite, and a `See`
  link to a stable code (`MS1101`…) on the errors reference. Syntax errors name
  the construct (`the right side of + is missing`, `this line is indented but
  nothing opened a block`, `import is JavaScript; MambaScript spells it grab`), a
  failed speculative parse no longer hides the real error (`if x` without a body
  says so), unclosed brackets show where they were opened, keyword assignments
  (`missing = …`) are explained, and `__NAME__` is reserved for macros. Type
  errors read `x is declared as Int, but this value is String` instead of
  `required:/assignee:` blocks; `mamba --json` prints diagnostics for editors.
  `src/diagnostics.mamba` holds the renderer and the catalogue;
  `tdd/errors/*.expected.txt` snapshot every rendering and
  `tdd/lang/error-messages.spec.mamba` checks that each code has a test whose
  `Fix:` compiles. The parity gate now treats "both parsers reject" as agreement
  and pins error positions to the fast parser's (`tdd/parser/errors/`).
- **The 0.x test suites run again** (2026-12-05): 25 legacy suites (695 tests written for the
  CoffeeScript-Redux `suite`/`test`/`eq` harness) were never picked up by jest. They now live in
  `tdd/legacy/*.spec.mamba` behind a small adapter (`tdd/legacy/_harness.mamba`) and run under both
  parsers. Triage: `share` is a keyword, so a test variable was renamed; the REPL prompt is
  `mambaScript🐐>> `; `__COFFEE_VERSION__` is `__MAMBA_VERSION__`; the type suites ask for
  `typeCheck: 'error'` since 2.0 only warns by default; nine 0.x type-checker rejections that 2.0
  accepts are skipped and listed in `todos.md`. One parser fix fell out: a trailing dot continues a
  member access on the next line (`floor.\nEagerly` is `floor.Eagerly`), as the PEG grammar and
  CoffeeScript always allowed; the fast parser rejected it.
- **Verified against a real application** (2026-12-05): the sibling project
  `../mamba-cookout`, a rewrite of the production private reference API in 2.0
  (Express 5, JWT, bcrypt, an in-memory Mongoose-shaped store, MambaView pages,
  a supertest suite run under both parsers and with the type checker in error
  mode), and the original `private-reference-api` (43 files of 0.5.x code) are in the
  compat and parity corpus (`SISTERS` in `scripts/lib.js`);
  `npm run compat:test` runs the sister suites and the build does so last.
  Writing it found and fixed: the fast parser rejected keywords as implicit
  object keys (`label for: 'email'`, `f if: 1`) and `make X` followed by an
  indented implicit object; MambaView's tag table carried newlines in `button`,
  `em`, `hgroup`, `object`, `section` and `tfoot`, so templates could not use
  them (and `dialog`, `picture`, `search`, `slot`, `template` and the basic SVG
  elements are new); the `mambascript/jest` cache key now includes the
  compiler's own files, so a project that links a checkout is never served
  output from the previous build. Open findings are in `todos.md`.
- **Compiler 3x faster.** A full compile (parse, type check, optimise, compile,
  print) runs at about 580 KB/s of source against 183 KB/s before, with
  byte-identical output: the scope-tracking helper no longer rescans the whole
  subtree at every level of the optimiser and compiler walks, `@` no longer
  deep-copies the class member list on every reference, and the symbol
  generator memoises its declaration scan. `npm run profile` shows the stage
  split and hot functions; `docs/perf.md` has the details.
- **Compiler fixes** (`tdd/compiler/regressions.spec.mamba`): raw mode no
  longer crashes on a member access whose object is a sliced comprehension of
  interpolated strings; a comprehension may iterate over another comprehension
  (`(f r for r in (g i for i in v))`); a declared return type
  (`(v :: String) :: String[] -> ...`) is kept instead of being replaced by
  the inferred body type, and an array of untyped values (`Any[]`) fits any
  array type. `scripts/compat.js --golden lib` byte-compares the JavaScript of
  the committed and the new compiler over the sister corpus; the build runs it
  (`scripts/golden-allow.txt` lists intended output changes).
- Deprecated: the PEG parser, `src/preprocessor.mamba` and `tools/pegjs/`;
  removed in the next release. `src/grammar.pegjs` stays as the reference
  grammar (`tdd/parser/tables.spec.mamba` checks the tables against it).

## 2.0.0 — 2026-12-03

MambaScript 2.0 is the "final form" release: the language reads like a sentence,
the type checker actually speaks up, and the package has **zero runtime
dependencies**.

### Added

- **Sentence keywords**: `waitForIt` (await, implicit async), `waitForAll`
  (await `Promise.all`), `panic` (throw), `attempt` / `onFail` / `regardless`
  (try / catch / finally), `complain` (`console.warn`), `otherwise` (else and
  the default branch of `consider`), `keepGoing` (continue), `bail` (break),
  `consider` (switch), `x exists` (existential check), `a orElse b` (existential
  default), `aint` (isnt), `nothing` (null), `missing` (undefined),
  `obj has 'key'` (`'key' in obj`), `grab … from …` (require), `share …`
  (module.exports) and `make` (new).
- **Async/await**: functions whose body contains `waitForIt` or `waitForAll`
  are emitted as `async function`; the vendored escodegen gained
  `AwaitExpression` and `async` printing.
- **Type checking that reports**: errors print `file:line:col TypeError …` with
  a numbered code frame. Modes `off` / `warn` (default) / `error`; `--strict`
  and `--no-typecheck` on both CLIs; `MAMBA_TYPECHECK` for the `require` hook;
  `MambaScript.TypeError` is a real `Error` subclass carrying `.errors` and
  `.file`. The walker now visits `while`, `try`, logical and comparison
  operators, string interpolation, soaked calls and everything else it used to
  skip.
- **Built-in globals**: `present`, `complain` and `_` are declared with a real
  `var` statement when a program uses them (no more header-comment hack).
- **Standard library**: `_` (Underscore ported to MambaScript) is auto-available
  as `var _ = require('mambascript/stdlib')`, also `MambaScript.stdlib` and the
  `mambascript/stdlib` entry. Added `_.cloneDeep` and `_.once`; `each`/`last`
  tolerate `null`.
- **Compiler is 2x faster** than 0.5.5 on real code (3.5x on large files),
  with byte-identical output. Two fixes: line/column lookup under `raw` was
  quadratic (PEGjs rescanned the input on every backtrack; now a table built
  once per parse), and `Nodes::instanceof` rebuilt an array of ancestor
  names on every call (now cached per class). `npm run bench` measures it.
- **Automatic `require` hook**: loading the package (`require 'mambascript'`,
  or `node -r mambascript`) registers the `.mamba` extension. `register()` is
  kept as a harmless no-op for existing code.
- **Entry points**: `mambascript/stdlib`, `mambascript/mambaview`,
  `mambascript/register`, `mambascript/jest` (jest transform);
  `MambaScript.BlackMamba` is an alias of `MambaView`.
- **`mamba init <dir>`** scaffolds a project (package.json, `src/index.mamba`,
  `src/greeter.mamba`, a jest spec, README, .gitignore).
- **Build**: `scripts/build.js` performs a three-stage self-hosted bootstrap to
  a byte-identical fixpoint, runs smoke tests, compiles the sister projects as a
  compatibility gate, swaps `lib/` atomically and rolls back if jest fails.
  `check:sync`, `check:deps`, `vendor:verify`, `compat` scripts; GitHub Actions
  CI on Node 20 and 24.
- **Tests**: new jest suites for type checking, `waitForIt`, every keyword, the
  stdlib, MambaView, Decision and the examples directory. The `ok` test helper
  now asserts.
- **Docs**: rewritten README, `docs/reference.md`, this changelog.
- VS Code extension `language-mambascript` 0.1.0 highlights every new keyword
  and ships snippets (separate repository).

### Changed

- All runtime dependencies are gone. escodegen 0.0.28, estraverse 1.3.2,
  source-map 0.1.11 and mambacodegen 0.1.1 are vendored under `vendor/` (at the
  versions the old lockfile pinned, patched in-house); the pinned pegjs commit
  lives under `tools/pegjs/` as a build tool. lodash → the stdlib, nopt and
  kofu-optimist → `src/optparse.mamba`, StringScanner →
  `src/string-scanner.mamba`, colors → the `colourise` helper.
- `bin/mamba` is generated from `src/mamba.mamba` instead of being hand-edited
  JavaScript; `bin/mambascript` uses the in-repo option parser.
- `module.mamba` is now a thin layer over `light-module.mamba` (the compiler
  core), so the two can no longer drift apart.
- The type scope and reporter are reset on every compile (`persistScope: yes`
  keeps the REPL's state); compiler helpers (`extends$`, `in$`, …) no longer
  leak between compilations.
- Root `decision.js` is regenerated as `module.exports = require('./lib/decision')`
  so the `mambascript/decision` entry can never drift again.
- `engines.node` is `>=18`.

### Fixed

- Type errors were silently dropped (`has_errors` always returned false).
- Generated symbols at the top level of bare programs (for example `cache$`
  from destructuring) were never declared.
- MambaView's `'#id.class'` shorthand threw inside compiled templates (it used a
  compiler helper that the stringified template could not see).
- stdlib: `_.flatten`, `_.range`, `_.template` and `_.bind` were broken in the
  port.
- The option parser could not consume a flag's argument (`-o FILE` was treated
  as a positional).
- `--no-<flag>` is understood by both CLIs.

### Removed

- `--minify` (esmangle), `--nodejs`, `--svelte`/`--typed2cs` placeholders and
  the `--watch` stub from `mambascript`.
- The `coffeescript` package and the `--self` switch: `.coffee` files now compile
  through MambaScript itself.
- Dead files: root `build.js`, root `mamba`, `msast.js`, `lib/esm.js`,
  `lib/module-esm.js`, `lib/processor-esm.js`, `lib/prodParser.js`,
  `lib/pegjs-mamba-plugin.js`, `bin/updateImports`, `utils/gulpfile.js`,
  `utils/gulp-mamba.js`, `utils/msast.*`, `utils/kocky.cr`, `examples/compiled/`,
  the Makefile bootstrap.

### Breaking

- New reserved words: `waitForIt`, `waitForAll`, `panic`, `attempt`, `onFail`,
  `regardless`, `otherwise`, `keepGoing`, `bail`, `consider`, `exists`,
  `orElse`, `aint`, `nothing`, `missing`, `has`, `grab`, `share`, `make`.
  Rename any variable using one of them. (`from` stays usable; it is only a
  keyword after `grab`.)
- `complain` and `_` are now built-ins; a program that assigns them keeps its own
  value and gets no injection.
- Type warnings now actually print (to stderr). Use `--no-typecheck` or
  `MAMBA_TYPECHECK=off` to silence them.
- The `present` declaration is a real statement, so compact/minified output has
  it too.
- `MambaScript.parse` rethrows `TypeError` objects instead of bare strings;
  `typeCheck: 'error'` is required to make them throw at all.

Unchanged for existing projects: `require('mambascript').register()`,
`{MambaView} = require 'mambascript'`, `Decision = require 'mambascript/decision'`
and `Decision(React).$`.

## 0.5.5

Last release of the 0.x line: CoffeeScript 2.5 dependency, `blueprint`,
`forEvery`, `also`, `thanos`, `areYouA`, MambaView and Decision, type checker
present but inert.
