---
name: mambascript
description: >
  Write, compile, run and test MambaScript 2.0 (the sentence-keyword language that compiles to
  JavaScript: blueprint, forEvery, waitForIt, attempt/onFail, grab/share). Use this skill whenever a
  task touches a .mamba file, a project that depends on the mambascript package, MambaView or
  Decision templates, the mamba or mambascript commands, or when the user asks for MambaScript
  code, a port from JavaScript/CoffeeScript/TypeScript, or help with a MambaScript error message.
allowed-tools: Bash(mamba:*), Bash(mambascript:*), Bash(npx:*), Bash(npm:*), Bash(node:*)
---

# MambaScript 2.0

MambaScript compiles to plain JavaScript. It reads like sentences: words instead of symbols,
indentation instead of braces, everything is an expression, and a small gradual type system that
warns. The full reference is `docs/reference.md` in the compiler repo (every construct next to the
JavaScript it becomes); `reference.md` next to this file is the condensed version for writing code.

## Readability first (the style guide, enforced by review and by you)

1. Words over symbols: `is`, `isnt`, `and`, `or`, `not`, `has`, `areYouA`, `yes`/`no`,
   `nothing`/`missing`. The two-character symbols (`==`, `!=`, `&&`, `||`, `!`) compile to the same
   strict JavaScript; `===` and `!==` are errors with a hint. The words are the point of the language.
2. Prefer a named function in a single-line filtered action loop: `printFood food forEvery food in foods when food isnt 'lettuce'`. Use a block when the body needs multiple steps. Prefer `unless` for negative guards and concise `if ... then ... otherwise ...` expressions for simple choices.
3. Braces around an object passed to a call: `save {name: name, age: age}` (a brace-less trailing
   object followed by a postfix `if` binds the `if` to the last value).
4. No stacked postfix conditions (`a if b unless c`). At most one soak (`?.`) per expression.
5. Name every function; annotate public signatures (`(user :: User) :: String ->`).
6. `attempt`/`onFail` over `.catch` chains; `waitForIt` over `.then`; `blueprint` with `@` over
   prototype patching; an explicit `return` at the end of a generator or of a function whose last
   statement is a loop you do not want collected.
7. **Fancy forms get a comment.** When you use a Fancy-tier feature (stacked postfix forms,
   soak chains, nested or stepped comprehensions, splice/slice tricks, chained comparisons with
   mixed operators, `do` IIFEs, `yield` as an expression, tagged templates, computed keys, labeled
   loops, embedded backtick JavaScript, heregex interpolation, macros, executable blueprint bodies,
   `::` prototype patching, `consider` without a subject), add a comment on the line above:
   `# fancy: <feature>: <one sentence saying what it does> (https://mambascript.org/docs/fancy/<slug>)`

   Slugs: `postfix-forms`, `implicit-calls`, `soak-chains`, `comprehensions`, `slices`,
   `chained-comparisons`, `do`, `yield-expressions`, `tagged-templates`, `computed-keys`,
   `labeled-loops`, `embedded-javascript`, `heregex`, `macros`, `blueprint-bodies`,
   `prototype-patching`, `consider-without-subject`.

8. Reserve `_` for the bundled standard library in every scope, including destructuring, parameters, loops and error bindings. Use descriptive unused names instead. Also protect `present` and `complain`. Prefer real bundled `_.` helpers for data manipulation; verify signatures, mutation and empty results.
9. Prefer `isnt`; teach `aint` as its supported alias. Use useful types for domain data and named functions, indentation-based objects, implicit returns and space-separated calls where unambiguous. Keep required grouping, early returns and external API property names.

## Writing code: the rules you must not get wrong

- First assignment declares a variable (function scoped, hoisted; no `let`/`const`). An assignment
  inside a function to an outer name reuses it; a parameter is local.
- `is` is `===`. There is no `==`. `x in list` is array membership; `'k' of obj` / `obj has 'k'` are
  key membership.
