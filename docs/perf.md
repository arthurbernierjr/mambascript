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
