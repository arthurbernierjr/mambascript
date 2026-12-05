# Writing test corpora for MambaScript 2.0

This is the brief the course, You Don't Know JS and book corpora were written from (2026-12-05). It stays here so new corpus files follow the same rules.


Repo: <workspace>/mambascript (branch mambascript-2.0). Compiler reference:
docs/reference.md. Keyword table: README.md. Existing conformance suites for style: tdd/lang/*.spec.mamba.

## How specs run
- jest picks up `tdd/**/*.spec.mamba`; the transform (tdd/testprocessor.js) compiles each spec with the
  committed compiler in lib/, type check off by default, optimiser off. Plain jest API: describe / it /
  expect / beforeEach, all available as globals.
- Verify: `npx jest tdd/course/<file>` (fast parser), then `MAMBA_PARSER=peg npx jest tdd/course/<file>`
  (fallback parser; must pass too), then `MAMBA_TYPECHECK=error npx jest tdd/course/<file>`.
- A test must not return a value: when the last line of an `it` or `describe` body is not an `expect`
  (a loop, an assignment, a call), end the body with a bare `return`.
- Never edit src/, lib/, scripts/, package.json or anyone else's tests. Do not commit. If the compiler
  itself misbehaves on correct MambaScript (not one of the pitfalls below), keep the smallest repro and
  report it at the end; work around it in the spec with a `# compiler: ...` comment.

## Spec shape
```mamba
# Course corpus: algorithms/linked-lists.js from the Super Coder prep library, in MambaScript 2.0.
# WHAT: pointer surgery ... (keep the source file's header lines: WHAT / TELL / SAY / BIG-O / TRAP)

blueprint ListNode
  constructor: (@val = 0, @next = nothing) ->

fromArray = (arr) -> arr.reduceRight ((next, val) -> make ListNode val, next), nothing

describe 'course: algorithms/linked-lists', ->
  it '1. reverse (iterative): prev/cur, flip next, return prev; O(n) / O(1)', ->
    expect(toArray reverse fromArray [1, 2, 3, 4]).toEqual [4, 3, 2, 1]
    expect(reverse nothing).toBe nothing
```
One `it` per numbered section of the source (`// ── N. title` becomes the `it` name, keep the
one-line explanation). Keep every assertion of the source; `assert.deepEqual` -> `toEqual`,
`assert.equal` -> `toBe` (or `toEqual` for objects/arrays), `assert.throws` -> `expect(-> ...).toThrow`,
`assert.ok` -> `toBeTruthy`. Keep the source's inline comments that explain a trap or a term.
Readability first: words over symbols, `blueprint` for classes, `forEvery` for loops, comprehensions
only where they read as one sentence. Do not add tests the source does not have.

## JavaScript -> MambaScript
| JavaScript | MambaScript |
|---|---|
| `const x = 1; let y = 2;` | `x = 1` / `y = 2` (first assignment declares; function scoped, hoisted) |
| `===` / `!==` | `is` / `isnt` (there is no `==`; `is` is always strict) |
| `&&` `||` `!` | `and` `or` `not` (symbols also work) |
| `null` / `undefined` | `nothing` / `missing` (`null`/`undefined` also work) |
| `true` / `false` | `yes` / `no` (also `on`/`off`, `true`/`false`) |
| `new C(a)` | `make C a` (`new` also works) |
| `x instanceof C` | `x areYouA C` |
| `delete o.k` | `thanos o.k` |
| `'k' in o` | `'k' of o` or `o has 'k'`; `x in list` is array membership |
| `class A extends B { constructor(a) { super(a); this.a = a } m() {} static s() {} }` | `blueprint A inheritsFrom B` / `  constructor: (@a) ->` / `    super a` / `  m: ->` / `  @s: ->` |
| `this.x` | `@x` |
| `throw new Error('m')` | `panic make Error 'm'`, or `panic 'm'` (a string becomes an Error) |
| `try {} catch (e) {} finally {}` | `attempt` / `onFail e` / `regardless` |
| `switch (x) { case 1: case 2: ...; default: }` | `consider x` / `  when 1, 2 then ...` / `  otherwise ...` (no fallthrough, no break) |
| `if/else if/else` | `if` / `else if` / `otherwise` (or `else`); `unless`; postfix `x if c` |
| `for (let i = 0; i < n; i++)` | `forEvery i in [0...n]`; descending `forEvery i in [n - 1..0] by -1` |
| `for (const x of arr)` | `forEvery x in arr`; with index `forEvery x, i in arr` |
| `for (const k in obj)` | `forEvery k, v of obj` (`forEvery own k of obj` for own keys) |
| `for (const x of map)` / iterators / generators | `forEvery x from iterable`; `forEvery [k, v] from map` |
| `for (;;)` | `loop` |
| `while (c)` / `do {} while` | `while c` / `until not c`; `loop` + `bail if ...` |
| `break` / `continue` / labels | `bail` / `keepGoing` / `outer: forEvery ...` then `bail outer` |
| `async function f() { await p }` | `f = -> waitForIt p` (the function becomes async by itself) |
| `await Promise.all(xs)` | `waitForAll xs` |
| `a?.b`, `a ?? b` | `a?.b`, `a ? b` or `a orElse b`; `x?` tests not nothing/missing |
| `(...args) => ` / `f(...xs)` | `(args...) ->` / `f xs...` (dots after) |
| `{...a, b: 1}` / `const {a, b = 1, ...rest} = o` | `{a..., b: 1}` / `{a, b = 1, rest...} = o` |
| `[x, , y] = arr` | `[x, _, y] = arr` (no holes) |
| `` `a ${b}` `` | `"a #{b}"` (double quotes only); tagged: `tag"a #{b}"` (no space) |
| `function* g() { yield 1; yield* other() }` | `g = -> ` / `  yield 1` / `  yield from other()` |
| `arr.slice(1, 3)` | `arr[1...3]` (or `.slice`); `arr[1..]`, `arr[-2..]`, `str[1..2]` |
| `x => x * 2` | `(x) -> x * 2`; `=>` keeps `this` (compiles to a function, so `arguments` is its own) |
| `Math.pow`, `a ** b` | `a ** b` compiles to `Math.pow` (BigInt `**` unsupported) |
| `#private` fields, `get x()`, `static x = 1` in a class | not supported: use `_private` properties, a method, and `@x = 1` in the blueprint body |
| `label:` object key `{a: 1}` in a call | `f {a: 1}` with braces, or `f a: 1` for a trailing implicit object |

