# Corpora: tdd/course, tdd/ydkjs, tdd/book and the agent skill

The corpora are real programs, not conformance tests: a coding-interview prep library ported file
by file, five programming books turned into runnable chapters, the Smooth MambaScript book run end
to end, and the agent skill's own examples. They exist to catch what a one-construct test cannot:
a feature that works alone and breaks next to another, an output that reads wrong on a page, a
rule the reader of a book would stumble on. They were written on 2026-12-05 from the brief that is
now `tdd/AUTHORING.md` (commit `4e1a362`), and the compiler fixes they surfaced are listed in that
file under "Fixed on 2026-12-05" and in the CHANGELOG.

**Totals (jest, 2026-12-05):** course 32 files / 347 tests; ydkjs 5 files / 315 tests; book 1 file /
49 tests; skill 1 file / 6 tests. 717 tests, all passing, none pending.

**How they run.** Plain jest (`describe`/`it`/`expect` as globals) through the transform in
`tdd/testprocessor.js`: each spec is compiled with the committed `lib/`, type check off by default,
optimiser off. Unlike `tdd/lang` the corpora are not wrapped in `describe.each(parsers)`; the
parser is chosen per run with `MAMBA_PARSER=peg`, and the authoring rule is that every file must
pass under the fast parser, under the PEG, and under `MAMBA_TYPECHECK=error`. The book suite is the
exception: it spawns `bin/mamba` and runs every chapter under both parsers itself.

**What "discarded" means here.** The authoring rules were: keep every assertion of the source
(`assert.deepEqual` → `toEqual`, `assert.throws` → `toThrow`), one `it` per numbered section, do
not add tests the source does not have, and where JavaScript semantics differ, assert the
MambaScript behaviour and mark the line `# differs from JavaScript:`. So nothing was dropped; a
JavaScript-only lesson (loose `==`, `with`, getters, strict-mode throws, array holes, BigInt `**`)
runs inside a backtick literal so the lesson survives and the difference is written down. Those
lines are the raw material of the Hard Parts pages (docs/coverage.md tier), and every one is
quoted or summarised below.

---

## tdd/course: the Super Coder prep library

Two libraries from the same source, 32 files: `javascript/` (13 files: the language as an
interview asks about it) and `algorithms/` (19 files: the patterns). Each spec keeps the source's
header block (`WHAT` / `TELL` / `SAY` / `BIG-O` / `TRAP`, or the JavaScript library's own `RULE` /
`TRAP` / `SAY` lines), its helper functions and blueprints at the top of the file, and one `it` per
numbered section, named `N. title: one-line explanation; complexity`. Two files are prefixed
`algorithms-` for a name that both libraries use (`arrays`, `strings`). Three shared port
conventions show up everywhere and are marked in the files:

- **No `#private`, no getters, no class fields.** Every `#x` became `_x` "by convention"; every
  `get size()` became a method `size()`; every instance field moved into the constructor, with the
  note that `@x = v` in a blueprint body is a static and a `history: []` there would be one array
  shared through the prototype.
- **Loops that must not count down.** Where the source wrote `for (let i = 1; i < n; i++)` the
  port writes `forEvery i in [1...n] by +1` (or `by 1`), because a range with a variable end
  follows its bounds at run time (lang.md, comprehensions). The files that needed it say so in a
  comment (dynamic-programming, sorting).
- **Iterators.** Spreads lower to `Array.from`, so `[m.values()...]` and `Math.max set...` work
  (AUTHORING "Fixed on 2026-12-05"); destructuring an iterable still indexes it.

### algorithms/ (19 files, 233 tests)

**algorithms-arrays** (13): single-pass and in-place techniques: prefix sums, Kadane, two-sum
with a map, rotate by triple reverse, Dutch national flag, product except self, merge sorted,
cyclic sort, missing number, Floyd's duplicate, Boyer-Moore majority, buy/sell once, move zeroes.
No differs lines.

**algorithms-backtracking** (13): subsets (with and without duplicates), permutations (both),
combinations with pruning, combination sum I/II, generate parentheses, phone letters, N-Queens with
three sets, word search with `'#'` marking, palindrome partitioning, a sudoku sketch. The source's
`TEMPLATE` comment is kept in MambaScript (`keepGoing if NOT VALID(c)`, `path.pop(); unmark c`).
No differs lines.

**algorithms-binary-search** (12): the two templates (closed `lo <= hi` exact match; half-open
first-true predicate), lower/upper bound, insert position, first bad version, rotated array
search and minimum, peak, Koko bananas, ship capacity, split array, 2D matrix as flat, integer
sqrt. The templates use `mid = lo + ((hi - lo) >> 1)` as in the source. No differs lines.

**algorithms-bit-manipulation** (11, numbered 0 to 10): the operator idioms (test/set/clear/toggle,
lowest set bit, power of two, the 32-bit signed trap: `1 << 31` is negative), single number by XOR,
single number II per bit, Kernighan popcount, counting bits DP, reverse bits, missing number by
XOR, add without `+`, subsets by bitmask, bitmask visited sets, the `> 2^31` guard with BigInt
`1n << 40n`. No differs lines.

**algorithms-dynamic-programming** (18): the five-step template, then climbing stairs, house
robber I/II, coin change (min and count), LIS (n² and patience sorting), LCS, edit distance, 0/1
and unbounded knapsack, unique paths, min path sum, word break, partition equal subset sum, decode
ways, max product subarray, longest palindromic subsequence, Kadane as DP. The header carries the
`by +1` note: "a range with a variable end follows its bounds at run time; a written step
(`by +1`, `by 1`) pins the direction, so the loops below never count down when the end falls below
the start." (Lines 19 and 20 of the file say this twice, in two wordings; the first,
"[2..n] counts DOWN when n < 2", is the older one. Stale duplicate, noted in the report.)

