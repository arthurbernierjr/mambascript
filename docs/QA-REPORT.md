# MambaScript 2.0 adversarial QA record

Review date: December 6, 2026. This record supersedes earlier course-completion claims. The approved standard is `MAMBASCRIPT-2.0-QA-CHECKLIST.md`; the reusable review instructions are in `QA-PROMPT.md`.

## Scope and judgment

All 79 course lessons were reviewed against the approved language and teaching rules. Their 589 MambaScript fences compile strictly with both parsers and identical output. Native vocabulary, protected builtin bindings, useful types, negative guards, concise conditional results, filtered named-function action loops and actual bundled Underscore operations are now the recommended forms. `isnt` is preferred; `aint` is taught as an alias.

Correctness is tied to the behaviors and environments recorded below. Definition-only execution, architecture fragments and controlled external services are explicitly distinguished from complete integration tests. Compatibility demonstrations, external property names, generated JavaScript, algorithm implementations, required grouping and meaningful early/void returns are intentional exceptions.

## Findings corrected

- Replaced `_` discard, parameter and destructuring bindings; protected `present` and `complain` too. Corrected the reported 3.3 example and its explanations.
- Reworked JavaScript-style teaching into native MambaScript 2.0. Added meaningful domain and function types, standard-library data operations, `unless`, `otherwise` and filtered named action loops.
- Corrected library claims about mutation, callback signatures, empty results, tie handling, property-name shortcuts and deep copying. Added counterexamples and assertions rather than assuming similarly named APIs behave alike.
- Verified error semantics: a literal/interpolated `panic` string constructs an Error, while a string variable is thrown as a value. Helpers requiring Error objects retain `panic make Error message`.
- Fixed live stages that could compile `_` references but lacked the standard-library runtime. Each affected isolated stage now loads the shipped library locally; a regression executes the generated script without any ambient `require`.
- Corrected public example constructor arguments, field types and tagged-template behavior. Executed all 100 feature demonstrations against their documented outputs, including the revised object-key loops and Decision renderer.
- Added token/AST-based style checks with adversarial regressions for data versus code, nested bindings, destructuring and runtime boundaries. Compilation remains a separate gate.
- Fixed a date-macro regression test that compared yesterday's cached compile-time value to today's date. It now compiles during the assertion with both parsers.
- Caught and repaired three string-literal corruptions introduced by the temporary vocabulary migration script; corrected its replacement handling and checked affected source fences against their originals.
- Restricted the npm package to explicitly listed public reference documents. The historical PDF and internal handoff/audit documents are excluded. The PDF is preserved with private paths permanently redacted and a historical-draft notice. Its examples and roadmap are not approved as the current reference.

## Verification

| Area | Result |
|---|---|
| Course | 79 lessons; 589 strict dual-parser fences; 89 executable checkpoints |
| Unit 3 | 333 fences, 38 checkpoints, 9 real browser stages; module companions and CJS/ESM loaders checked |
| Units 1, 2, 4–8 | 171 fences, 32 checkpoints, 16 DOM stages, 4 React flows; backend/model and dojo checks |
| Units 9–12 | 85 fences, 19 checkpoints, 31 focused checks including 900 seeded algorithm cases |
| Compiler | Full regression suite: 116 suites, 2,540 passed, 42 pre-existing skipped tests |
| Book and examples | 24 chapters and 25 programs strict/parity checked; 49 book output expectations; all 25 example harness executions |
| Public references | 143 strict/parity fences; all 100 feature demonstrations match documented output |
| Cookout | 66 tests pass |
| Goat Cafe | 49 tests pass |
| Static example sites | 75 tests pass, including real browser visual tests |
| Playground | 14 tests pass |
| Project generator | 34 tests pass, including installation, strict checks and tests inside all three generated templates |
| Package inventory | `npm pack --dry-run --json` confirms only the seven allowed public Markdown reference documents under docs |

The four project `npm run check` commands also passed: Cookout 44 files, Goat Cafe 51, static sites 23 and generator 6, with strict types and both parsers. The site examples gate independently rechecks 104 application source files. Local servers and Chromium require process/network permissions; sandbox-denied attempts were rerun successfully with those permissions, not counted as product failures or passing tests.

`MAMBA_SITE_REQUIRE_BROWSER=1 npm test -- --strict` passed all 14 site gates with zero failures or warnings: 232 rendered pages; 1,443 strict dual-parser blocks with zero mismatches; 89 executable checkpoints; 94 pages at 1440, 834 and 390 pixels in Chromium; all 25 live stages; 454 public text assets inspected. The separate inventory identifies 25 contextual fragments and 20 intentional skipped blocks; they are not presented as fully executed programs.

After the independent adversarial review of the checker, the updated course gate passed 832 checks over all 589 course blocks. Six dedicated checker tests pass, and the checker plus date-macro tests pass under PEG (11 tests). The full compiler suite was rerun after these checker changes and passed as listed above. The actual preview's corrected 3.3 destructuring example was also run successfully.

The final README/editor closure check verified all seven README MambaScript fences and all 38 editor snippet expansions with strict type checking under fast and PEG, with byte-identical output and no protected-binding or legacy-keyword findings. Snippet fragments were checked with explicit surrounding code and illustrative cursor/body values; this is a compile check, not an editor insertion test. The CommonJS require-hook demonstration is explicitly labeled JavaScript. Existing snippet triggers are preserved, and `console.error` remains an intentional error-channel API. The extension has no npm test script; both repository diff checks passed.

After those README changes, the complete 14-gate site command was rerun successfully in 250.3 seconds. The final run includes the strengthened 832-check course gate and 1,120 browser checks, with zero failures or warnings. The rendered inventory now contains 1,443 MambaScript blocks because the CommonJS demonstration is correctly classified as JavaScript.

## Evidence and limits

The site's `content/learn/ledger/` directory records reviewed lessons, rule IDs, runtime evidence and exceptions. `unit-3.md` records all 333 panels individually, including two compile-only multi-file architecture fragments and uncalled dynamic-import paths. `QA-BOOK-REPORT.md` records book, examples and reference coverage, including controlled HTTP/DOM examples and compile-only reference fragments.

One existing type-checker limitation is reproduced in the Unit 3 ledger: a typed child constructor forwarding to a differently typed parent constructor can be checked against the child's signature. The lesson uses checked typed fields and an unannotated forwarding constructor; this review does not claim that compiler limitation is fixed.

Three Unit 7 Playwright journeys compile and are discovered; complete hall-client journey execution remains unverified. The actual site stages, four React flows and backend/model behavior were tested separately.

No live payment, paid AI provider, cloud deployment or learner account was operated. External URLs were inventoried, not all fetched. The historical PDF needs regeneration before publication. Decoding historical PDFs found five guide versions with private paths; none were reachable from published branches. No remote push, publication or deployment was performed. The newly discovered PDF disclosure was removed from unpublished local history and exact local review refs; published refs are unchanged. The sanitized historical PDF is the sole file in local privacy commit `a3b70b0`. All 634 existing working-file byte/mode states were preserved through that cleanup.

The final privacy audit also confirmed that all five private guide blobs are absent from Git object storage and reflogs. The approved targeted cleanup preserved unrelated recovery data, passed full Git integrity checks and removed sensitive temporary copies. The remaining PDF objects contain no detected private home paths. See `PRIVACY-REVIEW.md` for the scope and compressed-content limitations.