- `#{}` interpolates only in double-quoted strings. `.5` is an error (write `0.5`). No holes in
  `[a, , b]`. `a[1..2] = x` is an error (use `splice`). `x ?= v` needs `x` assigned earlier.
- A line that starts with `.` continues the innermost expression. After a trailing callback without
  parentheses, wrap it: `.map((x) -> x * 2)` then `.filter(...)`. `f 1,\n  2` does not continue a
  call; use parentheses or one line. A line ending with an operator continues on the next line at the
  same indentation.
- `bail` inside `consider` leaves the consider, not the loop: label the loop (`rows: forEvery …`,
  `bail rows`). `panic 'text'` throws an `Error`. `arguments` inside `=>` is the arrow's own: use
  `(args...) ->`.
- Closures in loops share the loop variable: `do (x) -> …` captures per iteration.
- `blueprint` has no getters/setters, `#private` fields or decorators: use methods, `_name`
  properties, and `@x = 1` in the body for statics.
- Range loops count down when the bounds say so (`[10..0]`) or when the step is negative; a
  negative step over a list walks it from the end.
- Modules: `grab x from 'm'`, `grab {a, b: c} from 'm'`, `grab * as ns from 'm'`, `share X` (one per
  file, the default export) and `share {a, b}`. The same source compiles to CommonJS (default) or ES
  modules (`mamba -c --esm`, or a `"type": "module"` package). `import`/`export` are errors with a hint.
- Generators: a function containing `yield` is a generator; `yield from` delegates;
  `forEvery x from iterable` walks iterators; `waitForIt` + `yield` is an async generator.

## Compile, run, test

```bash
mamba app.mamba                      # run (CommonJS, or ES modules in a "type": "module" package)
mamba -c src/*.mamba -o lib          # compile; add --esm or --cjs to choose the module output
mamba -c -p file.mamba               # print the JavaScript
mamba --strict app.mamba             # type errors fail instead of warning
mamba -c --json file.mamba           # diagnostics as JSON on stderr (code, line, column, headline, why, fix, see)
mambascript --js --bare < in.mamba   # the fine-grained compiler on stdin
node --import mambascript/esm.js app.mamba   # run .mamba ES modules without compiling
```
Tests: jest with `"transform": {"\\.mamba$": "mambascript/jest"}` and `"moduleFileExtensions":
["mamba", "js"]`; `MAMBA_PARSER=peg` runs the fallback parser, `MAMBA_TYPECHECK=error` makes type
errors fail. In a project that links the compiler (`"mambascript": "file:../mambascript"`), run
`node check.js` (every file compiles strict under both parsers with identical JavaScript).

## Reading an error

Every diagnostic is `file:line:col  Kind  headline`, a frame underlining the span, a paragraph
saying why, a `Fix:` block with corrected code, and a `See` link
(`https://mambascript.org/docs/reference/errors#msNNNN`). Do what the Fix says; the common ones:
MS1101 (indented line without an opener: check the previous line's indentation), MS1107 (operator at
line end: finish the expression), MS1105/MS1106 (not assignable: keyword or literal on the left),
MS1119 (block expected: add `then` or indent the body), MS1122 (grab needs `from`), MS2xxx (types:
change the annotation or the value), MS3002 (grab/share must be at the top level in ES modules).

## Starting a project

`mamba init my-app` scaffolds package.json, src/index.mamba and a jest config. The reference
applications are `mamba-cookout` (Express 5 API), `mamba-goat-cafe` (full stack) and `mamba-sites`
(styled static sites); `create-mamba-app` generates the static, fullstack and api templates from them.
When asked to start one, prefer the generator and keep its `check.js`, `scripts/smoke.sh` and jest
harness; when asked to port JavaScript, keep the structure and translate construct by construct with
the table in `reference.md`, then run `node check.js` and the tests.