## Pitfalls verified against the 2.0 compiler (follow these)
- `#{` interpolates only in double-quoted strings and `"""` heredocs; single quotes are literal.
- `.5` is an error: write `0.5`. `[a, , b]` holes are an error.
- `bail` inside `consider` leaves the consider, not the loop around it: label the loop (`rows: forEvery ...`, `bail rows`).
- `a[1..2] = x` (splice assignment) is not supported: use `a.splice 1, 2, x...`.
- A line starting with `.` continues the innermost expression. After a trailing callback written
  without parentheses (`.map (x) -> x * 2`) the next `.filter` attaches to `x * 2`. Wrap the callback:
  `.map((x) -> x * 2)` then `\n  .filter((x) -> x > 2)`.
- `f 1,\n  2`: a trailing comma does not continue an implicit call; use `f(\n  1\n  2\n)` or one line.
- `x or= v` and `x and= v` need `x` assigned earlier in the file (`x ?= v` declares it).
- A postfix loop after an `if … then a else b` expression attaches to the else branch
  (`(if c then a else b for x in xs)` loops only over `b`): parenthesise the `if` or write a block loop.
- `make(X).method()` constructs `X` and then calls the method (like CoffeeScript's `new(X).method()`);
  `make X.method()` constructs `X.method`. The PEG fallback rejects the parenthesised form.
- `arguments` inside `=>` is the bound function's own; use `(args...) ->` instead.
- Variables are function scoped and hoisted (`var`): closures created in a loop share the variable;
  use `do (x) -> ...` to capture per iteration. There is no block scope and no temporal dead zone.
- Everything is an expression: the last expression of a function is returned. A function that ends
  in a loop returns the collected list; add an explicit `return` when that is not wanted (generators!).
- Strings may span lines and keep the newline; heredocs `"""` strip the common indentation.
- Regexes: `/a+/g`; heregex `///  ^ word  # comment ///i` ignores whitespace and comments.
- Statements may share a line with `;`. Comments are `#` and `###` blocks (dropped from output).
- Embedded JavaScript: `` `js here` `` is evaluated in place (direct eval, sees locals); a function
  expression needs parentheses: `` `(function () {})` ``. Use it only where the lesson is about a
  JavaScript-only behaviour (loose `==`, `with`, getters).
- Where JavaScript semantics differ (`==` does not exist, `var` scoping, `panic 'x'` throws an
  Error, `arguments` in `=>`, no getters/private fields), assert the MambaScript behaviour and add a
  comment line starting with `# differs from JavaScript:` saying what and why. These lines are
  collected for the docs' Hard Parts pages.

## Fixed on 2026-12-05 (after the first ports)
- `[m.values()...]`, `Math.max set...`: spreads now use `Array.from`, so iterators spread. `Array.from x` still fine.
- `forEvery i in [2..n] by 1` now runs zero times when n < 2 (a written `by 1` pins the direction; without `by`
  a variable range still follows its bounds at run time, so `[1...n]` with n = 0 visits 1: write `by 1`).
- `(o) -> {o..., k: 1}` inline spread bodies compile; `regardless` no longer returns its last expression;
  regex flags s/u/d/v work; `{{a: 1}..., b: 2}` and `{nothing..., a: 1}` parse in both parsers. The PEG
  fallback still rejects an implicit call on a leading-dot continuation line (`.join ', '`) and a statement
  starting with `(`: parenthesise the call (`.join(', ')`) and avoid `(f)()`.
- Course spec files are named `<library>-<name>.spec.mamba` (javascript-arrays, algorithms-arrays).
