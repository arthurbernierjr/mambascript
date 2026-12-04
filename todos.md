# Roadmap

MambaScript 2.0 shipped the sentence keywords, a working type checker, `waitForIt`,
zero runtime dependencies, MambaView + Decision + the `_` standard library, and a
self-hosted fixpoint build. What comes next, roughly in order:

1. Native ES modules: `grab`/`share` emit `import`/`export` when a project opts in, plus a Node loader hook so `import './x.mamba'` works.
1. Object rest/spread and destructuring defaults (`{a, rest...} = obj`, `{a = 1} = obj`).
1. `??` and native `?.` output (ES2020) behind an output-target option; `let`/`const` emission.
1. `mamba --watch` for compile-on-save.
1. Fold the `mambascript` low-level CLI into `mamba` (one command, sub-commands).
1. Use the 2.0 keywords inside `src/` itself (needs one more bootstrap), then port `vendor/` to MambaScript file by file.
1. Richer type checker: generics at call sites, struct literal checking, `Promise<T>` inference through `waitForIt`, a `--types` report.
1. Documentation site at mambascript.org generated from `docs/reference.md`; upgrade mambascript.org and bigpoppacode.io from 0.5.5 to 2.0.0.
1. Publish `language-mambascript` 0.1.0 to the VS Code marketplace; add an ESLint-style `mamba lint`.
1. Smooth MambaScript: rewrite the Smooth CoffeeScript prelude and chapters for 2.0.
