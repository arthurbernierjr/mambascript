# MambaScript 2.0 code and teaching QA checklist

Status: APPROVED — adversarial audit and corrections authorized December 6, 2026.

Purpose: examples must teach MambaScript 2.0, behave as described and work in their stated environment. Successful compilation alone does not establish any of these.

Author's governing requirement: MambaScript's human-readable vocabulary and builtin functions are the point of the language. Recommended version 2 examples must use them wherever they express the intended operation. JavaScript-compatible spellings are not an equally acceptable house style merely because the compiler accepts them. A missed available MambaScript replacement is a QA finding.

## Sources and precedence

Read for this draft: all Smooth MambaScript chapters and appendices in `book/src/`; the MambaScript 2.0 Language Guide; `docs/reference.md`; relevant sections of `docs/features.md`; `examples/keywords.mamba`; `examples/stdlib.mamba`; the site's standard-library page and style guide; the repository's MambaScript skill. Checked builtin loading in `src/compiler.mamba`, REPL behavior in `src/repl.mamba`, and actual helper implementations in `src/underscore.mamba` against the shipped runtime.

The book and guide explain the language's intent. Current compiler/runtime behavior determines whether a claim works today. Conflicts become documented findings to resolve, not silent reasons to bless an example or to change the language. The book itself contains compatibility forms and teaching counterexamples; copying from it is not automatic approval.

