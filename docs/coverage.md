# Coverage matrix

One row per language feature: where it is documented (a heading of `docs/reference.md`), which spec
files prove it (both parsers), and the example program. `node scripts/coverage-matrix.js` (part of
`npm run build`) fails when a row names a missing heading, spec or example, when a `tdd/lang` suite
is in no row, or when a reference heading is in no row: a feature cannot land without its test and its
page. The Course / Book / YDKJS column names the corpora under `tdd/course`, `tdd/book`, `tdd/ydkjs`
that exercise the feature; the site (mambascript.org) extends this table with its pages and sessions.

Tiers: **Basics** (super readable, learn first), **Hard Parts** (what a sentence has to slow down
for), **Fancy** (powerful, harder to read: comment it), **Reference** (tooling and tables).

| Feature | Tier | Reference | Specs | Example | Course / Book / YDKJS |
|---|---|---|---|---|---|
| Program shape: indentation, lines, chains, `;` | Basics | Indentation and lines | tdd/lang/indentation.spec.mamba, tdd/parser/lexer.spec.mamba | examples/basics.mamba | book 02 |
| Comments, backtick JavaScript, macros | Fancy | Comments, embedded JavaScript and macros | tdd/lang/comments-embedded-js-macros.spec.mamba | examples/basics.mamba | book 02 |
| `blueprint` | Basics | `blueprint` → `class` | tdd/lang/classes.spec.mamba, tdd/classes/test.spec.mamba | examples/classes.mamba | course classes-this, trees-bst; book 08; ydkjs this-objects |
| `inheritsFrom`, `super` | Basics | `inheritsFrom` → `extends`, `super` | tdd/lang/classes.spec.mamba | examples/classes.mamba | course classes-this; book 08 |
| `make` | Basics | `make` → `new` | tdd/lang/classes.spec.mamba, tdd/lang/operators.spec.mamba | examples/classes.mamba | course classes-this |
| `@` and `this` | Hard Parts | `@` → `this` | tdd/lang/classes.spec.mamba, tdd/lang/scope.spec.mamba, tdd/lang/functions.spec.mamba | examples/classes.mamba | ydkjs this-objects; course classes-this |
| `struct`, `implements` | Basics | `implements`, `struct` | tdd/lang/types.spec.mamba, tdd/typecheck/test.spec.mamba | examples/struct.mamba | |
| `module` namespaces | Fancy | `module` → namespace | tdd/legacy/module.spec.mamba | examples/ks.mamba | |
| `forEvery … in` | Basics | `forEvery … in` → `for` over an array | tdd/lang/comprehensions-ranges-slices.spec.mamba, tdd/lang/control-flow.spec.mamba | examples/basics.mamba | course arrays; book 02 |
| `forEvery … of`, `own` | Basics | `forEvery … of` → `for … in` over keys | tdd/lang/comprehensions-ranges-slices.spec.mamba | examples/basics.mamba | course objects-destructuring |
| `by` steps, descending ranges | Basics | `by` → step | tdd/lang/comprehensions-ranges-slices.spec.mamba, tdd/legacy/comprehensions.spec.mamba | examples/basics.mamba | course arrays, sorting |
| `when` loop filter | Basics | `when` as a loop filter | tdd/lang/comprehensions-ranges-slices.spec.mamba | examples/basics.mamba | |
| `while`, `until`, `loop` | Basics | `until` → `while (!…)`, `loop` → `while (true)` | tdd/lang/control-flow.spec.mamba | examples/basics.mamba | course linked-lists, two-pointers |
| `keepGoing`, `bail` | Basics | `keepGoing` → `continue`, `bail` → `break` | tdd/lang/control-flow.spec.mamba | examples/basics.mamba | course arrays |
| Labeled loops | Fancy | Labeled loops | tdd/lang/labeled-loops.spec.mamba, tdd/lang/control-flow.spec.mamba | examples/labeled-loops.mamba | course matrices, graphs |
| `do` | Fancy | `do` → call immediately | tdd/lang/functions.spec.mamba, tdd/lang/scope.spec.mamba | examples/function.mamba | ydkjs scope-closures |
| Comprehensions | Fancy | Comprehensions | tdd/lang/comprehensions-ranges-slices.spec.mamba | examples/basics.mamba | course arrays; book 06 |
| `if` / `then` / `otherwise`, postfix forms | Basics | `if` / `then` / `otherwise` (`else`) | tdd/lang/control-flow.spec.mamba | examples/keywords.mamba | book 02 |
| `unless` | Basics | `unless` → `if (!…)` | tdd/lang/control-flow.spec.mamba | examples/keywords.mamba | |
| `consider` / `when` / `otherwise` | Basics | `consider` → `switch`, `when` → `case`, `otherwise` → `default` | tdd/lang/control-flow.spec.mamba | examples/keywords.mamba | |
| Operators and word aliases, chained comparisons, `in`/`of`/`has` | Basics | Operators | tdd/lang/operators.spec.mamba, tdd/parser/tables.spec.mamba | examples/keywords.mamba | ydkjs types-grammar; course equality-coercion-gotchas |
| Values: `yes`/`no`/`on`/`off`, `nothing`/`missing` | Basics | Values | tdd/lang/numbers-and-booleans.spec.mamba, tdd/booleans/test.spec.mamba | examples/keywords.mamba | ydkjs types-grammar |
| Numbers, BigInt, separators | Basics | Numbers | tdd/lang/numbers.spec.mamba, tdd/lang/numbers-and-booleans.spec.mamba | examples/numbers.mamba | course numbers-math |
| Strings, heredocs, regexes, ranges, slices | Basics | Strings, ranges and regular expressions | tdd/lang/strings.spec.mamba, tdd/lang/comprehensions-ranges-slices.spec.mamba, tdd/legacy/regexps.spec.mamba | examples/basics.mamba | course strings, regex; book 09 |
| Destructuring defaults | Basics | Destructuring defaults | tdd/lang/destructuring-defaults.spec.mamba, tdd/lang/assignment.spec.mamba | examples/destructuring-defaults.mamba | course objects-destructuring; ydkjs es6-beyond |
| Object rest and spread | Basics | Object rest and spread | tdd/lang/object-rest-spread.spec.mamba, tdd/lang/assignment.spec.mamba, tdd/lang/objects-and-arrays.spec.mamba | examples/object-rest-spread.mamba | course objects-destructuring |
| Tagged templates | Fancy | Tagged templates | tdd/lang/tagged-templates.spec.mamba | examples/tagged-templates.mamba | ydkjs es6-beyond |
| Computed keys | Fancy | Computed keys | tdd/lang/computed-keys.spec.mamba, tdd/lang/objects-and-arrays.spec.mamba | examples/basics.mamba | course hash-maps |
| Assignment and destructuring | Basics | Values | tdd/lang/assignment.spec.mamba, tdd/assignments/test.spec.mamba | examples/basics.mamba | course objects-destructuring |
| Objects and arrays | Basics | Values | tdd/lang/objects-and-arrays.spec.mamba, tdd/arrays/test.spec.mamba | examples/basics.mamba | course arrays, map-set |
| Functions: literals, implicit calls, splats, defaults, `=>` | Basics | Program structure | tdd/lang/functions.spec.mamba, tdd/legacy/functions.spec.mamba | examples/function.mamba | book 03; ydkjs scope-closures |
| Scope and closures | Hard Parts | Program structure | tdd/lang/scope.spec.mamba, tdd/legacy/scope.spec.mamba | examples/function.mamba | ydkjs scope-closures; course closures-scope-hoisting |
| `x?`, `exists` | Basics | `x?`, `x exists` | tdd/lang/existence-and-soaks.spec.mamba | examples/existential.mamba | |
| `a ? b`, `orElse` | Basics | `a ? b`, `a orElse b` → existential default | tdd/lang/existence-and-soaks.spec.mamba, tdd/lang/operators.spec.mamba | examples/existential.mamba | |
| Soaks `?.` `?[]` `?()` | Fancy | `a?.b`, `a?[i]`, `a?()` → soak | tdd/lang/existence-and-soaks.spec.mamba | examples/existential.mamba | |
| `?=` | Basics | `a ?= b` → assign when null | tdd/lang/existence-and-soaks.spec.mamba, tdd/lang/assignment.spec.mamba | examples/existential.mamba | |
| Generators, `yield`, `for … from` | Hard Parts | Generators | tdd/lang/generators.spec.mamba | examples/generators.mamba | course errors-generators-misc; ydkjs async |
| `waitForIt` | Basics | `waitForIt` → `await` | tdd/lang/async.spec.mamba, tdd/waitForIt/test.spec.mamba | examples/async.mamba | course async-promises; ydkjs async |
| `waitForAll` | Basics | `waitForAll` → `await Promise.all` | tdd/lang/async.spec.mamba | examples/async.mamba | course async-promises |
| `attempt` / `onFail` / `regardless` | Basics | `attempt` / `onFail` / `regardless` → `try` / `catch` / `finally` | tdd/lang/exceptions.spec.mamba | examples/errors.mamba | book 05 |
| `panic` | Basics | `panic` → `throw` | tdd/lang/exceptions.spec.mamba | examples/errors.mamba | book 05 |
| `present`, `complain` | Basics | `present` → `console.log`, `complain` → `console.warn` | tdd/keywords/test.spec.mamba, tdd/lang/cli.spec.mamba | examples/basics.mamba | book 01 |
| Error messages and codes | Reference | Error messages | tdd/lang/error-messages.spec.mamba, tdd/errors/errors.spec.mamba | examples/basics.mamba | |
| Modules: `grab`, `share`, ESM and CommonJS, `import()` | Basics | Modules | tdd/lang/modules.spec.mamba | examples/modules.mamba | book 10; ydkjs es6-beyond |
| Type annotations, structs, generics | Hard Parts | Grammar | tdd/lang/types.spec.mamba, tdd/typecheck/test.spec.mamba, tdd/legacy/type-checker.spec.mamba | examples/generics.mamba | |
| Type-check modes | Reference | Modes | tdd/lang/types.spec.mamba, tdd/lang/cli.spec.mamba | examples/nullable.mamba | |
| Standard library `_` | Reference | Standard library | tdd/stdlib/test.spec.mamba | examples/stdlib.mamba | |
| MambaView | Reference | MambaView | tdd/mambaview/test.spec.mamba | examples/mambaview.mamba | |
| Decision | Reference | Decision | tdd/decision/test.spec.mamba | examples/decision.mamba | |
| Compiler API | Reference | API | tdd/compiler/regressions.spec.mamba, tdd/parser/parse.spec.mamba | examples/basics.mamba | |
| Two parsers, parity | Reference | Parsers | tdd/parser/parity.spec.mamba, tdd/parser/positions.spec.mamba | examples/basics.mamba | |
| `mamba` command | Reference | `mamba` | tdd/lang/cli.spec.mamba | examples/basics.mamba | |
| `mambascript` command | Reference | `mambascript` | tdd/lang/cli.spec.mamba | examples/basics.mamba | |
| Environment variables | Reference | Environment variables | tdd/lang/cli.spec.mamba, tdd/lang/types.spec.mamba | examples/basics.mamba | |
| Reserved words | Reference | Reserved words | tdd/parser/tables.spec.mamba, tdd/lang/assignment.spec.mamba | examples/keywords.mamba | |
| Golden JavaScript baselines | Reference | Program structure | tdd/golden/golden.spec.mamba | examples/basics.mamba | |
