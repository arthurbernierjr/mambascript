# Compiler performance notes

Measured with `npm run profile` (stage split + CPU profile over `src/` and
`examples/`, 55 files, 410 KB) and `npm run bench`. Numbers are from one
desktop (node 24); ratios are what matter.

## Where the time goes (2026-12-05)

| | before | after | what changed |
|---|---|---|---|
| full compile, whole corpus | 183 KB/s | 584 KB/s | |
| parse | 1% | 3% | nothing: the hand-written parser was already 15 MB/s |
| optimise | 49% | 28% | `envEnrichments` cached per node |
| type walk | 12% | 14% | `@` no longer deep-copies the member list; inherited members shallow-copied |
| compile (CS AST to JS AST) | 33% | 38% | scope extension returns the same array when nothing is new; `declarationsNeededRecursive` memoised for `generateSymbols` |
| codegen (escodegen + source maps) | 5% | 17% | nothing yet |

The three structural fixes were all the same shape: a per-node scan of the
whole subtree repeated at every level of a tree walk (quadratic in depth), or a
deep copy where a shared, never-mutated structure was fine.

- `src/helpers.mamba` `possibilitiesOf`: the names a subtree can declare depend
  only on the subtree, so they are computed once (WeakMap keyed by node). Nodes
  are never mutated structurally once built; the optimiser replaces nodes with
  fresh objects.
- `src/type-walker.mamba` `walkThis`: `this.typeAnnotation.properties` is a
  shallow copy of the scope's member list; the entries are shared because the
  checker clones an annotation before mutating it everywhere else.
- `src/functional-helpers.mamba` `extendScope`: `union` that returns `listA`
  itself when `listB` adds nothing. Only for lists that are never mutated in
  place (`inScope` in both walks, `declaredSymbols`); `usedSymbols` is pushed to
  and keeps the copying `union`.
- `src/compiler.mamba` `declarationsNeededRecursiveMemo`: cached per JS node,
  used only by `generateSymbols`, which asks on finished subtrees (generated
  symbols already renamed). The compile walk keeps the uncached function
  because its GenSyms are still unnamed.

## Rules for the next round

- Profile first: `npm run profile` (or `node scripts/profile.js --compiler
  lib.scratch` for a scratch build). Change one thing per commit.
- Output must not change: the build's compat step runs `scripts/compat.js
  --golden lib`, byte-comparing generated JavaScript and type warnings of the
  committed compiler and the new one over every sister project; `npm run build`
  also requires `src/` to compile identically (fixpoint) and runs the sister
  suites. An intended output change is listed in `scripts/golden-allow.txt`.
- `scripts/perf-gate.js` keeps the floor (`MIN_FULL_KBPS`) under what CI
  runners reach.

## Remaining levers

Roughly in order of the current profile: garbage collection (9%, fewer
short-lived arrays in the walks), `SourceNode` building in `MS.js` when no
source map is wanted (6%), the optimiser walk's `in$` scans over
`listMembers` and `ancestry.unshift/shift` (6%), `Nodes.instanceof` (6%, now
mostly the switch-style rule matching in the optimiser), `possibilitiesOf` and
`concat` (6%).

## Against TypeScript (2026-12-05)

`npm run bench:ts` (`scripts/bench-ts.js`) installs `typescript@5` into
`lib.bench-ts/` (never a dependency) and compiles the same programs with both:
every MambaScript file of the corpus, and the JavaScript it produces as
TypeScript's input (JavaScript is valid TypeScript, so both see a program of
the same size and shape). Best of five rounds after a warm-up.

Corpus: 126 programs, 728 KB of MambaScript; the JavaScript it compiles to (887 KB) is TypeScript's input. Best of 5 rounds after a warm-up; node v24.13.0, typescript 5.9.3, MambaScript 2.0.0, 2026-12-06.

| | MambaScript | TypeScript | how |
|---|---|---|---|
| cold start, one small file (CLI) | 69 ms | 50 ms | node itself: 17 ms |
| parse only | 18098 KB/s | 16253 KB/s | MambaScript.parse vs ts.createSourceFile |
| transpile, no type check | 539 KB/s | 2692 KB/s | full compile (typeCheck off) vs ts.transpileModule |
| compile with type checking | 467 KB/s (1560 ms) | 1110 KB/s (799 ms + 0 ms lib.d.ts) | typeCheck warn vs createProgram + getPreEmitDiagnostics + emit, skipLibCheck |
| typed program, checked compile (same annotated program in both languages) | 3.87 ms | 114.80 ms (+ lib.d.ts once) | scripts/bench/typed.mamba vs typed.ts, 20 compiles per round |
| resident memory after the checked run | 629 MB | 687 MB | same process, TypeScript measured after MambaScript |

Reading the table: the two parsers are equally fast. TypeScript's
`transpileModule` is five times faster than a MambaScript compile with the
checker off, because MambaScript's back end (optimiser, scope analysis, the
CoffeeScript-style lowering to ES5 and escodegen) does more work per
kilobyte than TypeScript's type-stripping emit. With type checking on the gap
is 2.4x; TypeScript's checker is far more thorough, and its standard library
load (`lib.d.ts`) is skipped here, which is why its first checked compile in a
real project costs a few hundred milliseconds more than the table shows. Cold
start favours `tsc` by 20 ms. The typed-against-typed row is the one small annotated program
(`scripts/bench/typed.mamba`, `scripts/bench/typed.ts`: the same order service, annotation for
annotation) compiled with checking twenty times per round: there TypeScript's fixed cost per program
(creating the program and the checker) dominates, so MambaScript is faster by about thirty times
for one file, while over a whole corpus TypeScript wins as the table shows. The honest summary: TypeScript is the faster
compiler; MambaScript is fast enough that a full build of a real application
(the 15-file API corpus used in this benchmark) takes a fraction of a second, and its
parser is not the bottleneck. The next lever is the back end
(`docs/perf.md`, "Where the time goes").
