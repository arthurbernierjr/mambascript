# Approved adversarial QA checkpoint — December 6, 2026

This checkpoint supersedes earlier completion claims. The approved checklist and reusable prompt are in the compiler repository's `docs/MAMBASCRIPT-2.0-QA-CHECKLIST.md` and `docs/QA-PROMPT.md`; findings, commands and limitations are in `docs/QA-REPORT.md`.

All **79 lessons / 589 MambaScript fences** were reviewed for native 2.0 vocabulary, protected builtin names, meaningful types, `unless`, concise conditionals, filtered named-function action loops and actual Underscore behavior. `isnt` is preferred; `aint` is taught. The live runner now supplies the shipped standard library inside its isolated stages. Token/AST checks catch nested/destructured bindings and inline output calls, distinguish code from data, and report failed analysis instead of treating it as clean.

**Acceptance:** all 14 site gates pass with zero failures or warnings: 232 pages, 1,443 strict dual-parser blocks, 89 checkpoints, 94 pages at three Chromium widths, all 25 live stages, and 454 public text assets. The strengthened course gate separately passes 832 checks. The compiler suite passes 116 suites / 2,540 tests (42 existing skips); all five project suites and generated templates pass. Per-unit ledgers and `docs/QA-BOOK-REPORT.md` distinguish runtime assertions, controlled dependencies, fragments and intentional exceptions.

The historical PDF is redacted, marked as a historical draft and excluded from the npm package. Five private PDF versions were removed from unpublished local history and local snapshot refs; published refs are unchanged. Local privacy commit `a3b70b0` contains only the sanitized PDF. Existing course and QA changes remain local and preserved. No remote push, publication or deployment occurred.

Known limits are explicit in the QA report: the existing inherited-constructor type-checker limitation has a lesson workaround; two Unit 3 architectural fragments are compile-only; three Unit 7 full hall-client journeys and real external-provider deployments are not runtime-verified. Do not replace these bounded results with a claim that every possible environment or execution path was tested.

---

# Latest checkpoint: native course review complete locally — December 6, 2026

The user's review of lesson 3.3 exposed JavaScript-style teaching patterns that compilation alone did not catch. All **79 lessons / 587 course MambaScript fences** have now been reviewed for native MambaScript 2.0 conventions, with corrected prose, a documented style policy and targeted regression checks. Lesson 3.3 uses `present`, space-separated calls, `unless` and implicit results. The review also fixed live-stage console initialization and React cleanup examples.

After these edits the site passed all **14 strict gates** with Chromium required: **1,443** strict dual-parser code blocks with zero output mismatches, **87** executable checkpoints, **94 pages at three widths**, all **25 live stages**, and the privacy and course-quality gates. The sibling site's `HANDOFF.md` and course ledgers contain the detailed evidence. No compiler implementation changed, and no remote push, npm publication or deployment was performed in this review. Older completion evidence below is superseded by this checkpoint.

---

# Latest checkpoint: MambaScript 2.0 course complete locally — December 6, 2026

The site now contains all **79 course lessons** across 12 units and renders **232/232 registry pages**. Every one of the compiler's 56 feature rows maps to documentation and written course lessons. Source lessons and verification ledgers are in the sibling site's `content/learn/` directory; see its `HANDOFF.md` for the final acceptance evidence and implementation details.

The site passed all 14 strict acceptance gates with Chromium required: 1,441 strict dual-parser code blocks, 87 executable checkpoints, all 79 lessons at three viewport widths, 25 live stages and complete documentation coverage.

This work completed the course and its local site integration. No compiler implementation changed. npm publication, remote pushes and site deployment were not performed. The older checkpoints below describe superseded missing-course states.

---

# Privacy remediation checkpoint — December 6, 2026

Public examples now use curated descriptions. Private operational details, contact metadata and selected personal media have been removed from current content and rewritten histories across all eight projects. Previously published GitHub branches received privacy-only history updates; unfinished release work remains local. See the compiler repository's `docs/PRIVACY-REVIEW.md` for verification and the limits of cache/clone removal.

This historical checkpoint was superseded by the course completion checkpoint above. Privacy constraints remain in force.

---

# Latest checkpoint: site design and ecosystem finish (December 5, 2026)