**algorithms-graphs** (16): adjacency list, BFS with parent reconstruction, DFS recursive and
iterative, components, islands, clone graph, directed cycle (three colours), undirected cycle,
Kahn's and DFS topological sort, Dijkstra, Bellman-Ford, union-find, Kruskal, bipartite check,
word ladder. The `g1` test graph is shared by the whole `describe`. One differs line, on the inline
`MinHeap` used by Dijkstra: "a getter (`get size()`) is not supported; size is a method, so call
it: hp.size()."

**algorithms-hash-maps** (11): frequency counting with `(map.get(k) ? 0) + 1` (the existential
default standing in for `??`), two-sum, group anagrams by count signature, longest consecutive,
subarray sum equals k with a prefix-sum map, duplicate within k, LRU via `Map` insertion order,
first non-repeating character, intersection, top-k by buckets, a hand-written `MyHashMap` with
chaining. Two differs lines: the LRU's `#private` fields became `_cap` and `_m`; `MyHashMap`'s
`get size()` became `size()`.

**algorithms-heaps** (10): a `Heap` blueprint with a comparator (the one thing JavaScript lacks),
then kth largest, top-k frequent, merge k sorted, running median with two heaps, k closest points,
task scheduler (math form), meeting rooms II, reorganise string, ugly number II. One differs line
(the heap): `#private` fields and getters are not supported; `_a` is a property by convention and
`get size()` becomes a method.

**algorithms-intervals** (11, numbered 0 to 10): the overlap test, merge, insert, min removals
(sort by end), meeting rooms I, meeting rooms II in both two-pointer and heap forms, arrows to
burst balloons, interval intersections, employee free time, and the sort-by-start versus
sort-by-end heuristic. No differs lines.

**algorithms-linked-lists** (14: a helpers round-trip test plus 13): `ListNode` with
`constructor: (@val = 0, @next = nothing) ->`, `fromArray` with `reduceRight`, then reverse
(iterative and recursive), middle, Floyd cycle start, merge, nth from end with a dummy, reorder,
palindrome, add two numbers, intersection, remove duplicates, a doubly linked list with sentinels
behind an LRU, reverse in k-groups. One differs line (the `DNode`/LRU sketch): `#private` fields
and `#methods` are not supported; `_name` properties are a convention and stay reachable.

**algorithms-matrices** (15: sections 7 and 8 share one `it`): directions idiom with an in-bounds
helper, row-major vs column-major, transpose, rotate in place, spiral order, set zeroes in O(1)
space, search 2D matrix (flat binary search and staircase), islands, flood fill, max island area,
rotting oranges (multi-source BFS), diagonal zigzag, game of life with bit encoding, Pascal's
triangle, word search. No differs lines.

**algorithms-recursion** (12): anatomy of a recursive function, fast exponentiation, sum of
digits, reverse a string, flatten, deep clone, Hanoi, naive versus memoised Fibonacci, recursion to
iteration with an explicit stack, the tail-call note (V8 has no TCO; the test grows the stack on
purpose), the Node recursion depth (`RangeError` at roughly 10-12k frames), mutual recursion. No
differs lines.

**algorithms-sliding-window** (7): the three templates (fixed, longest valid, shortest valid),
then max sum of size k, longest without repeats, at most k distinct, minimum window substring,
anagrams in a string with 26-count arrays, max consecutive ones III, sliding window maximum with a
monotonic deque. No differs lines.

**algorithms-sorting** (11: sections 1 to 8, 10, 11, 12; section 9 "When to choose which" is a
table in a comment and has no test in the source either): comparator recap, merge sort, quick sort
(Lomuto), quickselect, counting sort, bucket sort, heap sort, insertion sort, sort-then-slice,
Dutch flag, merge intervals. The insertion sort carries the `by +1` note: "`[1...a.length]` would
count down for an empty list; a written step pins it upwards". No differs lines.

**algorithms-stacks-queues** (13): valid parentheses, min stack, RPN, decode string, simplify
path, queue via two stacks, stack via one queue, the monotonic-stack template (next greater, daily
temperatures, largest rectangle, remove k digits), circular queue, the O(1) head-index queue.
Three differs lines, all the same shape: `MinStack`'s `#private` fields are `_s` and `_min`;
`QueueViaStacks`'s `get empty()` and `Queue`'s `get length()` are methods.

**algorithms-strings** (13, numbered 0 to 12): char-code arithmetic, palindrome, anagram by
26-array, reverse words, longest palindromic substring, longest common prefix, run-length
compression, first unique char, isomorphic strings, group anagrams by sorted key, atoi with
clamping, roman to integer, the KMP failure table. No differs lines.

**algorithms-trees-bst** (17, numbered 0 to 16; section 17, N-ary trees, is a note): node and
level-order helpers (nulls are holes), the three DFS orders recursive and iterative, BFS, the views
(right/left side, top/bottom by horizontal distance, vertical order, boundary), depth/height/size,
invert/same/symmetric/subtree, path sums and max path sum, LCA for trees and BSTs, BST
search/insert/min/max, delete with its three cases, validate with bounds, kth smallest and the
inorder family, sorted array to balanced BST, build from preorder+inorder, serialise/deserialise,
flatten to a right-pointer list. The largest file (535 lines). No differs lines.

