# Brief: document every test in the repository (what, why, which feature, and every discard explained)

Repo: <workspace>/mambascript (write only the files named below; commit them;
never touch src/, lib/, tests or scripts). Output: docs/tests/<area>.md, one file per area listed
below, plus docs/tests/README.md (an index with one line per file and the totals). Markdown, MambaScript
code blocks only where they clarify (they must compile: check with `bin/mamba -c -p --strict /tmp/x.mamba`).

The reader is the language's author, deciding whether 2.0 is ready to ship. For every test suite the
document states, in this order:
1. **What it covers**: the language feature(s) (name them the way docs/reference.md and docs/coverage.md do).
2. **The tests, grouped**: for each `it`/`test` (or group of near-identical ones), what the test asserts,
   in plain words, and why that assertion matters (what bug or misunderstanding it would catch; what a
   user would see if it regressed). Quote the test name. Do not paraphrase the whole code; explain the
   intent. Where a test pins a MambaScript rule that differs from CoffeeScript/JavaScript, say so and
   point to the rule in docs/reference.md.
3. **Skipped tests**: every `test.skip`/`it.skip`/parser-guarded skip in the suite: the exact reason
   (pre-existing in the 0.x suite? which CoffeeScript-only form? which recorded gap in todos.md?) and
   whether it should ever be un-skipped.
4. **Discarded tests**: anything the suite dropped or rewrote compared with the original: what the
   original asserted, why it was discarded or changed (the 2.0 decision: e.g. `share` is a keyword, the
   REPL prompt, `panic 'x'` throws an Error, strict indentation, no splice assignment, `//` rejected,
   `===` rejected, `by 1` pins direction, spreads walk iterators), and why the 2.0 behaviour is the
   better one (readability, safety, JavaScript truth, or the author's rules). Be concrete and honest;
   where a decision has a cost, say what it is.

Sources you must read: the suites themselves; git history for the originals: `git show 7109876d`
(the legacy resurrection: 25 suites moved from tdd/*/ and tdd/old-tests/ to tdd/legacy/, with the
files it deleted: cli-eval-errors fixtures, cluster, literate, a commented-out types suite, an empty
template) and `git show 7109876d^:<old path>` for each original (`git show 7109876d --stat` lists the
renames); tdd/legacy/_harness.mamba (what the adapter changed); todos.md (the recorded checker gaps
and PEG gaps); CHANGELOG.md (the 2.0.0 entry's Breaking and Changed sections); tdd/AUTHORING.md;
docs/reference.md; docs/coverage.md. The skip inventory from a run: `npx jest --silent --json
--outputFile=/tmp/jest.json` then list `status === "pending"` tests (46 today).

Areas (one file each), with the suites they cover:
- legacy-language.md: tdd/legacy/{arrays,assignment?,booleans?,classes,comprehensions,functions,
  function-invocation,objects,operators,ranges,regexps,scope,slices,sideEffects,stringInterpolation,
  tryCatchFinally,truthiness,memberAccess,macros,module,optimizations,debugger,poe,shakespeare}.spec.mamba
  (use `ls tdd/legacy`), each in its own section; this is the 0.x suite inherited from CoffeeScript
  Redux: explain each file's purpose, every skip, and every expectation the 2.0 port changed.
- legacy-types-and-repl.md: tdd/legacy/{type-walker,type-checker,repl}.spec.mamba.
- classic.md: tdd/{anagrams,arrays,assignments,booleans,bst,capitalize,chunk,classes,decision,examples,
  fib,keywords,mambaview,register,stdlib,typecheck,waitForIt}/test.spec.mamba and tdd/compiler/regressions.spec.mamba.
- lang.md: every tdd/lang/*.spec.mamba (the conformance suites; one section per file).
- corpora.md: tdd/course (the two libraries, file by file: what each ported source taught and the
  `# differs from JavaScript` lines), tdd/ydkjs (per book), tdd/book (the chapters and how the expected
  outputs were made deterministic), tdd/skill.spec.mamba.
- gates.md: tdd/parser/* (lexer, parse, positions, tables, parity and the parity-exceptions file),
  tdd/errors (the snapshot runner and every fixture), tdd/golden, scripts/compat.js golden gate,
  scripts/coverage-matrix.js, scripts/perf-gate.js: what each gate proves and what it would miss.

Final report: files written with word counts, the number of tests documented per area, the full list
of skipped and discarded tests with their reasons, and anything you found in the suites that looks
wrong (a test that asserts behaviour you believe is a bug, or a stale comment).