The author identifies the published [docs](https://mambascript.org/docs) as the version 1 baseline. Read on December 6, 2026: they demonstrate typed functions, `present`, `unless`, conditional expressions and filtered single-line `forEvery` loops, while also using older spellings such as `else`, `switch`, `class`, `new` and `null`. Preserve the teaching intent and upgrade examples to the local version 2 vocabulary and behavior. Absence of a version 2 keyword from that page is not a reason to omit it from the course.

## Scope and review record

- [ ] **Q01 — Inventory every source.** Start with all 79 course lessons, including inline snippets, exercises, answers, cumulative project files, live stages and terminal commands. Continue through documentation, book chapters, homepage examples, playground, starter templates, example applications and authored MambaScript tooling across the workspace. Inspect generated pages and downloadable artifacts against their sources.
- [ ] **Q02 — Classify before changing.** Distinguish recommended MambaScript, generated JavaScript, other languages, compatibility examples, deliberate failures, compiler bootstrap code and third-party code. Keep intentional cases with a specific explanation; do not bulk-replace text inside strings, regexes, HTML, external API fields or generated files. Update generated output through its source. Preserve attribution and compatibility fixtures.
- [ ] **Q03 — Record evidence per file/example.** Track source location, applicable rule IDs, findings, corrections, runtime/target, verification and any justified exception. Status is pass, needs correction, intentional exception or not yet verified. Unexecuted examples are never reported as runtime-verified.

## Builtins, names and standard library

- [ ] **Q04 — Protect `_` everywhere.** Never use the standalone identifier `_` as a discard, parameter, loop binding, catch binding, destructured name or unrelated import/assignment in recommended examples. It is the standard-library namespace. This is an authoring rule, not a claim that `_` is a reserved keyword. An explicit import of the actual standard library is legitimate. Names such as `unusedItem` and `_privateField`, and numeric separators such as `1_000`, are distinct.
- [ ] **Q05 — Protect `present` and `complain`.** Do not shadow or reassign these builtin names. Ordinary output uses `present`; warnings use `complain`. Verify their bindings in workers, browser stages and template execution. Do not replace specialized logging APIs where their behavior is required.
- [ ] **Q06 — Explain the runtime boundary.** In compiled MambaScript, free use of `_` causes a module binding to be inserted; it is not a global. In the interactive REPL, `_` is the last result and `stdlib` is the library. Browser bundles, isolated workers, embedded JavaScript and dynamically created functions must have their required dependencies available. Book prelude helpers are not universal language builtins.
- [ ] **Q07 — Teach and use the bundled library.** Prefer Underscore standard-library helpers for data-structure manipulation over equivalent hand-written loops or native-method pipelines. Use available builtin helpers such as `_.pluck`, `_.groupBy`, `_.countBy`, `_.indexBy`, `_.sortBy`, `_.uniq`, `_.cloneDeep`, `_.isEqual`, `_.memoize`, `_.once` and `_.compose` when they directly and clearly express the intended operation. Verify each chosen helper exists in the shipped version and preserves the required behavior. Do not default to JavaScript workarounds or reinvent a helper without a teaching reason. Retain a manual implementation when implementing that algorithm is the lesson, and show the library alternative at the appropriate point. Native array methods remain appropriate when they are the subject being taught or offer the required distinct behavior; review that choice explicitly.
- [ ] **Q08 — Verify signatures and callbacks.** Check collection-first argument order, reducer accumulator and seed, callback arguments, result shape and aliases. Do not assume modern Underscore/Lodash signatures. Property strings work for `groupBy`, `indexBy` and `countBy`; `sortBy`, `max` and `min` require suitable function callbacks when selecting by a property. Chaining uses `_(items).chain()...value()`; do not invent `_.chain`.
- [ ] **Q09 — Verify mutation and edge cases.** Test empty collections, missing values, duplicates, falsy values and unmatched searches as relevant. `_.extend` and `_.defaults` mutate their target; wrapped array mutators also mutate. Callbacks can mutate referenced values. Distinguish shallow copying, supported deep-copy behavior and equality. Do not promise that `cloneDeep` safely clones every host object. In this runtime `_.last` has no count option and `_.flatten` has no shallow option. Check helper-specific behavior instead of making blanket claims.

For the reported example, the proposed forms are:

```mamba
# When the lesson needs only the third item:
thirdItem = loot[2]

# When the lesson is demonstrating destructuring:
[unusedFirst, unusedSecond, thirdItem] = loot
```

Do not replace discarded names with JavaScript array holes: `[ , , thirdItem]` is not supported here.

## Vocabulary and expression style

- [ ] **Q10 — Require the version 2 sentence vocabulary.** Review every construct against both tables below. Use the MambaScript replacement in recommended code, even when the older JavaScript/CoffeeScript spelling compiles. Prefer `isnt` for inequality throughout recommended code. Teach `aint` explicitly as an equivalent version 2 alias, with an example, without making it the default spelling. Use accepted word aliases such as `also`/`and` consistently. Compatibility comparisons and deliberate failures must be labeled and recorded as exceptions, not mixed into recommended examples.

| Older/JavaScript spelling or idiom | Required version 2 form for the same operation |
|---|---|
| `console.log`, `console.warn` | `present`, `complain` |
| `class`, `extends`, `new`, `instanceof`, `this` | `blueprint`, `inheritsFrom`, `make`, `areYouA`, `@` |
| `for`, `break`, `continue` | `forEvery`, `bail`, `keepGoing` |
| `switch`, `case`, `else` / default branch | `consider`, `when`, `otherwise` |
| `try`, `catch`, `finally`, `throw` | `attempt`, `onFail`, `regardless`, `panic` |
| `await`, async function boilerplate | `waitForIt`; async behavior inferred from the body |
| awaiting `Promise.all` | `waitForAll` |
| static `require` / `import`, `module.exports` / `export` | `grab`, `share` |
| `delete` | `thanos` |
| `true`, `false`, `null`, `undefined` | `yes`, `no`, `nothing`, `missing` |
| symbolic equality/inequality and logical operators | `is`, `isnt`, `also` / `and`, `or`, `not` |
| simple negated conditional | `unless` |
| null/undefined existence and fallback boilerplate | `exists`, `orElse` |

Apply these mappings to language operations, not matching text indiscriminately. Shared language words such as `if`, `while`, `return`, `super` and `yield` remain valid where MambaScript uses them. Dynamic `import()` and specialized APIs without an equivalent retain their real spelling. External property names and generated JavaScript follow Q02/Q11.

| Purpose | Preferred MambaScript forms |
|---|---|
| Output | `present`, `complain` |
| Values | `yes` / `no`, `nothing` / `missing`; `on` / `off` when describing a switch |
| Logic and equality | `also` / `and`, `or`, `not`, `is`, `isnt` (preferred); teach `aint` as an alias |
| Existence and fallback | `exists`, `orElse`; teach `x?`, `x ?= value`, `obj?.key`, `obj?[key]`, `fn?()` explicitly where needed |
| Conditions | `if`, `unless`, `then`, `otherwise` |
| Case selection | `consider`, `when`, `otherwise` |
| Iteration | `forEvery`, `in`, `of`, `own`, `from`, `by`, `when`, `while`, `until`, `loop` |
| Loop control | `keepGoing`, `bail` |
| Objects and identity | `blueprint`, `inheritsFrom`, `make`, `@`, `super`, `areYouA` |
| Membership and deletion | `in` for array membership, `has` for key membership, `thanos` |
| Errors and cleanup | `attempt`, `onFail`, `regardless`, `panic` |
| Asynchronous work | `waitForIt`, `waitForAll` |
| Modules | `grab ... from`, side-effect `grab`, `share` |
| Types | `::`, `struct`, `implements`, supported generic and nullable forms |
| Generators | `yield`, `yield from`, `forEvery ... from`, `forEvery waitForIt ... from` |

- [ ] **Q11 — Respect keywords and external contracts.** No reserved keyword as a variable or parameter. Prefer meaningful domain names such as `role` in invented examples. A real HTML `class` attribute, React `className`, JSON field or external API property is not a language declaration; preserve required names and explain/alias them where useful. Contextual `from` differs from globally reserved words.
- [ ] **Q12 — Prefer whitespace calls.** Write `present firstItem, secondItem, thirdItem`. Keep function parameter parentheses, zero-argument `()`, precedence grouping and parentheses that disambiguate nested calls, callbacks, chains or multiline arguments. Check the actual argument grouping; removing parentheses must not change which function receives an argument.
- [ ] **Q13 — Prefer implicit results.** A function's last expression supplies its result. Remove redundant terminal `return` only when behavior is preserved. Keep early exits and intentional void results. Explicitly check reducers, tail loops, generators, test callbacks, event handlers and React effects; returning a number, collected array or Promise accidentally is a bug.
- [ ] **Q14 — Prefer concise native control flow.** Use `unless` for a straightforward negative condition, including guards, postfix conditions and conditional expressions; use `until` for a straightforward negative loop condition. Prefer a single-line `if ... then ... otherwise ...` or `unless ... then ... otherwise ...` expression (the language's ternary form) when both branches are short and clear. Verify whether each branch returns a value or performs an action: a bare string does not print itself. Prefer a single-line loop such as `printFood food forEvery food in foods when food isnt 'lettuce'` for one clear action: put the operation in a named function, call it in the loop, and use `when` for the applicable filter. This is the preferred iteration shape when performing an action; prefer a matching Underscore helper when transforming, grouping or otherwise manipulating data structures. Do not add a meaningless filter to an unfiltered operation. Use an indented body when multiple steps, nesting or long expressions make the single line harder to follow. These concise forms are preferred teaching idioms, not exceptions to discourage. Avoid double negatives and stacked postfix conditions. Preserve implicit return semantics: a loop in tail position can collect results even when the action returns nothing.
- [ ] **Q14a — Keep layout readable.** Two-space indentation; multiline records use indented properties. Keep braces for destructuring, empty objects, object spreads, computed keys, short inline records and call-boundary clarity. Use `#{...}` interpolation for readable mixed text.
- [ ] **Q15 — Make complex code teachable.** Use named functions/intermediate values when nested callbacks obscure the flow. Keep short local callbacks. Explain advanced constructs at their first use, including comprehensions, binding, labels, prototype access, embedded JavaScript, tagged templates and macros. Do not use an advanced shorthand merely to shorten a beginner example.

Author-requested preferred forms:

```mamba
foods :: String[] = ['lettuce', 'filet mignon', 'steak', 'burger', 'pork chop']
printFood :: String -> () = (food :: String) -> present food

printFood food forEvery food in foods when food isnt 'lettuce'

isCool :: Boolean = yes

# A conditional expression selects a value, then present prints it.
present if isCool then 'You are cool' otherwise 'You are lame'

# Both branches perform the action in this conditional.
unless isCool then present 'You are lame' otherwise present 'You are cool'

# A short negative guard reads naturally after its action.
present 'You are lame' unless isCool
```

Review conditional examples with both condition values, and filtered loops with matching, excluded and empty input. Review `consider` branches and their fallback when selecting among several cases; do not collapse a useful multi-case example into nested ternaries.

## Semantics and integration

- [ ] **Q16 — Verify scope and binding.** First assignment declares a function-scoped variable; assignment can reuse an outer binding. Use `->` ordinarily and `=>` when lexical `@` is required. Verify loop closures and callback receivers. Do not teach `=>` as JavaScript arrow syntax with identical `arguments` behavior.
- [ ] **Q17 — Verify data operations.** Destructuring defaults apply to both `nothing` and `missing`; object/array copies are shallow unless documented otherwise. Rest/spread dots follow the value: `items...`. Check inclusive/exclusive ranges, descending bounds, empty-range behavior, slice boundaries, reducer seed/result and mutation. `has` can see inherited properties; use own-key checks where required.
- [ ] **Q18 — Preserve meaningful falsy values.** Use `orElse` for an absent value, and `or` only when all falsy values should trigger the fallback. Test `0`, `no`, empty strings, `nothing` and `missing` where relevant. Distinguish strict identity (`is`) from content equality (`_.isEqual`).
- [ ] **Q19 — Verify async and error behavior.** Use `waitForIt` and `waitForAll` where their semantics fit, with `attempt`/`onFail`/`regardless`. Preserve concurrency, ordering, rejection propagation and cleanup. Await asynchronous failures inside the intended handler. Do not introduce async constructors or Promise-returning React effect callbacks. Keep specialized Promise APIs when teaching their distinct behavior. Use `panic` with a string for an ordinary Error or with an existing/custom error when needed.
- [ ] **Q20 — Verify modules, types and commands.** Prefer `grab`/`share` for application modules. Test the stated CJS or ESM mode and exact CLI/preload command. Prefer explicit, useful types on named functions, parameters, results, collections and domain data, not only public APIs. Teach annotations progressively, then carry them through later examples. Use `struct` for meaningful record shapes and supported nullable/generic forms where needed. Check annotations, `struct`, `implements`, nullability and generics against the supported checker. Types are erased; runtime input validation remains necessary. Do not hide a real failure with `Any`, disabled checking or an unexplained skip.
- [ ] **Q21 — Verify MambaView and Decision.** Use each builder's actual API, tag/attribute conventions and nesting rules. Check escaping, data access, child collection, event bindings, stable keys and lifecycle cleanup. Preserve valid HTML/React properties. Do not assume every ordinary lexical closure or builtin is available in a serialized template. Execute the rendered UI as well as compiling the source.

## Teaching, privacy and acceptance

- [ ] **Q22 — Keep code and teaching synchronized.** Check inline prose, snippets, answers, expected output, diagrams, terminal instructions and later lessons together. Every copied program has the required imports, definitions, dependencies and files. Label fragments and intentional failures clearly. Explain source words versus displayed JavaScript output (`yes` may print `true`). Preserve lesson progression instead of merely replacing tokens.
- [ ] **Q23 — Keep public examples suitable for end users.** Use fictional data and reserved example domains. Remove private workspace paths, operational host/port mappings, personal provenance, credentials and contact metadata from publishable artifacts. Standard learner-local tutorial paths and ports must be clearly instructional. Review PDFs, screenshots and downloadable assets too. Preserve licenses and attribution.
- [ ] **Q24 — Automate high-confidence checks.** Detect builtin binding collisions in every scope, not just `_ =` at the start of a line. Distinguish identifiers from properties/comments/strings. Add regression cases for the reported destructuring and callback-parameter collisions. Use token/AST-aware checks where needed; style patterns that require judgment produce review findings rather than blind rewrites.
- [ ] **Q25 — Require behavior and teaching evidence.** Compile valid MambaScript strictly under fast and PEG parsers, compare emitted behavior/output, run relevant tests and assertions, and test documented edge cases. Run book expectations, project/template tests and all course checkpoints/live stages in their actual environments. Verify rendered pages at desktop, tablet and mobile widths, then run privacy/link/coverage gates. Finish with a manual review against this checklist. Report remaining failures, exceptions and unverified environments explicitly.

## Confirmed issues to include in the later audit

These are findings from preparing this checklist, not a completed workspace audit. No source corrections have been applied for them in this step.

- The reported destructuring writes to `_`. Strict compilation succeeds, but both parsers suppress automatic standard-library loading. A parameter named `_` in a nested function can also suppress the file's builtin injection. Explicitly named unused variables preserve injection.
- The site's standard-library page says property-name shortcuts are unsupported generally. Runtime probes confirm `groupBy` supports one while `sortBy` rejects it. Its blanket callback/mutation claims also need correction: reducer signatures differ, and mutating helpers exist.
- The reference's `cloneDeep` prose says other objects are shared, but its implementation also copies instance own properties while retaining the prototype. Runtime probes confirm this for an ordinary instance. This does not establish correctness for every special object type.
- The feature catalogue still describes `_` as a conventional discard. That teaching must be aligned with the protected-namespace rule.
- The PDF contains historical roadmap/module claims and private operational context. It must not be republished unchanged; technical claims and public suitability require review alongside the website.

Approval boundary satisfied: the author approved the checklist and requested adversarial QA. Apply it to the inventory, correct findings and publish the verification record; do not claim unverified work is correct.