**algorithms-tries** (7: sections 1, 3 to 8; section 2, autocomplete, lives inside the `Trie`
blueprint as `wordsWithPrefix` and is exercised from `it '1'`; there is no `── 7` header but the
`it '7. Count words with given prefix'` uses `Trie.countPrefix`): trie with insert, search,
startsWith, delete with pruning, autocomplete, word search II, longest common prefix, replace words,
wildcard search, prefix counts, the children-representation note. One differs line: class fields
(`children = new Map()`) are not supported; instance fields are set in the constructor (`@x = v`
in a blueprint body would be a static); `#private` methods become `_walk` by convention.

**algorithms-two-pointers** (9): two-sum II, three-sum with duplicate skipping, container with
most water, remove duplicates in place, squares of a sorted array, trapping rain water, valid
palindrome II, merge from the back, Lomuto partition. No differs lines.

### javascript/ (13 files, 114 tests)

**javascript-arrays** (10): building (`Array.from`, `fill`, the shared-inner-array trap of
`fill([])`), the 2D grid trap, copy versus alias, slice versus splice, the workhorse methods,
max/min/sum/avg, unique/count/group/zip/chunk/partition, loops (`forEvery … in` for values;
`forEvery … of` is for object keys, "never arrays"), an O(1) queue, holes and sparse arrays. One
differs line: no `get size()` accessors in object literals; size is a method.

**javascript-async-promises** (10): event-loop order (the classic "what prints?"), the four
combinators, sequential versus concurrent, a concurrency pool, error-handling shapes, retry with
backoff and jitter, timeout/cancellation with `AbortController`, promisify and a deferred, chaining
gotchas, async iteration. The header is rewritten in MambaScript terms ("a function using
waitForIt always returns a Promise; attempt/onFail only catches awaited rejections"). No differs
lines.

**javascript-classes-this** (7): a complete class, inheritance (`inheritsFrom`/`super`/
`areYouA`), the four `this` rules, prototypes without blueprint syntax, composition and mixins,
static versus instance and blueprint expressions, abstract-ish patterns. Six differs lines, the
most of any course file: the file header (no `#private`, getters or class fields; `history: []` in
a body would be shared through the prototype); a getter-only property throwing on assignment in
strict mode, shown with an embedded JavaScript IIFE in `'use strict'`; "compiled code is not
strict, so an unbound `this` is globalThis, not undefined" (`counter.broken()` returns
`[globalThis]`); a detached method bumping `globalThis.n` to `NaN` where strict code would throw;
no `#s in o` brand check (`areYouA` instead); no `new.target` (compare `@constructor` with the
blueprint).

**javascript-closures-scope-hoisting** (9): var/let/const, the classic loop, function hoisting,
closures (counters, once, memoize), currying/compose/pipe, debounce/throttle shapes, IIFE and the
module pattern, the captured-binding gotcha, the scope chain. Seven differs lines, because this is
where MambaScript's `var`-only scoping is most visible: no let/const and no temporal dead zone
(reading `tdz` before its line is `undefined`, not an error); no `const` (`k = {}` is allowed);
no block scope (`stays` leaks out of the `if`); the shared loop variable holds the last value
visited (2), not the exit value (3), "because forEvery copies its own counter into `i` on each
pass"; no function declarations, so calling before the line is a `TypeError` (undefined is not a
function), never a working call and never a `ReferenceError`; `value` is a method, not a getter;
assignment never declares a new variable when an outer one exists, so a parameter is how a name
is shadowed.

**javascript-equality-coercion-gotchas** (9): `is` (===) versus `==` versus `Object.is`,
reference versus value, `typeof`/`areYouA`/`Array.isArray`, truthy/falsy, `+` coercion, comparison
coercion, short-circuit returning operands, the classic trivia, safe patterns. Three differs
lines: MambaScript has no loose `==`, so the juggling rules run as embedded JavaScript literals
(`` `1 == '1'` ``); a chained comparison means `3 > 2 and 2 > 1` (true), where JavaScript gives
`(3 > 2) -> true -> 1, then 1 > 1` (false); array holes `[, ,]` are a syntax error, so that trivia
stays in JavaScript.

**javascript-errors-generators-misc** (8): custom errors, `attempt`/`onFail`/`regardless`
semantics, the iterator protocol by hand, generators, symbols, dates, CommonJS versus ESM
one-liners, numeric separators / optional `onFail` / labeled `bail`. Four differs lines: the
compiled `super` call in an `Error` subclass is `Error.call(this, …)`, which sets nothing on the
new object, so `message`, `cause` and `stack` are set by hand; `panic 'string'` wraps the string
in an Error, "so a bare string is never thrown; panic a non-string value to throw it as is";
`"#{x}"` compiles to `'' + x`, which asks `toPrimitive` with hint `'default'` where a template
literal asks for `'string'`; and one that is now **stale**: "`[countdown...]`, `[a, b] = countdown`
and `f countdown...` index the value like an array instead of walking its iterator; Array.from
runs the protocol." Since the same-day fix spreads lower to `Array.from` (verified: `[countdown...]`
and `f countdown...` both yield `[2, 1]` for a hand-written iterable today); only `[a, b] =
countdown` still indexes (`[undefined, undefined]`). The assertions use `Array.from` and still
pass; the comment should name only the destructuring case. Noted in the report.

**javascript-ica-project-skeletons** (3: A, B, C): the CodeSignal "industry coding" skeletons: an
in-memory database with TTL and backup/restore, a banking system with transfers, top spenders,
scheduled payments with cashback and merges, and a pre-submit checklist. Timestamps are passed in,
never read from `Date.now()`, which is why the suite is deterministic. One differs line (header):
no `#private` fields; a `Map` in the blueprint body would be shared by every instance.

**javascript-map-set** (9): the counting idiom, iterating and converting, grouping, `Set`,
compound keys by reference, `Map` as an LRU, plain-object pitfalls, `WeakMap`/`WeakSet`, Map versus
Object. No differs lines.

