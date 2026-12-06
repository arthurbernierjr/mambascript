# Hand-off: MambaScript 2.0, end of the compiler phase (2026-12-06)

Read this first. It says where everything is, what is proven, what is broken, and what to do next.
The plan this work follows is `docs/PLAN-2.0.md`; the briefs every sibling repository and document
was produced from are in `docs/briefs/`.

## 1. State in one paragraph

The compiler (this repository, branch `mambascript-2.0`) is feature-complete for 2.0 and committed.
`npm run build` is green: 2522 tests pass, 42 skipped, 0 fail; the whole suite passes under the
fallback parser too (`MAMBA_PARSER=peg npx jest`). The parity gate (fast vs PEG parser) is clean,
and the golden gate shows every sister file's JavaScript unchanged. Six sibling projects compile on
every build and four run their suites. **Nothing has been pushed to GitHub or published to npm; that
is the author's decision.** Four open compiler problems remain (section 4), one of them a regression
introduced on 2026-12-06. Fix them before shipping.

## 2. The repositories (all under `<workspace>/`)

| Repo | What it is | Branch | Tests |
|---|---|---|---|
| `mambascript` | the compiler, docs, corpora | `mambascript-2.0` | `npm run build` (everything), `npx jest` |
| `mambascript.org` | the site: generator in `build/`, content in `content/`, registry `SITEMAP-AND-USER-STORIES.md` | `main` | `npm run build`, `npm test` (11 gates) |
| `mamba-cookout` | Express 5 API in MambaScript | `main` | `npm test`, `test:peg`, `test:strict` |
| `mamba-goat-cafe` | full-stack rebuild of goat-cafe | `main` | `npm test` (46, incl. Playwright) |
| `mamba-sites` | kingchrissy, Eleven28, Devonie rebuilds | `master` | `npm test` (parity + ~10 min visual) |
| `create-mamba-app` | project generator (static/fullstack/api) | `main` | `npm test` (32) |

Sister wiring is `SISTERS` in `scripts/lib.js`.

## 3. How to work on the compiler (rules that cost hours when broken)

- `src/*.mamba` is compiled by the committed `lib/`. Do not use a new syntax inside `src/` until a
  build has shipped it.
- Iterate on a scratch copy, never into `lib/` directly (that corrupts the running compiler):
  ```bash
  rm -rf lib.scratch && cp -r lib lib.scratch
  bin/mambascript --js --bare --no-typecheck -i src/compiler.mamba > lib.scratch/compiler.js
  node -e "require('./scripts/lib.js').genParser('lib.scratch')"   # after grammar.pegjs changes
  MAMBA_LIB=lib.scratch npx jest tdd/lang
  node scripts/compat.js --compiler lib.scratch --golden lib --golden-allow scripts/golden-allow.txt
  node scripts/parity.js
  ```
- Ship with `npm run build`. It runs the fixpoint, parity, compat + golden gates under both parsers,
  swaps `lib/`, then runs jest, the coverage matrix and the sister suites, and rolls back on failure.
  When the build fails after the swap, run `MAMBA_LIB=lib.stage2 npx jest` to test the new build
  without swapping.
- Intended output changes to sister files go in `scripts/golden-allow.txt` for one build; empty it
  again (keep the 4-line header) before committing.
- Any change to the fast parser needs the same change in `src/grammar.pegjs`. Otherwise add the
  file to `tdd/parser/parity-exceptions.txt` with a reason.
- A new diagnostic code goes in `src/diagnostics.mamba` (`CATALOGUE`), gets a case in
  `tdd/lang/error-messages.spec.mamba` whose `fixed` program compiles, and usually a
  `tdd/errors/<name>.mamba` fixture.
- **Trap:** the error snapshot runner writes a missing `.expected.txt` and passes. Before
  committing, open every new `.expected.txt` and check that it is an error and not `(accepted)`.
- Spec helpers live in `tdd/lang/_support.mamba` (`first`, `evaluate`, `code`, `rejects`, `agree`).
  Inside spec strings write `\#{`, not `\\#{`. A `describe`/`it` body whose last line is not an
  `expect` must end with `return`.
