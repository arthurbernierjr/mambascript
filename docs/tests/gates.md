# The gates: parser checks, diagnostics snapshots, golden output, compatibility, coverage, speed

The other pages document suites that test the language. This page documents the checks that test
the compiler as a product: that the two parsers agree, that every error renders the same way, that
the generated JavaScript does not drift, that the sister sites still compile, that every feature
has a page, a test and an example, and that the fast parser stays fast. For each gate: what it
runs, where it runs, what it proves, and what it would miss.

**Totals (jest, 2026-12-05):** the jest-run gates are 7 files and 160 tests, all passing, none
pending: `tdd/parser/lexer` 16, `parse` 13, `positions` 2, `tables` 4, `parity` 2;
`tdd/errors/errors` 53; `tdd/golden/golden` 70 (35 programs × 2 parsers). The script gates are not
jest tests.

## Where each gate runs

| Gate | `npm test` | CI (`ci.yml`) | `npm run build` | Nightly | By hand |
|---|---|---|---|---|---|
| tdd/parser/* specs | yes | yes, twice (default and `MAMBA_PARSER=peg`) | yes (jest after the swap) | | |
| `parity.spec`: examples, src, smoke + `tdd/parser/errors` | yes | yes | yes | | |
| `scripts/parity.js` over src, examples, **tdd**, smoke, `--errors` | | yes (step "Parser parity") | parity gate (byte-identical src/ under both parsers, then `--errors` over the default corpus: repo plus sisters) | with `--fuzz 3 --quick` | `npm run parity` |
| tdd/errors snapshots | yes | yes | yes | | |
| tdd/golden baselines | yes | yes | yes | | `npm run golden` |
| `scripts/compat.js` (sister sites, `--golden lib`) | | runs, but **skips**: CI has no sister checkouts | yes, both parsers, before the swap | | |
| `scripts/coverage-matrix.js` | | **no** | only after a swap that changed `lib/` | | `npm run coverage` |
| `scripts/perf-gate.js` | | yes (job `perf`, Node 24) | | | `npm run perf-gate` |
| Fixpoint, smoke, `check:sync`, `vendor:verify`, `check:deps` | | yes | fixpoint and smoke | | |

Two consequences the reader should hold on to. First, **nothing in CI checks that the sister sites
compile or that their output is unchanged**: `compat.js` prints "no sister projects found …;
skipping" and exits 0 when `../mambascript.org` and the others are absent, which they always are on a
runner. That gate exists only on the author's machine, inside `npm run build`. Second, **the coverage
matrix is not run by CI at all**, and `npm run build` runs it only on the path that swaps a new
`lib/` (the `--no-swap` path and the "lib/ already matches the build; nothing to swap" path both
return before it). A docs change that breaks a row passes CI.

---

## tdd/parser/lexer.spec.mamba (16 tests)

**Covers:** `src/lexer.mamba`, the hand-written lexer behind the fast parser: layout tokens, string
and regex modes, the space-before flag implicit calls depend on (reference "Indentation and lines",
"Parsers").

- *Indentation* (6): `turns indentation into INDENT / DEDENT pairs with a NEWLINE after each DEDENT`;
  `closes several levels at once and at the end of input`; `ignores blank lines and comment-only
  lines`; `rejects ambiguous dedents with the line and column` (a dedent to a column between two
  open levels is a `SyntaxError` "indented more than the block it ends", line 3: the 2.0 strict
  indentation rule); `closes open indentation before a closing
  bracket`; `treats CRLF like LF and keeps columns`.
- *Strings* (3): nested interpolation produces the right START/PIECE/INTERP token nesting; single
  quotes decode escapes and leave `#{` alone; heredoc data keeps its indentation for the parser to
  strip.
- *Regex versus division* (4): a regex at the start of an expression (`/a[/]b/gi`, with a `/` inside
  a class); division after a value, including the two oddly spaced cases from Redux (`a[1]/ 1`,
  `f(a /b)`); `a /b/ c` is an implicit call with a regex argument; heregexes drop comments and keep
  classes.
- *Spacing and words* (3): the space-before flag (`a -b` versus `a - b` versus `a-b`, the
  distinction between a call with a negative argument and a subtraction); `reserves the 2.0 keywords
  and keeps contextual words as identifiers` (`consider` is `SWITCH`; `own`, `from`, `module` stay
  identifiers; `orElse`, `onFail`, `on`, `nothing`, `no` map to `ORELSE`, `CATCH`, `TRUE`, `NULL`,
  `FALSE`); `reports unclosed brackets with the opener`.

**Proves:** the token stream the fast parser sees, at the level where most of its historical bugs
lived (implicit calls, regex/division). **Misses:** the PEG path (it has no separate lexer: the
preprocessor feeds the grammar), and anything about trees; those are parse.spec and parity.

## tdd/parser/parse.spec.mamba (13 tests)

**Covers:** parser acceptance, run under both parsers (`describe.each`, 5 `it` × 2) plus 3 behaviour
tests compiled by the default parser.

- `accepts the basics`: empty program, `0`, `@`, the two division cases, twenty nested parentheses,
  twenty `+` prefixes, a CRLF `if`.
- `accepts keywords as implicit object keys, like the PEG parser` (added in `c34fd0e`): `label for:
  'email', 'Email'`, `f if: 1, b: 2`, `f when: 1, else: 2, switch: 3`, `f a, class: 1`. MambaView
  templates write `label for: …`; the fast parser had rejected it.
- `rejects broken input`: `0+`, an object literal whose second key dedents to between two levels, an
  `else` dedented below its `if` (strict indentation; see tdd/parser/errors below).
- `keeps raw text and positions`: `raw` of the program and of `0x0`; line 2, column 3 for the body;
  offset 10 **or** 11 (the PEG measured offsets in the preprocessed text, one marker character
  further; the fast parser measures the original source).
- `parses every 2.0 keyword form`: one program that uses `grab … from`, `nothing`, `missing`, `has`,
  `exists`, `orElse`, `aint`, `consider`/`when`/`otherwise`, `forEvery`, `keepGoing`, `bail`, `make`,
  `attempt`/`onFail`/`regardless`, `panic`, `complain`, `waitForIt`, `waitForAll`, `share`.
- Behaviour: `tolerates inconsistently indented object literals and if statements` (deeper
  indentation that is consistent within its block is fine), `strips leading spaces in heredocs`,
  `strips leading spaces in heredocs with interpolations`.

**Discarded in the port.** The file was ported in `4c43d51` ("Hand-written lexer and parser") from the
Redux suite `tdd/parser/parser.mamba`, which is still in the repository but is not a `.spec` file and
never runs. Every test of the original has a counterpart, with two reductions:

- The heredoc tests kept 3 of the original's 4 `'''` layouts, 1 of 4 `"""` layouts, and 3 of 8
  interpolated layouts. The nine dropped assertions (closing delimiter at the content's indentation,
  at the enclosing block's indentation, and a content line outdented below the others, for each
  quote style) were re-run by hand inside an indented block for this page: **all nine pass under both
  parsers**. Nothing in the commit says why they were dropped; it looks like brevity. They are cheap
  and they pin the heredoc rule (the least-indented content line sets the margin) that reference
  "Strings, ranges and regular expressions" states; restore them.
- The original's offset check was exactly 11 (the PEG's preprocessed offset); the port accepts 10 or
  11 for both parsers, and `positions.spec` pins 10 for the fast parser. That is a deliberate
  loosening (the parity harness ignores offsets: `KNOWN.offsetsDiffer`).

`tdd/parser/parser.mamba` itself should be deleted: it is dead, it reads as if it were a suite, and
its content is in parse.spec.

## tdd/parser/positions.spec.mamba (2 tests)

Positions the fast parser gets right where the PEG did not (fast parser only, by design):
`keeps line numbers correct after a backslash-newline inside a string` (fixture
`tdd/parser/fixtures/backslash-newline.mamba`: the preprocessor deleted the backslash-newline, so the
PEG reported every later line one too low) and `measures offsets in the original source` (offset
10). These are the reason two entries exist in the parity exceptions file. **Misses:** nothing beyond
its two cases; positions in general are compared by the parity harness.

## tdd/parser/tables.spec.mamba (4 tests)

`src/syntax-tables.mamba` (the fast parser's operator and keyword tables) is checked against
`src/grammar.pegjs` by reading the grammar as text: `reserves exactly the grammar's keywords`
(`SharedKeywords` + `CSKeywords` + `JSKeywords`), `uses the grammar's precedence hierarchy`, `agrees
on chainable, negatable and right-associative operators`, `maps every binary operator spelling in
constructorLookup`. This is what stops someone adding a keyword or an operator to one parser only.
**Misses:** keywords that are contextual (`from`, `own`, `as`, `module`), which are not in those
alternations, and anything the grammar encodes in rule structure rather than tables. When the PEG
parser is retired this spec loses its reference and must be rewritten against a table of its own.

## tdd/parser/parity.spec.mamba (2 tests) and scripts/parity.js

**What parity compares, per file** (header of `scripts/parity.js`): "(1) node class + line + column +
leaf data for every positioned node, (2) raw text for the classes the compiler reads it from
(trailing whitespace ignored on the PEG side: a packrat artefact), (3) generated JavaScript, (4)
source map, (5) type-checker warnings, (6) for rejected files, the reported line:column." Both
parsers run from the same compiler directory, so it compares parsers, not compilers.

**The jest spec** runs two things: `produces identical results on examples/, src/ and the smoke
files` (no mismatches; more than 40 files) and `rejects every error fixture at the recorded line and
column` (the 15 files in `tdd/parser/errors`). The jest spec does **not** include `tdd/`; the CI step
"Parser parity (repo corpus and error fixtures)" does, and so does the build's differential step.
Run by hand for this page: `[parity] 318 checks: 260 identical, 0 mismatches, 51 rejected by both, 0
peg-bug, 1 skipped (ESM)`, with 7 files resolved by the exceptions list.

**Accepted differences (`KNOWN`)**, each a recorded PEG defect, not a fast-parser leniency:

- `offsetsDiffer`: PEG offsets count the preprocessor's marker characters.
- `trimPegRaw`: PEG's cached identifier nodes keep trailing whitespace in `raw`.
- `rawClasses`: raw text is compared only for the node classes the compiler and reporter read.
- `pegCrashIsBug`: a PEG failure that is not a syntax error (a `ReferenceError` from a grammar bug)
  counts as a PEG bug and the file passes if the fast parser accepts it. Today there are 0 such
  files, but the rule means a future PEG crash on valid code would be reported as a note, not a
  failure.
- A whitespace-only last line without a final newline: the PEG rejects, the fast parser accepts
  (todos.md; lang.md indentation).
- Inside a heregex, String pieces of a character class with an interpolation: positions not compared
  (grammar.pegjs:1173-1177).
- Files using `__DATETIMEMS__`, `__TIME__` or `__DATE__` skip the data and JavaScript comparison
  (the clock moves between the two compiles).
- Files starting with `import`/`export` are skipped as not MambaScript.
- Both parsers rejecting a file is agreement, and positions are not compared (the PEG reports where
  it stopped, not what is wrong); `tdd/parser/errors` pins the fast parser's positions instead.

**`tdd/parser/parity-exceptions.txt`**, the per-file list (a matching file's failures are reported as
`known`):

| Entry | Reason given | Status today |
|---|---|---|
| `tdd/classes/test.spec.mamba` | "grammar.pegjs:630 `super(...).length`: PEG keeps only the first access after super" | hit |
| `tdd/legacy/classes.spec.mamba` | "same super(...).length grammar bug (legacy suite, line 521)" | hit |
| `src/preprocessor.mamba` | heregex String piece position; one source-map column | hit |
| `tdd/parser/fixtures/backslash-newline.mamba` | the preprocessor deletes a backslash-newline, PEG lines one too low | hit |
| `tdd/errors/type-missing.mamba` | "grammar.pegjs accepts `name :: )` (an empty type after ::); the fast parser rejects it" | hit |
| `tdd/errors/unknown-macro.mamba` | the PEG reads `__NAME__` as an identifier | hit |
| `tdd/errors/tagged-backtick.mamba` | "the PEG grammar reads an implicit call with a JavaScript literal" | **not hit: stale.** The PEG now rejects `` tag`abc` `` (`unexpected "`"`), so the file is "rejected by both". The entry can go. |
| `tdd/ydkjs/types-grammar.spec.mamba` | a comment line after a nested block is included in the PEG's raw text of the previous function | hit |

Every entry is a PEG defect; none excuses a fast-parser error. The list shrinks to nothing when the
PEG parser is retired.

**The error fixtures, `tdd/parser/errors/*.mamba` (15).** Each starts with `# expect: line:col`, the
position the fast parser must report; the PEG need only reject the file. `ambiguous-dedent` (4:3,
an object key dedented between levels), `ambiguous-else` (5:3), `crlf-ambiguous` (4:2, the same rule
with CRLF line ends), `duplicate-regex-flag` (`/a/gg`, 2:8), `extra-paren` (2:12), `incomplete-binary`
(`0+`, 2:2), `indent-after-operator` (3:2), `octal-escape` (`"\01"`, 2:6: "octal escape sequences are not
allowed in strings"), `toplevel-return` (2:1), `unclosed-bracket`, `unclosed-call`,
`unclosed-interpolation`, `unclosed-paren`, `unclosed-string`, `unexpected-indent`. `--write-expected`
rewrites the headers from the current fast positions, which is the one way this gate can be made to
agree with a regression; the headers are in git, so such a rewrite shows in review.

**The parse fixtures, `tdd/parser/fixtures/*.mamba` (4):** `backslash-newline` (positions.spec),
`keyword-keys` (keywords as object keys in every position), `new-implicit-object` (`make Schema`
with an indented implicit object, "the way the models build their schemas"), `trailing-dot` (a line
ending in `.` continues on the next: `poem = floor.` / `Eagerly`, added with the trailing-dot
continuation in `7109876d`). The last three are read only by the parity corpus (the CI parity step
and the build's differential test); no jest test asserts their output.

**Fuzzing** (nightly, `--fuzz 3 --quick --seed <run id>`): every corpus file is mutated three times;
both parsers must accept or both reject, and agree on output when they accept. Error positions are
not compared on mutants. Failing mutants are uploaded as an artifact.

**What parity proves:** that the PEG fallback and the fast default produce the same compiler input on
every file in the repository, so the PEG can serve as an oracle and as a fallback. **What it misses:**
anything both parsers get wrong the same way (it is a differential test, not a specification: the
lang suites are the specification); files outside the corpus; positions in rejected files (except the
15 pinned fixtures); offsets.

---

## tdd/errors: the rendered diagnostics (53 tests)

**The runner** (`tdd/errors/errors.spec.mamba`): every `tdd/errors/*.mamba` is parsed and compiled
with the **fast parser** (`typeCheck: 'error'` when the file has a `# typecheck` line, ESM output
when it has `# modules: esm`), the error message is ANSI-stripped, and the whole rendering (headline
with `file:line:col`, class and message; the code frame with the caret span; the "why" paragraph; the
"Fix:" line; the `See https://mambascript.org/docs/reference/errors#msNNNN` link) must equal
`<name>.expected.txt` byte for byte. A file that compiles renders as `(accepted)`. The code is in the
link (and in `e.code`); reference "Error messages" lists every code.

**Proves:** that the words a user reads for each of these 52 mistakes do not change by accident, and
that the span points at the right characters. This is the gate that keeps the diagnostics catalogue
honest at the level of the full rendering, which `tdd/lang/error-messages.spec.mamba` (lang.md) checks
only by headline and code.

**Misses, and two traps:**

- **A missing expected file is written, and the test passes.** The header says so ("A missing
  expected file is written on first run (like a jest snapshot)"). A fixture committed without its
  `.expected.txt` passes in CI, writes the file inside the runner, and the file is lost. Worse, a
  fixture that unexpectedly *compiles* records `(accepted)` as its expectation. Jest's own snapshot
  mode refuses to write in CI (`--ci`); this runner does not. Making a missing file a failure when
  `CI` is set would close it.
- `MAMBA_WRITE_EXPECTED=1` rewrites all of them; only review of the diff protects the wording.
- PEG messages are not checked here (the fallback's messages are generic MS1900 by design;
  `peg-fallback-note.mamba` is a one-line pointer to where the PEG path is tested, and its
  expectation is `(accepted)`). The CI parity step does require the PEG to *reject* each fixture,
  except `type-missing` and `unknown-macro` (exceptions list).

**The fixtures**, grouped by the rule they pin (code from the rendering's link):

| Group | Fixture: what it writes → code | The rule, and why it is an error |
|---|---|---|
| Indentation | `ambiguous-indent` (a line indented between two open levels) → MS1021; `unexpected-indent` (an indented line with nothing opening a block) → MS1101; `indent-after-operator` (`a = b +` then an indented `c`) → MS1107; `missing-body-if` (`if ready` then an unindented line) → MS1119 | 2.0's strict indentation (reference "Indentation and lines"; CHANGELOG Breaking: "an indented operand after a trailing operator" is rejected): the compiler reports the line and says what it expected instead of guessing. The cost: some layouts CoffeeScript accepted are rejected. |
| Incomplete expressions | `dangling-operator` (`total = price *`), `dangling-operator-in-block`, `else-without-body` → MS1107 | the right side or body is missing. MS1107 is shared by three different headlines ("the right side of + is missing", "… is indented", "expected a statement after else"), so the code alone does not tell the user which. |
| Brackets and strings | `unclosed-paren`, `unclosed-call-inner` → MS1108; `unclosed-bracket` → MS1109; `unclosed-brace` → MS1110; `mismatched-bracket` (`(1, 2]`), `stray-closer` (`1)`) → MS1023; `unclosed-string` → MS1010; `unclosed-heregex` → MS1018; `unterminated-regex` → MS1016 | every unclosed message names the opener's line and column, not the end of file. |
| Literals | `bigint-fraction` (`1.5n`) → MS1002; `digit-separator` (`1__0`) → MS1003; `regex-flags` (`/abc/gq`) → MS1017; `empty-regex` (`7 // 2`) → MS1025 | `//` is neither integer division nor an empty regex in MambaScript; the fix text gives `Math.floor(a / b)` and `/(?:)/` (CHANGELOG Breaking: "`===`/`!==` and `//` are errors with hints"). |
| JavaScript spellings | `js-const`, `js-function`, `js-import` → MS1124; `tagged-backtick` (`` tag`abc` ``) → MS1132; `spread-prefix-dots` (`{...a}`) → MS1128 | a JavaScript habit gets a hint naming the MambaScript spelling instead of a parse error. Backticks are embedded JavaScript, so a JavaScript tagged template cannot be written with them; the spread dots go after the name. |
| Patterns and objects | `assign-to-literal` (`3 = x`) → MS1105; `default-in-value` (`{a = 1, b: 2}` as a value) → MS1301; `two-rests` → MS1302; `member-without-spread` (`{a.b}`) → MS1128; `interpolated-key` → MS1114; `computed-key-implicit` (`f a: 1, [k]: v`) → MS1129 | a default belongs only in a pattern; one rest per pattern; computed keys need braces. |
| Loops and control | `loop-header` (`forEvery x list`) → MS1121; `own-with-in` → MS1121; `for-from-two-vars` → MS4003; `consider-without-when` → MS1120; `unknown-label` (`bail inner`) → MS1131; `top-level-return` → MS1104 | `own` only with `of`; a `from` loop takes one variable (it walks an iterator, there is no index). |
| Generators | `yield-top-level`, `yield-in-constructor` → MS4001; `yield-from-empty` → MS4002 | |
| Modules | `grab-without-from` → MS1122; `grab-star-without-as` → MS3004; `esm-grab-in-function` → MS3002; `esm-grab-nested` → MS3001; `esm-two-defaults` → MS3003; `cjs-default-after-named` (`share {a}` then `share B`) → MS3003 | in CommonJS, `share X` after named shares would replace the object they were written to; the fix is to put `share X` first or make it named. |
| Macros and types | `unknown-macro` (`__LINEZ__`) → MS1115; `type-missing` (`name :: )`) → MS1123; `type-mismatch` → MS2001; `type-mismatch-function` → MS2001; `double-bind` (`x :: Int` then `x :: String`) → MS2002; `bigint-mix` (`1n + 1`) → MS2007 | type errors render through the same renderer as syntax errors (commit `be63f00`, "one renderer for every error"). |
| Pointer | `peg-fallback-note` → `(accepted)` | not a test of anything; it documents that the PEG path lives elsewhere. |

No skips; nothing discarded (the directory was created with the renderer in `be63f00` and fixtures
were added with their features: `d7ab8f5` destructuring defaults, `4f48457` object rest and spread,
and others).

---

## tdd/golden: JavaScript baselines (70 tests)

**The runner** (`tdd/golden/golden.spec.mamba`, helpers in `scripts/golden.js`): each of the 35
`tdd/golden/<name>.mamba` programs is compiled (bare, optimised, raw) with **both parsers** and the
JavaScript must equal the committed `<name>.js` byte for byte; if a `<name>.warnings.txt` exists, the
type warnings must equal it. `node scripts/golden.js --write` regenerates (from the fast parser) and
the diff is the review. Added in `8832b08` ("Golden JavaScript baselines, coverage matrix gate,
TypeScript benchmark, reference sections"): "35 programs seeded from the reference's sections".

**The programs** are one per reference section whose example is a program, named after the section:
`a-b-a-i-a` (soaks), `a-b-a-orelse-b` (existential default), `a-b` (`?=`), `attempt-onfail-regardless`,
`blueprint`, `by`, `comprehensions`, `computed-keys`, `consider`, `destructuring-defaults`, `do`,
`forevery-in`, `forevery-of`, `generators`, `grammar` (types), `if-then-otherwise-else`,
`inheritsfrom`, `keepgoing`, `labeled-loops`, `make`, `module`, `modules`, `object-rest-and-spread`,
`operators`, `panic`, `present`, `section` (the "`@` → `this`" section; the slug lost its symbols),
`tagged-templates`, `unless`, `until`, `values`, `waitforall`, `waitforit`, `when-as-a-loop-filter`,
`x-x-exists`. Each starts with `# Golden baseline: reference section "…"`.

**Proves:** code generation does not drift silently: any change to the emitted JavaScript for these
programs, under either parser, is a failing test and then a reviewable diff of the `.js` file.
Because the programs are the reference's examples, it also keeps the reference's "compiles to"
claims true in spirit (the reference shows hand-tidied output; the baselines are the real output).

**Misses:** sections without a golden program: "Indentation and lines"; "Comments, embedded
JavaScript and macros"; "Numbers"; "Strings, ranges and regular expressions"; "`implements`,
`struct`" (the remaining unmatched headings are groups or non-language pages: API, Command line,
Error messages, MambaView, Decision, Standard library, Modes, Parsers, Reserved words, Environment
variables). The warnings channel is wired but unused: no program has a `.warnings.txt`, so a change
in type-warning output is not caught here (`compat.js --golden` compares warnings on the sister
corpus, locally). And it compares output, not behaviour: a byte-identical baseline that was wrong
when written stays wrong.

---

## scripts/compat.js: the sister-site gate, and its `--golden` mode

**What it runs:** every `.mamba` file of the sister projects listed in `scripts/lib.js` `SISTERS`
(`../mambascript.org`, `../bigpoppacode.io`, `../mamba-playground`, `../mamba-cookout`,
`../mamba-goat-cafe`, `../mamba-sites`, `../create-mamba-app`, `../private-reference-api`; directories a sister
marks `exclude` are skipped) is parsed (type check `warn`, optimised, raw) and compiled; any failure
exits 1. With `--baseline lib`, a file the committed compiler also rejects is "pre-existing" and
skipped. With `--golden lib`, the JavaScript *and the ANSI-stripped type warnings* produced by the
committed `lib/` and by the new compiler must be byte-identical for every file; a deliberate change is
listed in `scripts/golden-allow.txt` ("a compiler change that alters output must be listed here on
purpose and the list emptied again once lib/ is committed"; empty today). `npm run build` calls it as
`compat.js --compiler lib.stage2 --baseline lib --golden lib --golden-allow scripts/golden-allow.txt
--parser <p>` for both parsers, before swapping `lib/`.

Run by hand for this page (compiler `lib/`, so the golden comparison is a no-op): "269 files from
mambascript.org, bigpoppacode.io, mamba-playground, mamba-cookout, mamba-goat-cafe, mamba-sites,
create-mamba-app, private-reference-api; 0 failed; 1 type warning(s); 2 skipped (fail with the baseline compiler
too)".

**Proves:** the 2.0 promise that the sister sites do not break (docs/PLAN-2.0.md: "Output for
existing code stays byte-identical (golden gate); intentional changes listed in
`scripts/golden-allow.txt` with a reason"): every real program the author ships still compiles, and with `--golden`, compiles to the
same JavaScript, so a compiler refactor cannot change a site's behaviour unnoticed. This is the
strongest gate in the repository for "no unintended change".

**Misses:** it runs only where the sisters are checked out (never in CI); it compiles, it does not
run (the sisters' own suites do that, via `scripts/sister-tests.js` after the swap, also local only);
files beginning with `import`/`export` are skipped as not MambaScript; and the baseline rule means a
file that was already broken stays unexamined.

## scripts/coverage-matrix.js: every feature has a page, a test and an example

**What it checks** in `docs/coverage.md`: every row names a tier (Basics, Hard Parts, Fancy,
Reference), a heading that exists in `docs/reference.md`, spec files that exist, and an example file
that exists; every `tdd/lang/*.spec.mamba` appears in some row; every reference heading that is a
leaf (a `###`, or a `##` with no `###` under it) appears in some row. Today: "56 features, 50 spec
files, 61 reference headings: every feature has a page, a test and an example".

**Proves:** the documentation, the conformance suites and the examples cannot drift apart
structurally: a new lang suite or reference section without a row fails, as does a row pointing at a
renamed file. **Misses:** whether the named spec actually tests the feature (it checks existence, not
content); classic, legacy and corpus suites are not required to be in a row; and, as noted above, it
does not run in CI and runs in the build only when `lib/` changes. Adding `npm run coverage` to
`ci.yml` is a one-line fix.

## scripts/perf-gate.js: the fast parser stays fast

**What it checks:** runs `scripts/bench.js lib --parser both` and fails if the fast parser's parse
throughput is under 5× the PEG's (`MIN_SPEEDUP`), under 400 KB/s absolute (`MIN_PARSE_KBPS`, "below
the 500 KB/s target to tolerate CI runners"), or if the full pipeline (parse, type check, compile,
print) is under 300 KB/s (`MIN_FULL_KBPS`). `--with-typescript` adds an informational TypeScript
`transpileModule` figure. Run by hand for this page: "fast parse 16058 KB/s = 143.5x peg (112 KB/s);
fast full compile 517 KB/s", `[perf-gate] ok`.

**Proves:** that the hand-written parser has not regressed into PEG territory, which is the reason it
is the default. **Misses:** the floors are loose by design (the parser runs ~40× above its floor and
~29× above the speedup minimum), so a 50% slowdown passes; only the full-compile floor (517 against
300) is close enough to catch a large back-end regression. Memory and cold start are measured by
`scripts/bench-ts.js` but not gated.

## The build's own gates (for completeness)

`npm run build` (`scripts/build.js`) also enforces, before `lib/` is swapped: the **self-hosting
fixpoint** (src compiled by stage1 equals src compiled by stage2, byte for byte); **smoke** files in
`scripts/smoke/` (`plain`, `waitforit` whose output must parse as JavaScript, `generators`, and
`typeerror`, which must throw in error mode and only warn in warn mode); the **parity gate** (src/
compiled with each parser must be byte-identical, then the differential test with `--errors`);
then the compat gate; then the swap, the full jest run with rollback on failure, the coverage
matrix, and the sister suites. CI runs the fixpoint with `--no-swap --strict` (which also forbids
`--skip-parity`), `check:sync` (the committed `lib/` is what `lib/` compiles `src/` to),
`vendor:verify` and `check:deps` (zero runtime dependencies).

## What these gates, together, would not catch

- A behaviour change in a construct that has no lang test, no golden program and no sister usage.
- A diagnostic wording change made with `MAMBA_WRITE_EXPECTED=1` and approved without reading.
- Any sister-site breakage, in CI (local only).
- A coverage.md row going stale, in CI (not run).
- A wrong but stable output (golden and parity are change detectors, not oracles).