**javascript-numbers-math** (8): division and modulo, parsing, formatting, floating point,
BigInt, the Math grab-bag, 32-bit bitwise, Infinity and sentinels. One differs line: `**` compiles
to `Math.pow`, which rejects BigInt, and mixing a BigInt with an Int is a type error (MS2007)
because JavaScript throws; `` `2n ** 64n` `` runs as embedded JavaScript.

**javascript-objects-destructuring** (9): destructuring in every position, `?.` and `?` (nullish:
only nothing/missing count as absent), spread/merge/immutable update, keys and computed keys,
existence checks, equality by reference, JSON edge cases, freeze/seal, getters/setters via
`defineProperty`. Three differs lines: a hole `[a, , b]` is a syntax error, "name the skipped slot
`_`"; compiled code is not strict, so writing to a frozen property is a silent no-op (the TypeError
shown in embedded JavaScript); object literals have no get/set accessors, so the accessor lesson
is an embedded JavaScript literal.

**javascript-regex** (12): test/match/matchAll, replace with strings and functions, greedy versus
lazy, lookaround, backreferences, split, escaping user input, the `/g` `lastIndex` trap, flags,
common validators, tokenising with sticky or matchAll, the ReDoS smell. No differs lines; heregexes
are not used, the port keeps the source's literals.

**javascript-sorting** (10): numbers, not destroying the input, strings with `localeCompare`,
multi-key tie-breakers chained with `or`, decorate-sort-undecorate, booleans and custom orders,
top-N, stability, numbers stored as strings, is-sorted in one pass. No differs lines.

**javascript-strings** (10): basics, split/join/chars, build/reverse, char-code letter math,
replace, compare, interpolated strings (`"#{}"` and heredocs), number/string conversion, classic
patterns, unicode notes. No differs lines.

### Course: skipped and discarded

Skipped: none. Discarded: no section of any source file was dropped; sections that were notes in
the source (sorting 9, tries 8, trees 17, heaps "heapify not shown") are notes here. The JavaScript
lessons that cannot be written in MambaScript (loose `==`, strict-mode throws, getter-only
properties, array holes, BigInt `**`) run as backtick literals, which is the reasoned cost of four
2.0 decisions: strict equality only, sloppy-mode output (no `'use strict'`), no accessor syntax,
no holes. The difference lines are the Hard Parts material.

---

## tdd/ydkjs: You Don't Know JS, book by book

Five files, one per book, each headed with the licence note: the series (Kyle Simpson, CC
BY-NC-ND 4.0) is used as a topic list only; every program and sentence in the files is original.
Each chapter is a `describe`, each topic an `it`, and every `it` runs real code (a few look at the
generated JavaScript or at a compile error through `lib/module`). Where MambaScript's `var`-only
scoping or sloppy-mode output changes the lesson, the line says "differs from JavaScript".

### Types & Grammar (1st edition): tdd/ydkjs/types-grammar.spec.mamba, 58 tests

- **ch1 types** (7): `typeof` for the seven primitives and `object`; `typeof nothing` is
  `'object'`; functions are callable objects with a `length`; `Array.isArray`; values have types,
  variables do not; `undefined` versus undeclared (both answer `typeof` with `'undefined'`); the
  `typeof` guard for feature-testing a global.
- **ch2 values** (12): arrays grow on demand; array-likes via `Array.from`; strings immutable,
  arrays mutable; borrowing array methods for strings; IEEE 754 and `Number.EPSILON`; number
  formatting (toFixed, toPrecision, radix literals, separators) with the differs line "`.5` is a
  syntax error in MambaScript; the leading zero is required"; `NaN` and `Number.isNaN`; negative
  zero; Infinity; `Object.is`; value versus reference copies; emptying an array through a reference
  needs `length = 0`.
- **ch3 natives** (12): wrapper objects from `make String` and friends; a `Boolean(false)` object is
  truthy; `Object.prototype.toString` class tags; boxing and unboxing; `Array(n)`, `Array.of`,
  `Array.from`; `Object()`/`Array()` as factories; `RegExp` literals versus `make RegExp`; `Date`;
  Error objects, with "differs from JavaScript: `panic 'text'` throws an Error, not a bare string";
  Symbols and `Symbol.for`; native prototypes as empty defaults.
- **ch4 coercion** (13): to string (and the array/object/null rules); `JSON.stringify` as a
  coercion; `toJSON` and replacers; to number; `parseInt`'s tolerance and radix; Date coercion;
  unary `+`/`-`, `-` versus `+`; "+ with an array or object stringifies through valueOf then
  toString" with the differs line that "`#{x}` compiles to `'' + x`, which asks valueOf first"
  (and the contrast that a tagged template is a real template literal and goes through
  `toString`); to boolean; `and`/`or` return operands; "MambaScript compares strictly: is / isnt
  are ===; loose == only exists inside embedded JavaScript" with the differs line "there is no `==`
  in MambaScript; `is` is always strict, so '1' is 1 is false" (see lang.md operators: the compiler
  does accept `==` and makes it strict, so this comment overstates); relational comparison;
  string interpolation as explicit String coercion and a Symbol refusing to coerce.
