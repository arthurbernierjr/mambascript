# The MambaScript test suite, documented

One page per area. Each explains, suite by suite, what the tests cover, what each assertion protects,
every skipped test with its sourced reason, and everything the 2.0 port dropped or rewrote and why.

## Pages

- [lang.md](lang.md): the 26 conformance suites in `tdd/lang`, written for 2.0; the specification of
  the language, run under both parsers.
- [legacy-language.md](legacy-language.md): the 22 language suites inherited from CoffeeScript Redux
  through 0.x (`tdd/legacy`), the harness that resurrected them, and every expectation 2.0 changed.
- [legacy-types-and-repl.md](legacy-types-and-repl.md): the 0.x type walker catalogue, the
  acceptability unit test and the REPL suite (`tdd/legacy/{type-walker,type-checker,repl}`).
- [classic.md](classic.md): the one-directory-per-topic jest suites (`tdd/<area>/test.spec.mamba`)
  from 2020-2026, the 2.0 library surface (Decision, MambaView, `_`, the require hook, the keywords)
  and `tdd/compiler/regressions`.
- [corpora.md](corpora.md): the real-program corpora: the interview-prep course, You Don't Know JS
  book by book, the Smooth MambaScript book run end to end, and the agent skill.
- [gates.md](gates.md): the parser specs and parity harness, the diagnostics snapshots, the golden
  JavaScript baselines, and the script gates (sister-site compat, coverage matrix, performance).

## Totals (`npx jest --silent --json`, 2026-12-05, default parser)

| Area | Files | Tests | Pending | Page |
|---|---|---|---|---|
| Conformance (`tdd/lang`) | 26 | 859 | 1 | lang.md |
| Legacy language (`tdd/legacy`) | 22 | 315 | 21 | legacy-language.md |
| Legacy types and REPL | 3 | 298 | 14 | legacy-types-and-repl.md |
| Classic suites | 18 | 211 | 6 | classic.md |
| Corpora (course, ydkjs, book, skill) | 39 | 717 | 0 | corpora.md |
| Gates (parser, errors, golden) | 7 | 160 | 0 | gates.md |
| **Total** | **115** | **2560** | **42** | |

2518 passing, 42 pending, 0 failing. (The brief that commissioned these pages counted 46 pending; the
run above, on the committed tree, reports 42, and every one is listed in its page.) Under
`MAMBA_PARSER=peg` one more is pending, 43: the PEG-only `generics` skip in the type walker. Many more
tests carry a parser guard (`if parser is 'fast'`) and show as passing; lang.md lists them.

To reproduce: `npx jest --silent --json --outputFile=/tmp/jest.json`, then count
`testResults[].assertionResults[]` by `status`.

## How to read these pages

**Order within a suite.** Every suite section follows the same order: **Covers** (the feature, named
as `docs/reference.md` and `docs/coverage.md` name it, with the test count), **the tests** (grouped;
each test name quoted, with what it asserts and what a user would see if it regressed), **Skipped**,
**Discarded or changed**. Where a test pins a MambaScript rule that differs from CoffeeScript or
JavaScript, the section says so and names the reference section.

**Sources.** A skip or discard reason is never paraphrased from memory. It is one of: the skip
comment in the file (quoted), the commit that introduced or changed the test (hash and message
quoted), a `todos.md` entry, or the CHANGELOG 2.0.0 Breaking/Changed sections. "Pre-existing" means
the skip was already in the 0.x or Redux file; `git show 7109876d^:<old path>` shows the original of
every legacy suite.

**"Today".** Where a page says what a skipped test does *today*, the skipped body (or the program it
quotes) was re-run by hand with the committed compiler (`bin/mamba`, usually with `--strict` and with
`--parser peg`) while the page was written. That is how several skips were found to pass already and
several "Currently syntax error" comments were found to be stale. These verdicts are the actionable
part: each page ends with, or its skip table carries, an "un-skip?" answer.

**Pending versus guarded.** Jest's "pending" counts only `test.skip`/`it.skip`. A test that does part
of its work only under one parser (`if parser is 'fast'`, `return unless parser is 'fast'`) passes
and is not pending; those guards are inventoried in lang.md and gates.md, and every one is a recorded
PEG gap.

**"Differs from JavaScript".** In the corpora, a line starting `# differs from JavaScript:` marks
where a ported lesson asserts MambaScript behaviour instead of the source's. corpora.md quotes or
summarises every one; they are the raw material for the Hard Parts pages.

**What looks wrong.** Each page ends with (or flags inline) assertions that look like bugs, stale
comments and weak tests. They are findings, not fixes: these pages change no test.