- Pitfalls of the language itself, verified: `tdd/AUTHORING.md`.

## 4. Open problems: fix these before shipping

All four reproduce on the committed compiler (commit `63bfe0d`). Repros run with:
`node -e 'const MS=require("./lib/module"); MS.compile(MS.parse(SRC,{typeCheck:"error",raw:true}),{bare:true})'`.

### 4.1 REGRESSION (introduced 2026-12-06): a rest `@` parameter gets a false "has no member"
```mamba
blueprint Guild
  constructor: (@members...) ->
  size: -> @members.length
```
→ `TypeError  Guild has no member members` (MS2009) under `--strict` (a warning in the default
mode). Cause: the MS2009 member rule (commit `efdff13`) collects constructor `@` parameters in
`walkClass` (`src/type-walker.mamba`, the `addInstanceMember` loop over
`node.ctor.expression.parameters`). It unwraps `DefaultParam`, but not `Rest`, whose target is
`param.expression`. Fix: `target = target.expression if target instanceof MS.Rest` before the
`MemberAccessOp`/`This` test. Then add a case to the MS2009 tests in
`tdd/lang/types.spec.mamba`. The same loop also builds the synthesised constructor type: check
that a rest `@` parameter types its argument as an array there.

### 4.2 Crash: `return` inside a loop that ends a generator
```mamba
take = (s, c) ->
  forEvery v from s
    yield v
    return if c is 0
```
→ internal error `expr: Cannot use a ReturnStatement as a value …` (the old uncoded message, not a
diagnostic). Cause: a tail-position loop in a generator is collected through
`yield* function* (accum$) {…}` (`generatorify` / `expr()` in `src/compiler.mamba`). A `return`
inside the loop body cannot be turned into a value. Fix: when a generator's tail loop contains a
`return` (or does not yield), do not collect it; compile it as a statement. The reference already
tells users to end generators with an explicit `return`.

### 4.3 Wrong Fix line for mixed lists
`xs :: Int[] = [1, 'two']` reports "… but this value is Mixed[]". Its Fix suggests `xs ::
Mixed[]`, which is itself rejected ("declared as Mixed[], but this value is Mixed[]"). `Mixed` is an
internal name (`compareAsParent` in `src/type-scope.mamba`) and must never be offered as a type.
Fix: in the mismatch renderer (`typeMismatch` / `reportMismatch` in `src/type-checker.mamba`), when
the right side is `mixed`, word the headline as "a list of mixed values (Int, String)" and suggest
`Any[]` or making the values agree.

### 4.4 Unknown type name gives MS2001, not a clear message
`x :: Wat = nothing` reports "x is declared as Wat, but this value is Null". It should say that
`Wat` is not a known type (a struct, blueprint or built-in), with the list of near names. Add a
code (next free: MS2010) where annotations are resolved (`resolveType` in
`src/type-resolver.mamba` returns the bare node for an unknown name).

### Smaller, already recorded in `todos.md` (decide per item; none blocks shipping)
- Tagged templates: escapes in the raw strings are emitted cooked (`raw"a\nb"`).
- PEG fallback gaps: one-line generic declarations, `make(X)`, `await`/`async` hints, implicit
  call on a leading-dot line, statements starting with `(`. The PEG is deprecated for removal next
  release.
- Chained soaks evaluate the middle link twice (`a?.b?.c`). **Deferred to 2.1 by the author.**
- Leading-dot chaining past a trailing callback (`.map (x) -> x` then `.filter`).
- Native output target (ES2020 `?.`/`??`, `let`/`const`, `**`, native `class` so `inheritsFrom` an
  ES6 class can call `super()`).
- `super message` inside `blueprint X inheritsFrom Error` leaves `message` empty (ES5 lowering;
  documented workaround `@message = message`).

### Test-suite findings (from `docs/tests/*.md`, not fixed)
- Can be un-skipped today: 9 of the 12 type-walker skips, 4 legacy-language skips, 2 classic skips
  (lists in `docs/tests/legacy-types-and-repl.md`, `legacy-language.md`, `classic.md`).