- **ch5 grammar** (14): every statement is an expression (differs line: a completion value is not
  reachable in JavaScript; MambaScript lets `if`/`consider`/`attempt` be the right side of `=`); an
  untaken `if` is `undefined` and a loop collects; assignment is an expression with visible side
  effects in order; operator precedence; exponent, existential default and chained comparison
  precedence; short-circuit; the ternary as `if`/`then`/`otherwise` and the postfix sentences; "a
  newline ends a statement, so the classic ASI hazards are not hazards here" (differs line: `a = 1
  [b] = [2]` is two statements; plus the `# compiler:` note that a statement starting with `(`,
  such as `(f)()` or `(d) = 4`, compiles with the fast parser but the PEG fails with "v is not
  defined", todos.md item 3, so the suite avoids the form); `;` and leading-dot chains; syntax
  errors before any code runs; `regardless` runs last and its own return wins; `consider` has no
  fallthrough (differs line); reserved words as property names; strict mode is not switched on by
  the compiler (differs line: no `'use strict'`, so a bare call sees the global object as `this`).

### Scope & Closures (2nd edition, with 1st-edition chapters folded in): tdd/ydkjs/scope-closures.spec.mamba, 61 tests

The file header states the theme: every variable compiles to a function-scoped `var`, so several
chapters read differently, and ten lines say how.

- **ch1 what is the scope** (6): scope is settled at compile time (every variable declared at the
  top of its function; differs line: no `let`/`const` in the output); lexical scope; a syntax
  error stops the whole file; target versus source references; "cheating lexical scope is only
  possible from embedded JavaScript" (differs line: no `eval` or `with` keywords; `` `eval('var
  conjured = 7')` `` is the escape hatch); a passed-around function keeps its scope.
- **ch2 illustrating lexical scope** (6): nested scopes; nearest-scope lookup; undeclared versus
  undefined; "assigning to a new name inside a function never creates a global" (differs line:
  sloppy `x = 1` would; MambaScript declares the name in the function); parameters are their own
  variables; same-named variables in two functions.
- **ch3 the scope chain** (8): parameters shadow; "an assignment inside a function does not
  shadow: it reuses the outer variable" (differs line); `do (x) ->` is deliberate shadowing; a
  shadowed global is reachable through `globalThis`; functions are anonymous expressions named by
  their variable (differs line: no declarations or named function expressions); recursion through
  the variable; `=>` has ordinary lexical scope; a closure reads the variable, not a copy.
- **ch4 around the global scope** (6): file-level variables are not global-object properties;
  `globalThis`; a `globalThis` property is a free name; the non-bare wrapper; `present` as a
  file-level alias declared only when used; `this` at the top of a CommonJS file is `exports`.
- **ch5 the lifecycle of variables** (7): hoisting (differs line: a TDZ read throws in JavaScript;
  a MambaScript variable is `undefined`); a function in a variable is not callable before its line
  (differs line); the define-helpers-first fix; redeclaration is reassignment; loop and
  comprehension variables stay visible; hoisting is per function.
- **ch6 limiting scope exposure** (10): least exposure; `do ->` as IIFE; no block scope (differs
  line); the loop-closure problem and three fixes (`do (i) ->`, callback parameters, a factory);
  the `onFail` variable is function scoped (differs line, versus block-scoped `catch (err)`);
  conditional function definitions; `do` with several parameters.
- **ch7 using closures** (11): variables alive after return; independent closures per call;
  siblings sharing a variable; memoize; currying and partial application; once; callbacks with
  current values; a closure in a `waitForIt` loop captured by `do`; releasing what a closure holds;
  closing over only what is needed; closure per function instance.
- **ch8 the module pattern** (7): namespace objects hide nothing; the classic module factory;
  singleton with `do ->`; independent instances; a module changing its own API; `grab`/`share`
  compiled both ways; CommonJS caching.

### this & Object Prototypes (1st edition) with Objects & Classes (2nd edition): tdd/ydkjs/this-objects.spec.mamba, 72 tests

The header: output is sloppy-mode JavaScript, so the default `this` is the global object; eight
lines mark where that or another difference shows.

- **ch1 this or that** (6): `this` is not the function itself (differs line: strict mode would
  make it `undefined` and throw); counting on the function object or a closure instead; `this` is
  not the lexical scope; bound per call; why `this` exists; `@` in reads, writes and calls.
