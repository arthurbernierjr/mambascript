# Vendored libraries

MambaScript 2.0 has **zero npm runtime dependencies**. The third-party code it needs at
run time lives here as plain JavaScript, pinned to the exact versions the project already
used (from the 0.5.x `package-lock.json`) and then maintained in-house. `tools/pegjs/` is
the parser generator (build time only, never required at run time).

`node scripts/vendor.js --verify` checks this table against the tree; `--fetch` also
re-downloads the originals and diffs them against `patches/`.

| Directory | Package | Version | Integrity (lockfile) | Source | Licence |
|---|---|---|---|---|---|
| `vendor/escodegen` | escodegen | 0.0.28 | `sha1-Dk/xcV8yh3XWyrUaxEpAbNer/9M=` | https://registry.npmjs.org/escodegen/-/escodegen-0.0.28.tgz | BSD-2-Clause |
| `vendor/estraverse` | estraverse | 1.3.2 | `sha1-N8K4k+8T1yPydth41g2FNRUqbEI=` | https://registry.npmjs.org/estraverse/-/estraverse-1.3.2.tgz | BSD-2-Clause |
| `vendor/source-map` | source-map | 0.1.11 | `sha1-Lu8v1lp0wXmICuXuaXXZnOIet7Q=` | https://registry.npmjs.org/source-map/-/source-map-0.1.11.tgz | BSD-3-Clause |
| `vendor/mambacodegen` | mambacodegen | 0.1.1 | `sha512-Z8J+VxgZh5NbDWLCoRuuDjfih+mt0yS7fhYLcqF3zXihe2CrZEEIO3kmwOhvwCXBZaURkxVdqt+qMk1gOmyoqA==` | https://registry.npmjs.org/mambacodegen/-/mambacodegen-0.1.1.tgz | BSD-3-Clause |
| `tools/pegjs` | pegjs | 0.7.0 (commit `bea6b1fde74c8aebf802f9bcc3380c65b241e1b7`) | git commit | https://codeload.github.com/pegjs/pegjs/tar.gz/bea6b1fde74c8aebf802f9bcc3380c65b241e1b7 | MIT |

pegjs now only generates the fallback parser (`lib/parser.js`, selected with `--parser peg`); the default parser is hand-written in `src/`. pegjs must stay on that exact commit: the grammar uses `$()`/`text()` (not in npm 0.7.0)
and the 5-argument `SyntaxError` constructor (changed in 0.8.0).

## In-house patches (`patches/<name>.diff`, pristine → vendored)

- **escodegen**: `require('estraverse')` / `require('source-map')` made relative to this
  directory. Native exponentiation groups unary bases and nested powers correctly.
  `AwaitExpression` added to `Syntax`/`Precedence` and printed as `await x`;
  `FunctionExpression`, `FunctionDeclaration` and method properties print `async ` when
  `node.async` is true; the esprima-based `options.parse` re-parsing path is removed;
  `exports.version` is a literal instead of reading `package.json`; an expression
  statement that starts with `async function` is parenthesised like one that starts
  with `function` (top-level `waitForIt` wraps the program in an async IIFE).
- **estraverse**: The CommonJS build walks await expressions, for-of loops, imports,
  exports, BigInt literals and template literals using the corresponding visitor keys.
- **source-map**: the `amdefine` wrapper removed from every `lib/source-map/*.js`
  (its only dependency); API unchanged, `SourceMapConsumer` stays synchronous.
- **mambacodegen**: unchanged. It cannot print the 2.0 `AwaitOp` node.
- **pegjs** (`bin/pegjs`): `util.puts`/`util.error` replaced with `console.log`/`console.error`
  (removed from modern Node). The code generator has one optional template hook.
  `scripts/peg-parser.mamba` uses it to omit impossible failure paths in sequences,
  retain the grammar's position lookup and keep diagnostic escaping in scope.
  The vendored manifest omits upstream's test command and development dependencies.
  MambaScript runs its own parity tests against the generated parser.

Only the files MambaScript needs were copied (no tests, build files or package manifests
except pegjs's `package.json`, kept for its version string).
