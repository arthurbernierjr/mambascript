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

## Against TypeScript

The two command-line programs compiled matching typed order services. The benchmark
checked both exit codes, ran both outputs and compared the printed reports. On this
machine MambaScript finished that small job sooner. TypeScript processed the larger
corpus faster.

| Local measurement | MambaScript | TypeScript |
| --- | ---: | ---: |
| Fresh CLI process, typed order service | 80 ms | 251 ms |
| Parse only | 17,345 KiB/s | 15,359 KiB/s |
| Emit without checking | 425 KiB/s | 2,354 KiB/s |
| Corpus with diagnostics and emit | 2,049 ms | 866 ms |
| Typed order service, compiler API | 4.49 ms | 120.40 ms |

Each number is the best of three rounds after warmup on Node 24.13.0 with
the local MambaScript 2.0.1 development build and TypeScript 5.9.3 on December 13, 2026.
The typed API test builds a fresh program 20 times per round. It includes TypeScript's
standard library setup. It does not measure incremental editor performance.

The corpus uses 127 MambaScript sources (752 KiB) and feeds their generated
JavaScript (914 KiB) to TypeScript as TypeScript source. That produced 831
TypeScript diagnostics. This measures throughput on different inputs with
different checks. Use the typed pair for a comparison where both programs
compile cleanly. Run `npm run bench:ts -- --rounds 3` in the compiler checkout
to repeat the experiment with the examples available locally.