- **ch2 the four binding rules** (14): default binding to the global object (differs line: no
  `'use strict'` emitted); implicit binding and "only the last one counts"; implicitly lost; the
  `=>` fix; explicit `call`/`apply`; hard binding with `bind` and a hand-made bind; API call-site
  contexts (`forEach`'s this argument); `make` binding; precedence; `null`/`undefined` falling back
  to default and the empty-object stand-in; indirect references; lexical `this`; the `self = this`
  idiom.
- **ch3 objects** (15): literal and constructed forms; property names are strings or symbols;
  enumeration order; arrays are objects; duplicating (spread, `Object.assign`, JSON, `structuredClone`);
  property descriptors; `writable: false` is silent in sloppy mode (differs line: strict throws);
  `configurable: false`; `enumerable: false`; immutability levels; `[[Get]]` on a missing property;
  getters and setters only through `Object.defineProperty` (differs line: no `get full() {}`
  syntax); existence with `of`/`has` (differs line: `'k' in o` is spelled `'k' of o` or `o has 'k'`;
  `x in list` is array membership); the three loop forms; a custom iterable consumed by `forEvery x
  from` and by spread.
- **ch4 classes and mixins** (13): a blueprint is a constructor plus a prototype; shared methods
  versus per-instance bound methods; `inheritsFrom`/`super`; relative polymorphism without `super`;
  statics with `@`, inherited; "class fields: @x = v in the blueprint body is static" (differs
  line); no private fields (differs line: `#secret` is not syntax; the guarantee is a closure);
  getters on a prototype through `defineProperty`; explicit mixins share functions; shallow mixin
  copies; implicit mixin by `call`; the blueprint body runs as code; `class`/`extends` aliases.
- **ch5 prototypes** (14): `Object.create` chains; `Object.prototype` at the end; assignment
  shadows; implicit shadowing with `+=`; read-only and setter cases refuse or redirect shadowing;
  `prototype.constructor`; `constructor` is just an inherited property; `::` must be followed by a
  member; inheritance by hand; `setPrototypeOf` and the cycle refusal; `areYouA` versus
  `isPrototypeOf`; `forEvery k of`, `own`, `Object.keys`; descriptors in `Object.create` and a
  null-prototype dictionary; methods added later are seen.
- **ch6 behaviour delegation** (10): OLOO with `Object.create`; the same design as blueprints gives
  the same results; state on the delegating object; introspection for delegation; duck typing;
  composition from several sources; `toString`/`valueOf`/`Symbol.toPrimitive`; `Symbol.iterator`
  with a generator on a delegating object and on a prototype; the parent stays live.

### Async & Performance (1st edition): tdd/ydkjs/async.spec.mamba, 59 tests

The `it` bodies use `waitForIt`, so each compiles to an async function that jest awaits; helpers
`later`, `failLater` and a one-turn `tick` stand in for every "later" in the book.

- **ch1 asynchrony now and later** (9): the program does not wait for a timer; run to completion;
  microtasks before timers; a `then` on a settled promise still runs later; timer ordering;
  interleaving chains; a race on shared state; a gate; program-wide ordering.
- **ch2 callbacks** (9): continuations; nested callbacks; inversion of control and a one-call
  guard; Zalgo (sometimes-synchronous callbacks; always defer); error-first callbacks; split
  callbacks; a timeout guard for a callback that never comes; a series helper; an exception inside
  a callback cannot be caught by the `attempt` around the scheduling call.
- **ch3 promises** (14): a future value; thenables by duck typing; settles once and a late throw
  is swallowed; a throw while creating or handling becomes a rejection; chain flow; error
  propagation and recovery; the second argument of `then`; `finally`; `Promise.all`; `race` as a
  timeout; `allSettled` and `any` with `AggregateError`; `waitForIt` as sugar over `then`,
  `waitForAll` together; a `waitForIt` function returns a promise and `panic` rejects it;
  `attempt`/`onFail`/`regardless` across awaits.
- **ch4 generators** (14): `yield` pauses and `next` resumes; two-way messaging; `forEvery x from`
  and `Array.from` drive to completion; an infinite generator consumed lazily; a generator object is
  its own iterator and is spent after one pass; early termination calls `return` so `regardless`
  runs; `yield from`; `it.throw` lands at the paused `yield`; a promise-yielding runner; the runner
  routes rejections back as exceptions; round-robin interleaving of two generators; thunks; async
  generators with `forEvery waitForIt x from`; driving an async generator by `next()`.
- **ch5 program performance** (6): a worker thread and messages; structured clones; a
  `SharedArrayBuffer` with `Atomics`; typed arrays; chunking long work across turns; `waitForAll`
  takes about the slowest task's time.
- **ch6 benchmarking and tuning** (7): a single timing is noise; `performance.now`; correctness
  before speed; memoisation; deep recursion overflows and there is no TCO; a trampoline; a
  foldable micro-benchmark proves nothing.

No differs lines in this book: nothing about asynchrony differs, which is itself the finding.

### ES6 & Beyond (1st edition): tdd/ydkjs/es6-beyond.spec.mamba, 65 tests

Mapped onto 2.0 syntax; chapter 8 ends with the list of JavaScript features MambaScript does not
have. Compile-time checks go through the fast parser (the file notes that error codes and hints
are a fast-parser feature; the PEG reports MS1900).

- **ch1 now and future** (6): the compiler is a transpiler (classes, `=>`, destructuring come out
  as ES5); native features stay native (generators, async, BigInt, Map); feature testing and a
  polyfill; "syntax cannot be polyfilled, so the compiler rejects JavaScript declaration keywords
  with a hint" (`const x = 1` and `let x = 1` are MS1124; differs line: the first assignment
  declares); a version and two parsers that agree; optional types leave no trace.
- **ch2 syntax** (13): block scoping ("there is none"; `do ->` gives a scope; differs line);
  spread/rest dots after the name; default values apply for `undefined` and `null` (differs line:
  the check is `== null`), run lazily and see earlier parameters; destructuring; destructuring in
  parameters with object rest and computed keys; object literal extensions; template literals as
  `"#{}"`, heredocs and tags (differs line: `#{}` in double quotes only; plus the `# compiler:` note
  that escape sequences inside a tagged template reach the tag already cooked, so `strings.raw`
  matches `strings`: `raw"a\tb"` gives `"a\tb"` not `"a\\tb"`, a recorded compiler gap the test
  works around by asserting only on a string without escapes); `->` versus `=>` (differs line: `=>`
  has its own `arguments`, use a splat); `forEvery x in` versus `forEvery x from`; regex extensions
  (the test says the `u` and `s` flags need `make RegExp`; the lang suite strings.spec shows the
  literals accept `s u d v` since the same-day fix, so that wording is a day stale); number literal
  extensions; unicode code units versus code points; symbols.
- **ch3 organization** (8): the iterator protocol by hand with `return` on early exit; built-in
  iterables; generators as iterators and `return()`; `yield from` and stepping with `next`;
  `grab`/`share` to CommonJS and ESM; a default share and a side-effect grab, with `import`/`export`
  rejected with a hint; blueprints with constructor, methods, `inheritsFrom`, `super`, statics,
  `make`; extending a native (differs line: `class Stack extends Array` keeps `length` in sync with
  indexed writes; the ES5-style instance only inherits the methods).
- **ch4 async flow control** (6): making and using promises; thenables adopted; `all` and `race`;
  a promise-driven generator; `waitForIt` as the built-in runner; errors across the async boundary.
