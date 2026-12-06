# MambaScript against TypeScript

Both compile to JavaScript and both add types. They make opposite bets:
TypeScript keeps JavaScript's syntax and adds a complete static type system
on top; MambaScript changes the syntax to read like sentences and adds a
small, gradual type system that warns. This page says where each wins, with
measured numbers for speed (`npm run bench:ts`, 2026-12-05).

## Syntax

| | MambaScript | TypeScript |
|---|---|---|
| Blocks | indentation | braces |
| Statement end | newline | semicolon (optional) |
| Equality | `is` / `isnt`, always strict; no loose `==` | `===` and `==` |
| Logic | `and`, `or`, `not` (symbols also work) | `&&`, `\|\|`, `!` |
| Booleans, null | `yes`/`no`/`on`/`off`, `nothing`/`missing` (JavaScript words also work) | `true`/`false`, `null`/`undefined` |
| Classes | `blueprint`, `inheritsFrom`, `@field`, `make C` | `class`, `extends`, `this.field`, `new C()` |
| Branching | `if` / `unless` / `otherwise`, postfix `x if c`, `consider` / `when` without fallthrough | `if` / `else`, `switch` with `break` |
| Loops | `forEvery x in list`, `forEvery k, v of obj`, `forEvery x from iterable`, `until`, `loop`, `bail`, `keepGoing`, labels | `for`, `for…of`, `for…in`, `while`, `break`, `continue`, labels |
| Expressions | everything is an expression: `x = if c then 1 else 2`, `r = attempt … onFail …`, loops collect their values | statements and expressions are separate; ternary `?:` |
| Comprehensions, ranges, slices | `(x * 2 for x in xs when x > 1)`, `[1..10]`, `list[1..3]` | none (array methods) |
| Errors | `attempt` / `onFail` / `regardless`, `panic` | `try` / `catch` / `finally`, `throw` |
| Async | `waitForIt p` (the function becomes async by itself), `waitForAll` | `async` on the function, `await`, `Promise.all` |
| Existence | `x?`, `a ? b` / `orElse`, `a?.b`, `a ?= b` | `a ?? b`, `a?.b`, `a ??= b` |
| Modules | `grab x from 'm'`, `share {x}`; CommonJS or ES modules from the same source | `import` / `export`; module kind by configuration |
| Strings | `"#{x}"`, heredocs, heregex `///…///`, tagged `tag"…"` | template literals, tagged templates |
| Not in MambaScript | getters/setters syntax, `#private`, decorators, enums, namespaces as in TS, JSX | all present |

## Types

| | MambaScript | TypeScript |
|---|---|---|
| Philosophy | gradual: annotate what you want checked, everything else is `Any`; mistakes warn by default (`--strict` makes them fail) | whole-program: everything has a type, inference fills the gaps, errors fail the build |
| Annotation | `x :: Int = 1`, `(a :: Int) :: String -> …` | `let x: number = 1`, `(a: number): string => …` |
| Structural types | `struct Point` with `x :: Int` lines, inline `{x :: Int, y :: Int}`, `implements` | interfaces, type literals, `implements` |
| Nullable | `T?` (nothing and missing) | `T \| null \| undefined`, `strictNullChecks` |
| Arrays and functions | `T[]`, `(A, B) -> R`, `A * B -> R`, curried `A -> B -> C` | `T[]`, `(a: A, b: B) => R` |
| Generics | `struct S<T>`, `blueprint C<A>`, `f<T> :: …`, instantiated at the call | full generics with constraints, inference, conditional and mapped types |
| Numbers | `Int`, `Float`, `Number` form a chain; `BigInt` separate | `number`, `bigint` |
| Unions, literals, narrowing, keyof, utility types | none (2.1 roadmap) | yes |
| Declaration files, DefinitelyTyped | none; untyped JavaScript flows in as `Any` | `.d.ts` for the whole ecosystem |
| Output | types leave no trace; the JavaScript is plain ES5-style with a few helpers | types erased; output target configurable (ES3 to ESNext) |

