# Changelog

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
