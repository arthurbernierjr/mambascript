# Brief: the 100 most distinctive features of MambaScript 2.0, Explanation & Demonstration

Repo: <workspace>/mambascript. Write docs/features.md and commit it; never touch
src/, lib/, tests or scripts. Exactly 100 numbered entries, sorted into these sections in this order,
with roughly the counts shown (adjust by a few where a section has more to say): Variables (7), Types
(10), Control flow (10), Arrays (9), Objects (8), Blueprints (9), Functions (9), OOP (7), Complex data
structures (8), Functional programming (8), Design patterns (8), Algorithms (7).

Every entry uses the Explanation & Demonstration pattern, exactly:
```
### N. <Feature name>

**Explanation.** <Two to five sentences: what it is, what it compiles to or how it behaves, the quirk
or rule a reader must know, and when to use it (or not). If it is a Fancy-tier form, say so and show
the plain alternative in one line.>

**Demonstration.**
```mamba
<a complete program, 5–25 lines, using present for output>
```
```text
<the exact output of running it>
```
```
Rules: every ```mamba block must compile under both parsers with --strict and run: `cd
<workspace>/mambascript && bin/mamba --strict /tmp/x.mamba` and `bin/mambascript
--js --bare --strict --parser peg -i /tmp/x.mamba`; paste the real output in the ```text block (no
guessing). Use the Super Coder course themes where natural (orders, guilds, players, menus). Words over
symbols; the style guide applies. Each feature appears once; prefer what is distinctive about
MambaScript (sentence keywords, everything-is-an-expression, comprehensions, soaks, existence words,
blueprints and @, structs and gradual types with the new checks, waitForIt, generators, labeled
loops, tagged templates, computed keys, rest/spread incl. {@state...}, destructuring defaults, grab/share
and ESM, MambaView, Decision, the stdlib `_`, diagnostics with Fix lines) over plain JavaScript
features; the "quirks" are part of the explanation (e.g. `[1...n]` with n = 0, `bail` inside
`consider`, `panic 'x'`, strings spanning lines, `arguments` in `=>`, leading-dot chains, `by 1`,
spreads walking iterators, default values applying to `nothing`, `x ?= v` declaring, mixed lists,
`Mixed`, MS2009 unknown members). Complex data structures, functional programming, design patterns and
algorithms are shown with idiomatic MambaScript implementations (linked list, stack/queue, hash map,
tree with traversals, graph BFS/DFS, heap; map/filter/reduce/compose/curry/memoize; singleton,
factory, observer, strategy, decorator, command, builder, module; binary search, sorting, two
pointers, sliding window, recursion/backtracking, dynamic programming, union-find) drawing on
tdd/course/*.spec.mamba for the real code. Sources: docs/reference.md, tdd/AUTHORING.md,
tdd/lang/*.spec.mamba, skills/mambascript/reference.md, CHANGELOG.md.

Final report: the file's size, the count per section, every block's compile/run status (all 100 must
pass), and any feature you considered and left out with the reason.
