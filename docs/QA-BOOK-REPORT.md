# Public book, examples and reference QA

Approved checklist audit: December 6, 2026. Scope: 24 public book source chapters, 25 top-level
public example programs, the 100-feature catalogue, language reference and skill reference.
Compiler internals, vendored book prelude and historical compatibility fixtures were not rewritten.
Course Units 9–12 have their own per-lesson ledger in the site repository.

## Verification

- All 24 book chapters and 25 public examples compile with `typeCheck: 'error'` under both
  fast and PEG parsers. Their generated JavaScript is byte-identical.
- `npx jest tdd/book --runInBand --silent`: one suite, 49 expected-output tests passed.
  This requires child processes; a restricted process environment cannot run the book harness.
- All 25 public examples execute successfully. HTTP examples use a controlled request/response
  server substitute, followed by execution of their generated browser scripts against controlled
  DOM/canvas objects. The remaining examples execute in Node VM contexts.
- All 143 MambaScript fences in the three reference documents compile strictly with identical
  output from both parsers. All 100 feature demonstrations execute and match the documented
  output, including asynchronous demonstrations and serialized MambaView templates.
- Additional assertions cover stock filtering; Trie missing/present/duplicate prefixes; Decision
  text/attribute escaping and own-key handling; nullable results; Region constructor fields;
  numeric age; and ordinary versus tagged template calls.
- The skill reference application executes under both parsers with substituted Express and file
  input: empty and valid menus, zero price, five invalid-row cases, and both route outcomes pass.

The assertions use the shipped compiler, standard library and Decision/MambaView implementations.
VM library code that inspects constructor identity runs in the same realm as its input. Console
substitutes preserve the real logger's void result; async Promise identity is checked within the
same realm. These details matter to the loop-result, Decision attribute and async demonstrations.

## Findings and corrections

Q04–Q06: Removed `_` discard bindings; preserved actual prelude/standard-library imports and
explained the distinct REPL binding. Ordinary output uses present/complain without shadowing.
Q07–Q09: Added library collection alternatives, fresh-target _.extend, _.pluck, _.map and reducers;
kept hand-written algorithms when implementing the algorithm is the teaching purpose. Corrected
callback/signature and mutation explanations.
Q10–Q18: Recommended code uses native vocabulary, word existence/fallback forms, named action
loops, concise conditional results and implicit final values. Explicit early/void returns remain
where their semantics matter. External property names, emitted JavaScript, prototype introspection,
and clearly labeled compatibility examples remain intact.
Q19–Q22: Added useful function/field types and native static modules. Corrected a reversed Human
constructor argument order, a numeric age passed as text, missing Region size fields, and a tagged
template helper that failed for its documented ordinary-call form. Removed an unreachable branch.
The Decision teaching renderer escapes text and attribute values and explicitly states its limited
HTML contract. Native object key/value iteration uses explicit forEvery own blocks.
Q23: No private workspace paths, deployment mappings, live credentials or personal contacts were
added. The unchanged historical PDF is unsuitable for republication: it contains private-path
references and stale roadmap claims. Exclude it from public packages/pages until a corrected guide
is regenerated; historical retention must remain private. Packaging is owned by integration.
Q24–Q25: Strict dual-parser compilation, expected-output tests, runtime probes and manual
classification are complementary evidence; compilation alone is not treated as runtime proof.

## Book source inventory

Every row passes strict dual-parser compilation and the book expected-output suite. Notes record
intentional exceptions or specific corrections; unchanged supporting chapters remain covered.