- **ch5 collections** (6): TypedArrays and DataView; Map with destructuring; Map/object conversion;
  WeakMap for per-instance private data; Set and set operations; WeakSet.
- **ch6 api additions** (6): Array statics and prototype additions; Object statics (`is`,
  `assign`, `entries`, `fromEntries`, `hasOwn`, `groupBy`); Math; Number; String additions.
- **ch7 meta programming** (9): inferred function names; `new.target` has no spelling (differs
  line: `make.target` is not a thing; test `this areYouA F`; `x = new.target` is a SyntaxError);
  well-known symbols; `Symbol.hasInstance` and `Symbol.iterator`; Proxy traps (two tests); Reflect;
  run-time feature testing with `make Function`; the compiler as an inspectable meta layer.
- **ch8 beyond es6** (11): async functions and `waitForAll`; top-level await in both output modes;
  `**` as `Math.pow`, right-associative, with `**=` (differs line: not for BigInt; `` `2n ** 3n` ``
  in backticks); object rest and spread; `includes` finds `NaN`; BigInt literals; optional chaining
  `?.`/`?[]`/`?()` with short-circuit; nullish coalescing as `?`/`orElse`, `?=`, `x?` (differs line:
  `a ?? b` is `a ? b`; `a ? b : c` is `if a then b otherwise c`); labeled loops; newer library
  additions; "what MambaScript does not have, and what to write instead" (the closing list).

### YDKJS: skipped and discarded

Skipped: none. Discarded: nothing from a source, since the sources are topic lists; the two
`# compiler:` notes record a PEG gap (statements starting with `(`) and a tagged-template cooking
gap, and the tests are written around them rather than asserting the broken behaviour.

---

## tdd/book: Smooth MambaScript, the book as a test suite

`tdd/book/chapters.spec.mamba` turns `book/` (a MambaScript 2.0 port of Smooth CoffeeScript by
E. Hoigaard, itself from Eloquent JavaScript, CC BY 3.0) into 49 tests: one that every chapter has
an expected file, then one per chapter per parser (24 chapters × 2). The "chapters" are every
`.mamba` file in `book/src`, sorted, so the data file `04-emails.mamba` is run too (it prints
nothing and has an empty expected file):

| Chapter | What it covers |
|---|---|
| 00-Foreword | a canvas drawing as a template and a tiny HTTP server |
| 01-Introduction | four ways of adding 1 to 10 |
| 02-BasicCoffeeScript | values, expressions, variables, control flow, questions a program asks |
| 03-Functions | pure functions, scope, closures, recursion, QuickCheck tests |
| 04-DataStructures | properties, objects, arrays, strings, dates, Aunt Emily's cats (reads 04-emails) |
| 05-ErrorHandling | special return values, `attempt`/`onFail`/`regardless`, `panic` |
| 06-FunctionalProgramming | forEach/reduce/map, partial application, composition; a text file to HTML (reads 06-RecluseFile.text, 06-Quote.html) |
| 07-Searching | graphs, exhaustive search, A* on Hiva Oa |
| 08-ObjectOrientation | methods, `this`, blueprints, inheritance, prototypes and their pitfalls |
| 09-RegularExpressions | searching, testing, replacing |
| 10-Circular, 10-CircularTest, 10-MathFix | a module, its user, and the pre-module script |
| 10-Modularity | the top-level environment, pollution, interfaces, code arriving as text |
| 10-SeedLife, 10-TestWebSockets, 10-WebSocketLife | pages and servers (HTTP and WebSocket) |
| A1-LanguageExtras | `consider`, `keepGoing`, pattern matching, unicode names, filters, destructuring, `=>`, `do` |
| A2-BinaryHeap, A2-BinaryHeapTest | the priority queue used by A*, and its QuickCheck tests |
| A3-Microbench | the Python/C++ comparison loops over a million numbers |
| A3-Queen | eight queens |
| A4-NoSolutions | the script that strips exercise solutions from the chapters |

Each chapter test spawns `bin/mamba` (plus `--parser peg` and `MAMBA_PARSER=peg` for the fallback
run) with `cwd` at the repo root, `input: ''`, `NODE_DISABLE_COLORS=1`, `TZ=UTC`, a 64 MB buffer
and a 60 s timeout, and asserts three things: stderr is empty, the exit status is 0, and stdout is
byte-for-byte `book/expected/<chapter>.txt`. A chapter that warns, throws, or prints one character
differently fails. The suite has a `skip` list for chapters whose output cannot be pinned; it is
empty, "so at present there are none", and the mechanisms that make that true are:

- **Randomness.** Unless `SMOOTH_LIVE` is set, `book/src/prelude/prelude.mamba` replaces
  `Math.random` with a seeded mulberry32 generator (seed 2011), so dice, random walks and
  QuickCheck draw the same numbers every run. A3-Microbench does not use `Math.random` at all: it
  has its own Park-Miller sequence (seed 42) so that the Python and C++ versions sum the same
  numbers.
- **Questions.** `prompt` and `confirm` return promises; when nobody is interactive (`SMOOTH_LIVE`
  unset or stdin not a TTY) they print the question, print `> Y` or `> <default>`, and answer
  themselves. The runner also passes an empty stdin, so a chapter could never block.
- **Servers and browsers.** `viewURL` prints `Open a web browser at: …`; `viewServer` prints
  `viewServer: would show '<title>' at http://127.0.0.1:<port>/` with an increasing port counter.
  The chapters that call `server.listen` or `ws.createServer` directly (00-Foreword, 10-SeedLife,
  10-TestWebSockets, 10-WebSocketLife) guard it with `if process.env.SMOOTH_LIVE` and otherwise
  print the page they would serve with the `<script>` body elided, plus the line telling the reader
  how to run it live.