TypeScript's type system is the more powerful one by a wide margin, and it is
what you want when a large team needs the compiler to enforce contracts
across a big codebase. MambaScript's checker catches the mistakes a learner or
a small team makes (a string where a number was declared, a missing struct
member, the wrong argument type, a `BigInt` mixed with an `Int`) and gets out
of the way otherwise. Its messages are written for people (`x is declared as
Int, but this value is String`, a frame, a fix).

## Speed

Corpus: 126 programs, 728 KB of MambaScript; the JavaScript it compiles to (887 KB) is TypeScript's input. Best of 5 rounds after a warm-up; node v24.13.0, typescript 5.9.3, MambaScript 2.0.0, 2026-12-06.

| | MambaScript | TypeScript | how |
|---|---|---|---|
| cold start, one small file (CLI) | 69 ms | 50 ms | node itself: 17 ms |
| parse only | 18098 KB/s | 16253 KB/s | MambaScript.parse vs ts.createSourceFile |
| transpile, no type check | 539 KB/s | 2692 KB/s | full compile (typeCheck off) vs ts.transpileModule |
| compile with type checking | 467 KB/s (1560 ms) | 1110 KB/s (799 ms + 0 ms lib.d.ts) | typeCheck warn vs createProgram + getPreEmitDiagnostics + emit, skipLibCheck |
| typed program, checked compile (same annotated program in both languages) | 3.87 ms | 114.80 ms (+ lib.d.ts once) | scripts/bench/typed.mamba vs typed.ts, 20 compiles per round |
| resident memory after the checked run | 629 MB | 687 MB | same process, TypeScript measured after MambaScript |

TypeScript is the faster compiler over a corpus: five times on transpile-only,
about 2.4x with type checking on. The parsers are equally fast. For one small
annotated program (the typed row, the same order service in both languages)
MambaScript's checked compile is about thirty times faster, because TypeScript
pays a fixed cost per program to create the checker. For one small file both
CLIs start in well under 100 ms. In practice a full build of a real
MambaScript application (the 15 files of the Cookout API) takes a fraction of a
second, so compile time is not where either language is chosen.

## Tooling and ecosystem

TypeScript has first-class editor support in every editor (its language
service powers completion, refactoring and inline errors), DefinitelyTyped,
ts-node, every bundler and framework. MambaScript 2.0 has: `mamba` (run,
compile, REPL, project scaffold), a `require` hook and an ES-module loader
(`node --import mambascript/esm`), a jest transform (`mambascript/jest`),
`mamba --json` diagnostics for editors, a webpack loader, syntax highlighting
for Atom and VS Code, source maps, two interchangeable parsers (`--parser peg`
as the fallback and oracle), and zero runtime dependencies. A language
server, an LSP-based editor extension and `mamba lint` are on the 2.1 roadmap.

## Output

MambaScript emits readable ES5-style JavaScript with `var` declarations
hoisted to the top of each function, a handful of helpers (`slice`,
`objectWithoutKeys$`), native `async`/`await`, generators, template literals
for tagged templates, and `import`/`export` when asked. TypeScript emits
whatever target you choose and keeps your code's shape. If you need to read
the output, MambaScript's is small and regular; if you need the newest syntax
in the output (`let`/`const`, native `?.`/`??`, arrow functions), TypeScript has
it today and MambaScript gets an output-target option in 2.1.

## Choosing

Pick TypeScript when the type system is the point: a large codebase, many
contributors, typed libraries, editor-driven refactoring. Pick MambaScript
when readability is the point: code that a learner or a client can read after
an afternoon, scripts and services where `is`, `unless`, `forEvery`,
`waitForIt` and `attempt`/`onFail` say what happens, with types where they
help and warnings that do not stop you. Both run on the same Node and in the
same browsers; moving between them is a translation, not a rewrite
(`docs/reference.md` lists every construct against its JavaScript).
