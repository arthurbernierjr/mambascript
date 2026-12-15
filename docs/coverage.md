# Coverage matrix

One row per language feature: where it is documented (a heading of `docs/reference.md`), which spec
files prove it (both parsers), and the example program. `node scripts/coverage-matrix.js` (part of
`npm run build`) fails when a row names a missing heading, spec or example, when a `tdd/lang` suite
is in no row, or when a reference heading is in no row: a feature cannot land without its test and its
page. The Course / Book / YDKJS column names the corpora under `tdd/course`, `tdd/book`, `tdd/ydkjs`
that exercise the feature; the site (mambascript.org) extends this table with its pages and sessions.

`npm run coverage:runtime` requires 100% lines, statements, functions and branches
for the runtime, including the default parser and lexer. The generated PEG fallback
(`lib/parser.js`) is the sole exception. While it ships, run `npm run parity`
and `npm run build:check` to compare parser results and generated JavaScript.

The runtime check compiles test files with a separate copy of the compiler to
keep test setup out of V8's measurements. Set `MAMBA_APP_SOURCES` to a list of
application source directories separated by the platform's path delimiter to
include them in the comparison. Each directory must contain compilable MambaScript.
For example, run `MAMBA_APP_SOURCES=examples npm run coverage:runtime` on Unix.

Tiers: **Basics** (super readable, learn first), **Hard Parts** (what a sentence has to slow down
for), **Fancy** (powerful, harder to read: comment it), **Reference** (tooling and tables).