- **Time.** 04-DataStructures replaces `make Date()` (now) with fixed moments (`make Date 2011,
  6, 14, 10, 20, 30` and others) and says so in its prose; `TZ=UTC` makes their printed form the
  same on every machine. A3-Microbench prints `Time: … s` only when live.
- **Colours and depth.** The prelude's `useColors` is `no` and the runner sets
  `NODE_DISABLE_COLORS`, so `show` (the prelude's `util.inspect` printer) and jest's own output
  never carry escape codes.
- **File system.** A4-NoSolutions expects a directory argument; the runner passes none, so the
  expected output is its two-line usage message. Nothing is written.

The expected files were produced with the command in the spec's header,
`TZ=UTC NODE_DISABLE_COLORS=1 node bin/mamba book/src/<chapter>.mamba </dev/null >
book/expected/<chapter>.txt`, and then read against what the chapter's prose says it prints; the
book README repeats the recipe for refreshing one after a deliberate change, and adds that every
chapter is also clean under `MAMBA_TYPECHECK=error bin/mamba --strict`.

**Discarded from the CoffeeScript original:** the port moved every keyword (listed in
`book/README.md`: `class`→`blueprint`, `extends`→`inheritsFrom`, `new`→`make`,
`instanceof`→`areYouA`, `switch/when/else`→`consider/when/otherwise`,
`try/catch/finally`→`attempt/onFail/regardless`, `throw`→`panic`, `for`→`forEvery`,
`break/continue`→`bail/keepGoing`, `delete`→`thanos`, the value words, `require/exports`→
`grab/share`, `console.log`→`present`), and turned the original's callback chains for questions and
QuickCheck runs into straight-line `waitForIt` code. Two places say "differs from JavaScript":
02-BasicCoffeeScript's type conversions ("MambaScript has no loose `==`. `is` never converts
types, so `no is 0` and `'5' is 5` are both false", with the JavaScript answers shown in backticks
"only to make the point") and 05-ErrorHandling's `attempt`/`onFail` sample ("`panic` with a piece
of text throws an Error that carries the text as its message, not the bare string"). Both are the
same two decisions the lang suites pin (operators, exceptions). Skipped: none.

---

## tdd/skill.spec.mamba: the agent skill stays true

`skills/mambascript/SKILL.md` and `skills/mambascript/reference.md` are the instructions an agent
reads before writing MambaScript. Six tests keep them honest against the compiler they describe:

- `has frontmatter with a name and a description`: the file starts with the `name: mambascript`
  YAML block an agent loader needs.
- `code blocks compile strictly (fast)` / `(peg)`: every ```` ```mamba ```` block in reference.md
  and SKILL.md is parsed with `typeCheck: 'error'` and compiled as an ES module under each parser.
  Today that is **one block** (reference.md lines 51-84, an Express/`fs/promises` program with a
  struct, a typed blueprint and `waitForIt`); SKILL.md's only fence is ```` ```bash ````. So the
  guard is real but narrow: if an example is added to SKILL.md in a fence that is not tagged
  `mamba`, nothing checks it. Noted in the report.
- `names only error codes that exist`: every `MSnnnn` mentioned in SKILL.md is in
  `lib/diagnostics` `CATALOGUE` (the skill tells agents which codes to expect).
- `names only mamba flags that the CLI accepts`: every `--flag` inside a `` `mamba …` `` span is in
  `mamba --help`'s output.
- `documents every fancy slug it tells the agent to use`: the `Slugs:` sentence lists more than ten
  unique slugs (`postfix-forms`, `implicit-calls`, `soak-chains`, `comprehensions`, `slices`,
  `chained-comparisons`, `do`, `yield-expressions`, `tagged-templates`, `computed-keys`,
  `labeled-loops`, `embedded-javascript`, `heregex`, `macros`, `blueprint-bodies`,
  `prototype-patching`, `consider-without-subject`), the names the Fancy tier pages on
  mambascript.org will carry.

Skipped: none. Discarded: none.

---

## What looks wrong or stale (for the report)

1. `tdd/course/javascript-errors-generators-misc.spec.mamba:90`: the differs line says
   `[countdown...]` and `f countdown...` index the value like an array; since the `Array.from`
   lowering they walk the iterator (verified). Only `[a, b] = countdown` still indexes. The
   assertions are unaffected.
2. `tdd/course/algorithms-dynamic-programming.spec.mamba:19-20`: two consecutive header lines
   say the same thing about variable-end ranges in two wordings; the first is the pre-fix one.
3. `tdd/ydkjs/types-grammar.spec.mamba:387` ("there is no `==` in MambaScript") and
   `tdd/AUTHORING.md` ("there is no `==`"): the compiler accepts `==` and compiles it to `===`
   (lang.md, operators). Either reject `==` with a hint like `===`, or say "write `is`; `==` is
   accepted and strict".
4. `tdd/ydkjs/es6-beyond.spec.mamba:185`: the test name says the `u` and `s` regex flags need
   `make RegExp`; the literals accept every flag since the same-day fix (lang.md, strings). The
   test still passes because `make RegExp` also works; the name is a day stale.
5. `tdd/ydkjs/es6-beyond.spec.mamba:155`: the tagged-template raw/cooked gap (`strings.raw`
   equals `strings`) is a recorded compiler bug, not a documented rule; it is in neither todos.md
   nor the CHANGELOG. It should be added to todos.md so it is not forgotten.
6. `tdd/skill.spec.mamba`: SKILL.md contributes zero `mamba` blocks to the compile check.