- Two checker gaps not yet in `todos.md`: the number of constructor arguments is not checked
  against a `constructor :: …` annotation, and a method body ending in an assignment is not checked
  against the declared return type.
- `parse.spec` dropped 9 heredoc assertions that pass today; restore them.
- CI never runs the sister compat/golden gates, the coverage matrix (it runs only when `lib/`
  changes) or `MAMBA_TYPECHECK=error`.
- The parity exception for `tdd/errors/tagged-backtick.mamba` is stale.
- Code coverage of `lib/` over the suite is 79% of statements (compiler 94%, type walker 96%,
  optimiser 83% with 66% of branches). Branch coverage in the optimiser and the diagnostics renderer
  is the soft spot.

## 5. What is done (so you do not redo it)

- Language features of the plan (Part A), error renderer and catalogue (A.9), the type-checker
  fixes of 2026-12-06 (branch values, mixed lists, `implements` MS2008, constructor parameter
  types, instance `@` members, `@` in callbacks, generics, nested array types, unknown members
  MS2009), `super args...`, `await`/`async` hints, `//` MS1025.
- Tests: `tdd/lang` (conformance), `tdd/legacy` (695 0.x tests), `tdd/course`, `tdd/ydkjs`,
  `tdd/book` (Smooth MambaScript in `book/`), `tdd/golden`, `tdd/errors`, `tdd/parser`,
  `tdd/skill.spec.mamba`; `docs/coverage.md` with its build gate.
- Docs in this repo: `docs/reference.md`, `docs/features.md` (100 features, Explanation &
  Demonstration, all verified), `docs/vs-coffeescript.md`, `docs/vs-iced-coffeescript.md`,
  `docs/vs-typescript.md`, `docs/perf.md`, `docs/tests/*.md` (what every test proves, every skip and
  discard sourced), `CHANGELOG.md` (one consolidated 2.0.0 entry), `todos.md`, `tdd/AUTHORING.md`,
  `skills/mambascript/`.
- Benchmarks: `npm run bench:ts` (corpus and a typed-against-typed pair in `scripts/bench/`).

## 6. Next: mambascript.org (the author's next instruction)

The site repo builds and its 11 gates pass. 140 of the registry's pages render. What is left:

1. **Rebuild against the newest compiler docs.** `docs/features.md`, `vs-coffeescript.md`,
   `vs-iced-coffeescript.md` and `docs/tests/*.md` now exist; the site registers them as `R-FEATURES`,
   `R-VS-CS`, `R-VS-ICED`, `R-TESTS*` (`build/pages/ref.mamba`, `docOrNote`). Run `npm run build`
   in `mambascript.org`. The last build reported 5 MambaScript blocks that did not compile; they came
   from a half-written `features.md` and should clear now. Confirm, and fix any that remain at the
   source.
2. **Missing sources (81 registry pages):** the 66 course sessions (`content/learn/sessions/`,
   written in the next round per `content/learn/PLAN.md`, with the Unit 3 additions 3.7–3.19), plus
   `ECO-LOADER` (bundlers: `mamba-goat-cafe/tools/mamba-loader.js` is the loader to document) and
   `ECO-EDITORS` (Atom package `language-mambascript` 0.2.0, VS Code extension, `mamba --json`).
   `npm test -- --strict` in the site repo fails until these exist; that is intended.
3. **Three remaining link warnings:** `R-KEYWORDS` links `docs/reference.md`, `EX-CAFE` links
   `../../goat-cafe`, `ECO-COMPILER` links `../mambascript-vscode-extension`. Map them in the
   generator's compiler-repo link map or to GitHub URLs.
4. **Deployment** is not set up. The site serves `public/` with Express 5 on port 31999
   (`server.mamba`). Ask the author where it is hosted before doing anything outward-facing.

After the site: the course sessions (`content/learn/PLAN.md` is the PRD), then KofuJS from its
specification (`mambascript.org/content/ecosystem/kofujs.md`).

## 7. Things to ask the author, not decide

- Publishing 2.0.0 to npm and pushing the branches to GitHub.
- Where mambascript.org is deployed.
- Whether any item of section 4's "smaller" list should land in 2.0 rather than 2.1.