| Feature | Tier | Reference | Specs | Example | Course / Book / YDKJS |
|---|---|---|---|---|---|
| Program shape: indentation, lines, chains, `;` | Basics | Indentation and lines | tdd/lang/indentation.spec.mamba, tdd/parser/lexer.spec.mamba | examples/basics.mamba | book 02-BasicCoffeeScript |
| Comments, backtick JavaScript, macros | Fancy | Comments, embedded JavaScript and macros | tdd/lang/comments-embedded-js-macros.spec.mamba | examples/basics.mamba | book 02-BasicCoffeeScript |
| `blueprint` | Basics | `blueprint` → `class` | tdd/lang/classes.spec.mamba, tdd/classes/test.spec.mamba | examples/classes.mamba | course javascript-classes-this, algorithms-trees-bst; book 08-ObjectOrientation; ydkjs this-objects |
| `inheritsFrom`, `super` | Basics | `inheritsFrom` → `extends`, `super` | tdd/lang/classes.spec.mamba | examples/classes.mamba | course javascript-classes-this; book 08-ObjectOrientation |
| `make` | Basics | `make` → `new` | tdd/lang/classes.spec.mamba, tdd/lang/operators.spec.mamba | examples/classes.mamba | course javascript-classes-this |
| `@` and `this` | Hard Parts | `@` → `this` | tdd/lang/classes.spec.mamba, tdd/lang/scope.spec.mamba, tdd/lang/functions.spec.mamba | examples/classes.mamba | ydkjs this-objects; course javascript-classes-this |
| `struct`, `implements` | Basics | `implements`, `struct` | tdd/lang/types.spec.mamba, tdd/lang/walker-contracts.spec.mamba, tdd/typecheck/test.spec.mamba | examples/struct.mamba | |
| `module` namespaces | Fancy | `module` → namespace | tdd/legacy/module.spec.mamba | examples/ks.mamba | |
| `forEvery … in` | Basics | `forEvery … in` → `for` over an array | tdd/lang/comprehensions-ranges-slices.spec.mamba, tdd/lang/control-flow.spec.mamba | examples/basics.mamba | course javascript-arrays, algorithms-arrays; book 02-BasicCoffeeScript |
| `forEvery … of`, `own` | Basics | `forEvery … of` → `for … in` over keys | tdd/lang/comprehensions-ranges-slices.spec.mamba | examples/basics.mamba | course javascript-objects-destructuring |
| `by` steps, descending ranges | Basics | `by` → step | tdd/lang/comprehensions-ranges-slices.spec.mamba, tdd/legacy/comprehensions.spec.mamba | examples/basics.mamba | course javascript-arrays, algorithms-sorting, algorithms-dynamic-programming |
| `when` loop filter | Basics | `when` as a loop filter | tdd/lang/comprehensions-ranges-slices.spec.mamba | examples/basics.mamba | |
| `while`, `until`, `loop` | Basics | `until` → `while (!…)`, `loop` → `while (true)` | tdd/lang/control-flow.spec.mamba | examples/basics.mamba | course algorithms-linked-lists, algorithms-two-pointers |
| `keepGoing`, `bail` | Basics | `keepGoing` → `continue`, `bail` → `break` | tdd/lang/control-flow.spec.mamba | examples/basics.mamba | course javascript-arrays |
| Labeled loops | Fancy | Labeled loops | tdd/lang/labeled-loops.spec.mamba, tdd/lang/control-flow.spec.mamba | examples/labeled-loops.mamba | course algorithms-matrices, algorithms-graphs, algorithms-backtracking |
| `do` | Fancy | `do` → call immediately | tdd/lang/functions.spec.mamba, tdd/lang/scope.spec.mamba | examples/function.mamba | ydkjs scope-closures |
| Comprehensions | Fancy | Comprehensions | tdd/lang/comprehensions-ranges-slices.spec.mamba | examples/basics.mamba | course javascript-arrays; book 06-FunctionalProgramming |
| `if` / `then` / `otherwise`, postfix forms | Basics | `if` / `then` / `otherwise` (`else`) | tdd/lang/control-flow.spec.mamba | examples/keywords.mamba | book 02-BasicCoffeeScript |
| `unless` | Basics | `unless` → `if (!…)` | tdd/lang/control-flow.spec.mamba | examples/keywords.mamba | |
| `consider` / `when` / `otherwise` | Basics | `consider` → `switch`, `when` → `case`, `otherwise` → `default` | tdd/lang/control-flow.spec.mamba | examples/keywords.mamba | |
| Operators and word aliases, chained comparisons, `in`/`of`/`has` | Basics | Operators | tdd/lang/operators.spec.mamba, tdd/parser/tables.spec.mamba | examples/keywords.mamba | ydkjs types-grammar; course javascript-equality-coercion-gotchas |
| Values: `yes`/`no`/`on`/`off`, `nothing`/`missing` | Basics | Values | tdd/lang/numbers-and-booleans.spec.mamba, tdd/booleans/test.spec.mamba | examples/keywords.mamba | ydkjs types-grammar |
| Numbers, BigInt, separators | Basics | Numbers | tdd/lang/numbers.spec.mamba, tdd/lang/numbers-and-booleans.spec.mamba | examples/numbers.mamba | course javascript-numbers-math |
| Strings, heredocs, regexes, ranges, slices | Basics | Strings, ranges and regular expressions | tdd/lang/strings.spec.mamba, tdd/lang/comprehensions-ranges-slices.spec.mamba, tdd/legacy/regexps.spec.mamba | examples/basics.mamba | course javascript-strings, javascript-regex, algorithms-strings; book 09-RegularExpressions |
| Destructuring defaults | Basics | Destructuring defaults | tdd/lang/destructuring-defaults.spec.mamba, tdd/lang/assignment.spec.mamba | examples/destructuring-defaults.mamba | course javascript-objects-destructuring; ydkjs es6-beyond |
| Object rest and spread | Basics | Object rest and spread | tdd/lang/object-rest-spread.spec.mamba, tdd/lang/assignment.spec.mamba, tdd/lang/objects-and-arrays.spec.mamba | examples/object-rest-spread.mamba | course javascript-objects-destructuring |
| Tagged templates | Fancy | Tagged templates | tdd/lang/tagged-templates.spec.mamba | examples/tagged-templates.mamba | ydkjs es6-beyond |
| Computed keys | Fancy | Computed keys | tdd/lang/computed-keys.spec.mamba, tdd/lang/objects-and-arrays.spec.mamba | examples/basics.mamba | course algorithms-hash-maps, algorithms-tries |
| Assignment and destructuring | Basics | Values | tdd/lang/assignment.spec.mamba, tdd/assignments/test.spec.mamba | examples/basics.mamba | course javascript-objects-destructuring |
| Objects and arrays | Basics | Values | tdd/lang/objects-and-arrays.spec.mamba, tdd/arrays/test.spec.mamba | examples/basics.mamba | course javascript-arrays, javascript-map-set, algorithms-stacks-queues, algorithms-heaps |
| Functions: literals, implicit calls, splats, defaults, `=>` | Basics | Program structure | tdd/lang/functions.spec.mamba, tdd/legacy/functions.spec.mamba | examples/function.mamba | book 03-Functions; ydkjs scope-closures; course javascript-closures-scope-hoisting |
| Scope and closures | Hard Parts | Program structure | tdd/lang/scope.spec.mamba, tdd/legacy/scope.spec.mamba | examples/function.mamba | ydkjs scope-closures; course javascript-closures-scope-hoisting |
| `x?`, `exists` | Basics | `x?`, `x exists` | tdd/lang/existence-and-soaks.spec.mamba | examples/existential.mamba | |
| `a ? b`, `orElse` | Basics | `a ? b`, `a orElse b` → existential default | tdd/lang/existence-and-soaks.spec.mamba, tdd/lang/operators.spec.mamba | examples/existential.mamba | |
| Soaks `?.` `?[]` `?()` | Fancy | `a?.b`, `a?[i]`, `a?()` → soak | tdd/lang/existence-and-soaks.spec.mamba, tdd/lang/patch-correctness.spec.mamba | examples/existential.mamba | |
| `?=` | Basics | `a ?= b` → assign when null | tdd/lang/existence-and-soaks.spec.mamba, tdd/lang/assignment.spec.mamba | examples/existential.mamba | |
| Generators, `yield`, `for … from` | Hard Parts | Generators | tdd/lang/generators.spec.mamba | examples/generators.mamba | course javascript-errors-generators-misc; ydkjs async |
| `waitForIt` | Basics | `waitForIt` → `await` | tdd/lang/async.spec.mamba, tdd/lang/interactions.spec.mamba, tdd/waitForIt/test.spec.mamba | examples/async.mamba | course javascript-async-promises; ydkjs async |
| `waitForAll` | Basics | `waitForAll` → `await Promise.all` | tdd/lang/async.spec.mamba | examples/async.mamba | course javascript-async-promises |
| `attempt` / `onFail` / `regardless` | Basics | `attempt` / `onFail` / `regardless` → `try` / `catch` / `finally` | tdd/lang/exceptions.spec.mamba | examples/errors.mamba | book 05-ErrorHandling; course javascript-errors-generators-misc |
| `panic` | Basics | `panic` → `throw` | tdd/lang/exceptions.spec.mamba | examples/errors.mamba | book 05-ErrorHandling; course javascript-errors-generators-misc |
| `present`, `complain` | Basics | `present` → `console.log`, `complain` → `console.warn` | tdd/keywords/test.spec.mamba, tdd/lang/cli.spec.mamba | examples/basics.mamba | book 01-Introduction |
| Error messages and codes | Reference | Error messages | tdd/lang/error-messages.spec.mamba, tdd/errors/errors.spec.mamba | examples/basics.mamba | |
| Modules: `grab`, `share`, ESM and CommonJS, `import()` | Basics | Modules | tdd/lang/modules.spec.mamba, tdd/lang/node-runtime.spec.mamba | examples/modules.mamba | book 10-Modularity; ydkjs es6-beyond |
| Type annotations, structs, generics | Hard Parts | Grammar | tdd/lang/types.spec.mamba, tdd/lang/annotation-contracts.spec.mamba, tdd/lang/walker-contracts.spec.mamba, tdd/typecheck/test.spec.mamba, tdd/legacy/type-checker.spec.mamba, tdd/lang/graph.spec.mamba | examples/generics.mamba | |
| Type-check modes | Reference | Modes | tdd/lang/types.spec.mamba, tdd/lang/cli.spec.mamba | examples/nullable.mamba | |
| Standard library `_` | Reference | Standard library | tdd/stdlib/test.spec.mamba, tdd/lang/collection-contracts.spec.mamba | examples/stdlib.mamba | |
| MambaView | Reference | MambaView | tdd/mambaview/test.spec.mamba, tdd/mambaview/rendering.spec.mamba | examples/mambaview.mamba | |
| Decision | Reference | Decision | tdd/decision/test.spec.mamba, tdd/lang/graph.spec.mamba | examples/decision.mamba | |
| Compiler API | Reference | API | tdd/compiler/regressions.spec.mamba, tdd/parser/parse.spec.mamba, tdd/lang/graph.spec.mamba, tdd/lang/host-boundaries.spec.mamba | examples/basics.mamba | |
| Incremental compiler | Reference | Incremental projects | tdd/project.spec.mamba | examples/incremental.mamba | |
| Two parsers, parity | Reference | Parsers | tdd/parser/parity.spec.mamba, tdd/parser/positions.spec.mamba, tdd/parser/editing.spec.mamba, tdd/parser/generated.spec.mamba | examples/basics.mamba | |
| `mamba` command | Reference | `mamba` | tdd/lang/cli.spec.mamba, tdd/lang/entrypoints.spec.mamba, tdd/lang/runtime-boundaries.spec.mamba | examples/basics.mamba | |
| `mambascript` command | Reference | `mambascript` | tdd/lang/cli.spec.mamba, tdd/lang/entrypoints.spec.mamba, tdd/lang/runtime-boundaries.spec.mamba | examples/basics.mamba | |
| Environment variables | Reference | Environment variables | tdd/lang/cli.spec.mamba, tdd/lang/types.spec.mamba | examples/basics.mamba | |
| Reserved words | Reference | Reserved words | tdd/parser/tables.spec.mamba, tdd/lang/assignment.spec.mamba | examples/keywords.mamba | |
| Golden JavaScript baselines | Reference | Program structure | tdd/golden/golden.spec.mamba | examples/basics.mamba | |