The first website work package is complete locally; see `../mambascript.org/HANDOFF.md` for the
current state. The author selected the folded-M mark. The site now renders **153/232** pages;
the only missing sources are **79 course sessions**. All 12 normal site gates pass in real Chromium;
854 code blocks compile strictly under both parsers with zero mismatches, and all 56 feature rows
map to docs. The compiler coverage gate passes too. No compiler implementation changed.

The compiler README and reference now document the verified ESM preload command as
`node --import mambascript/esm.js app.mamba` (the extensionless form fails in Node).
Follow-up: the course map now teaches MambaScript 2.0 throughout, with 79 sessions across 27
suggested weeks. Goat Cafe has been restyled to match KingChrissy's near-black and champagne-gold
design; all 45 cafe tests and strict dual-parser checks pass.
Next: write Unit 3's 19 sessions, then the remaining units in PRD order.
The older handoff below records the starting state; its missing ecosystem pages and design work
are now completed. Nothing has been pushed, published or deployed.

---

# Hand-off: MambaScript 2.0, end of the compiler phase (2026-12-06)

Read this first. It says where everything is, what is proven, what is broken, and what to do next.
The plan this work follows is `docs/PLAN-2.0.md`; the briefs every sibling repository and document
was produced from are in `docs/briefs/`.

## 1. State in one paragraph

The compiler (this repository, branch `mambascript-2.0`) is feature-complete for 2.0.
`npm run build` is green: 2534 tests pass, 42 skipped, 0 fail. The parity gate (fast vs PEG parser) is clean,
and the golden gate shows every sister file's JavaScript unchanged. Six sibling projects compile on
every build and four run their suites. **Nothing has been pushed to GitHub or published to npm; that
is the author's decision.** The four compiler problems in section 4 are fixed.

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

## 4. Open problems

The four ship-blocking compiler bugs are fixed on this branch (proved by `npm run build`:
2534 passed, 42 skipped). Nothing has been pushed or published.

- A rest `@` parameter (`constructor: (@members...) ->`) is an array member. `make` still checks each argument; a typed sibling parameter is still checked. `Object` is a built-in, so `cart :: Object = {…}` stays valid and `inheritsFrom Object` does not crash.
- A `return` inside a generator's tail loop, and a tail loop that does not yield, stay statements. A tail loop that yields and does not return still collects through `yield*`.
- A mixed list is reported as "a list of mixed values (Int, String)". The fix suggests `Any[]`. `Mixed` is never offered as a type.
- An unknown type name is MS2010 ("Wat is not a known type"), with nearby names when there are any. A type parameter (`identity<T> :: T -> T`) is not an unknown name.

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

## 6. Next: mambascript.org (the author's next instruction; full brief in `../mambascript.org/HANDOFF.md`)

Verified 2026-12-06 with a real Chromium (the UI gate falls back to a DOM-only check when Chromium is
missing, and that fallback once hid a 1440px overflow, so run the browser gate before believing a
green `npm test`): `npm run build && npm test` in `mambascript.org` passes all 12 gates, 151 pages
render, 854 MambaScript blocks compile under `--strict` with both parsers, and the three link warnings
are mapped. The home route strip wraps into two rows past 18 weeks (`routeColumns` in
`build/render/path.mamba`). The goat-cafe (46) and create-mamba-app (32) suites pass, browser tests
included.

What is left:

1. **Missing sources (81 registry pages):** the 79 course sessions (`content/learn/sessions/`,
   written in the next round per `content/learn/PLAN.md`, including the Unit 3 additions 3.7–3.19), plus
   `ECO-LOADER` (bundlers: `mamba-goat-cafe/tools/mamba-loader.js` is the loader to document) and
   `ECO-EDITORS` (Atom package `language-mambascript` 0.2.0, VS Code extension, `mamba --json`).
   `npm test -- --strict` in the site repo fails until these exist; that is intended.
2. **Deployment** is not set up. The site serves `public/` with Express 5 on port 31999
   (`server.mamba`). Ask the author where it is hosted before doing anything outward-facing.

After the site: the course sessions (`content/learn/PLAN.md` is the PRD), then KofuJS from its
specification (`mambascript.org/content/ecosystem/kofujs.md`).

## 7. Things to ask the author, not decide

- Publishing 2.0.0 to npm and pushing the branches to GitHub.
- Where mambascript.org is deployed.
- Whether any item of section 4's "smaller" list should land in 2.0 rather than 2.1.