| Source | Review record |
|---|---|
| `book/src/00-Foreword.mamba` | Native branch vocabulary. |
| `book/src/01-Introduction.mamba` | Native iteration vocabulary. |
| `book/src/02-BasicCoffeeScript.mamba` | Typed named output loop; symbolic equality exercise is explicitly a compatibility comparison; REPL `_` versus stdlib clarified. |
| `book/src/03-Functions.mamba` | Useful numeric/string function types and concise conditional result. |
| `book/src/04-DataStructures.mamba` | Word existence guards and typed parsing helpers; manual data operations teach their implementation. |
| `book/src/04-emails.mamba` | Reviewed native forms, imports, runtime boundary and expected output; preserved supporting teaching behavior. |
| `book/src/05-ErrorHandling.mamba` | Ordinary panic string; deliberate custom sentinel exception retained. |
| `book/src/06-FunctionalProgramming.mamba` | Manual collection helpers teach the algorithms; _.map alternative checked for equality. The teaching forEach deliberately collects results because it becomes map later. |
| `book/src/07-Searching.mamba` | GridPoint struct, typed coordinates and native browser logging; actual prelude library import is intentional. |
| `book/src/08-ObjectOrientation.mamba` | Native @ interpolation; prototype/property enumerability contracts preserved. |
| `book/src/09-RegularExpressions.mamba` | Typed string helpers and native branches. |
| `book/src/10-Circular.mamba` | Typed Point fields and constructor; native loops. |
| `book/src/10-CircularTest.mamba` | Reviewed native forms, imports, runtime boundary and expected output; preserved supporting teaching behavior. |
| `book/src/10-MathFix.mamba` | Typed Point fields and constructor; native loops. |
| `book/src/10-Modularity.mamba` | Native static compiler import; host console.log identity inspection and embedded JavaScript eval are labeled teaching exceptions. |
| `book/src/10-SeedLife.mamba` | Native compiler import/branches; generated JavaScript wrapper strings are intentionally JavaScript. |
| `book/src/10-TestWebSockets.mamba` | Reviewed native forms, imports, runtime boundary and expected output; preserved supporting teaching behavior. |
| `book/src/10-WebSocketLife.mamba` | Typed browser logging and native branches; live websocket integration is not verified. |
| `book/src/A1-LanguageExtras.mamba` | Explicit own-key loop replaces unsupported native postfix key/value form; typed helpers and named filtered action loop. |
| `book/src/A2-BinaryHeap.mamba` | Typed index parameters; manual heap implementation is the algorithm being taught. |
| `book/src/A2-BinaryHeapTest.mamba` | Reviewed native forms, imports, runtime boundary and expected output; preserved supporting teaching behavior. |
| `book/src/A3-Microbench.mamba` | Reviewed native forms, imports, runtime boundary and expected output; preserved supporting teaching behavior. |
| `book/src/A3-Queen.mamba` | Typed board size/repetition parameters and native loops. |
| `book/src/A4-NoSolutions.mamba` | Native @ in regex call and native branches. |

## Public example inventory

Every row passes strict dual-parser compilation and execution in the target shown. Execution
covers each program's demonstrated path; it does not imply every exported helper or live service
integration has been exercised.

| Source | Runtime target |
|---|---|
| `examples/async.mamba` | Node VM — pass |
| `examples/basics.mamba` | Node VM — pass |
| `examples/classes.mamba` | Node VM — pass |
| `examples/decision.mamba` | Node VM — pass |
| `examples/destructuring-defaults.mamba` | Node VM — pass |
| `examples/dominique.mamba` | Node VM — pass |
| `examples/errors.mamba` | Node VM — pass |
| `examples/existential.mamba` | Node VM — pass |
| `examples/function.mamba` | Node VM — pass |
| `examples/generators.mamba` | Node VM — pass |
| `examples/generics.mamba` | Node VM — pass |
| `examples/ira.mamba` | Node VM — pass |
| `examples/keywords.mamba` | Node VM — pass |
| `examples/ks.mamba` | HTTP handler and embedded browser script with controlled DOM/canvas — pass |
| `examples/labeled-loops.mamba` | Node VM — pass |
| `examples/mambaview.mamba` | HTTP handler and embedded browser script with controlled DOM/canvas — pass |
| `examples/modules.mamba` | Node VM — pass |
| `examples/nullable.mamba` | Node VM — pass |
| `examples/numbers.mamba` | Node VM — pass |
| `examples/object-rest-spread.mamba` | Node VM — pass |
| `examples/pipeline.mamba` | Node VM — pass |
| `examples/sandbox.mamba` | Node VM — pass |
| `examples/stdlib.mamba` | Node VM — pass |
| `examples/struct.mamba` | Node VM — pass |
| `examples/tagged-templates.mamba` | Node VM — pass |

The dynamic import helper in `examples/modules.mamba` now names an existing local module, but
its loader-dependent asynchronous path is not invoked by the general example execution harness.
The browser examples do not start a real listening server. Book live websocket/network mode and
real browser scheduling are not covered by the expected-output suite. Integration owns the complete
site build, desktop/tablet/mobile browser checks and workspace-wide release gates.

## Reference inventory and exceptions

| Source | Coverage | Intentional exceptions |
|---|---|---|
| `docs/features.md` | 100 strict dual-parser demonstrations; 100 exact-output runs | Leading-dot chaining teaches native array methods; manual algorithms/patterns teach implementation; diagnostic examples contain intentionally invalid source strings; module demo displays generated JavaScript. |
| `docs/reference.md` | 42 strict dual-parser fences | Many snippets are fragments needing the surrounding definitions; generated JavaScript comparisons are retained. Independent runtime execution is not claimed for all 42 fragments. |
| `skills/mambascript/reference.md` | One strict dual-parser program and boundary/route assertions under both parsers | JavaScript column is an explicit translation comparison; Express/file I/O are controlled substitutes. |

Features 29, 77 and 92 specifically replace old postfix object key/value comprehensions with
native explicit own-key loops. Feature 78 teaches the bundled collection helpers alongside a
comprehension. Feature 83 and the reference distinguish callback-taking helpers from helpers that
accept property names, and explain mutation and the REPL boundary. Reference headings used by
coverage mappings remain stable. The feature teaching renderer is not a production HTML serializer.
