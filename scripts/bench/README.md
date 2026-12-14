# Typed application comparison

Run these commands from the compiler checkout with its normal dependencies installed.

```sh
npm install --prefix lib.bench-ts --no-save typescript@5.9.3
npm run bench:apps -- --verify
npm run bench:apps -- --json lib.bench-ts/app-results.json
```

The paired fixtures implement two business workflows. The dispatch service reserves stock atomically, prioritizes express orders and computes discounts, tax and reorders. The planner combines repeated attempts, prerequisites and study budgets to produce an ordered schedule. Keep the types, operations and test data aligned in each pair. TypeScript represents MambaScript integers as numbers.

The runner first requires identical reports from the four checked and unchecked builds of each application. It also checks independently specified results. A mismatch or a diagnostic in the strict run stops the comparison. Only the second command with a results path is needed to time both workflows after verification.

The speedup is the median TypeScript time divided by the median MambaScript time for one complete application. Above one favors MambaScript. Each measurement uses nine alternating rounds of five independent compiles after warmup. File reads and execution are outside the timed sections. The JSON contains per-round milliseconds per compilation.

The MambaScript compiler optimizes and emits a fresh syntax tree. TypeScript targets ES2022 and uses transpileModule for unchecked runs. Checked runs use a fresh program, strict checking and emission with cached ES2022 library declarations and skipLibCheck. Each language enforces its own type rules. These single-file measurements do not establish performance for a multi-module build or an incremental editor service.

The older `npm run bench:ts` command still provides the historical corpus comparison. That test supplies emitted JavaScript to TypeScript on its large corpus. The two new applications supply annotated source directly to each compiler.

## Multi-file and incremental builds

```sh
npm run bench:modules -- --verify
npm run bench:modules -- --json lib.bench-ts/module-results.json
```

The runner splits the same dispatch and planner sources at their function headings into seven and six in-memory CommonJS modules. Each function gets a module. The remaining code is the application entry point. Both languages receive local copies of the data schemas and equivalent import edges. The fixtures are acyclic and ordered by dependency. Keep headings, exported symbols, and edit markers aligned when changing the fixtures.

Each trial starts with a fresh build, changes an imported business rule, then changes entry data. Dispatch changes express freight and order quantity. Planner changes the passing threshold and time budget. The runner executes every revision with a fresh module cache and checks the reports against clean builds from both compilers. The starting report must match the original single-file application. File loading, graph preparation and application execution are outside the timer.

The network fixture connects six branch inventories to shared pricing, a fee module and an aggregate report. Its 45 modules include a side-effect import back to pricing. Each revision executes a clean build and an incremental one. The fee change must change revenue. Migrating the pricing input from an integer to a string must preserve all totals. Changing one branch order must change the report.

MambaScript uses the public createProject API, with static named imports and signature-based invalidation in strict mode. An edited cycle rebuilds together. Only a changed public contract triggers checks in downstream modules. TypeScript uses its incremental semantic builder with cached standard libraries. Unchecked TypeScript caches individual transpileModule results. Both sides receive complete in-memory snapshots. TypeScript performs broader semantic analysis. The measurements compare these workflows under the stated constraints.

The JSON includes nine alternating samples per stage, emitted file counts and median throughput ratios after a warmup. Execution and clean-build validation run outside the timed sections.
