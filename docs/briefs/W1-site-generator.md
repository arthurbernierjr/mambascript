# Brief: the mambascript.org static site generator, ported from the Super Coder course site to MambaScript 2.0

Repo: <workspace>/mambascript.org (git; commit as you go there; never touch the
compiler repo <workspace>/mambascript except to read it). The old 0.5.5 app lives
under legacy/ (leave it). The registry is SITEMAP-AND-USER-STORIES.md (read it first: page IDs, URLs,
templates, sources, global acceptance criteria, gates). Content lives in content/ (story, docs tiers,
ecosystem/kofujs, learn/PLAN.md, prompts/*, start, resources, credits). Pages without a content file
yet (sessions, generated reference pages before they are generated) must be reported by the registry gate
as a list (warn) rather than fail, with a `--strict` flag that fails.

Source to port (read it fully, keep every mechanic): <workspace>/reference-sites/_803-deeper-than-code/website/build/
(index.js, registry.js, util.js, highlight.js, path.js, path-map-state.js, site.config.js, sources.config.js,
pages/*.js, parsers/*.js, test/*.js; ~4200 lines) plus its templates/public assets under website/public
and the design references DESIGN-REFERENCE.md / DESIGN-REFERENCE-RESPAWN.md in _803-deeper-than-code/.
It is a registry-driven static build (markdown -> HTML with Shiki highlighting, a MiniSearch index,
`run=` web-worker code runners, `term=` simulated terminals, `stage=`/`live=` DOM demos, checkpoints,
a verification ledger, eleven test gates, screenshots with Playwright).

Port it to MambaScript 2.0 under build/ (build/index.mamba, build/registry.mamba, build/pages/*.mamba,
build/parsers/*.mamba, build/test/*.mamba, build/site.config.mamba): same architecture, same gates,
MambaScript idioms (blueprints, forEvery, attempt/onFail, waitForIt, grab/share), typed public
signatures, readable (read the compiler repo's skills/mambascript/SKILL.md and reference.md next to
it, docs/reference.md and tdd/AUTHORING.md). The package depends on "mambascript": "file:../mambascript"
and runs the build with `mamba build/index.mamba`. Dev dependencies (marked or your own markdown parser,
shiki, minisearch, esbuild, playwright, jsdom) are the site's only; nothing is added to the compiler package.

Extensions the registry requires:
- Sections: Start Here, Learn, Docs (basics/hard-parts/fancy/reference, with the four landing pages),
  Book, Examples, Ecosystem, Prompts, Benchmarks, Resources, Story, Credits, 404; top navigation in
  that order; templates T-HOME, T-DOC, T-REF, T-SESSION (reuse the course's session template), T-BOOK,
  T-EXAMPLE, T-PLAIN.
- Every ```mamba code block is compiled at build time with the compiler (both parsers, --strict); the
  page shows the MambaScript and the compiled JavaScript side by side (a toggle); a block marked
  ```mamba fragment is wrapped before compiling; failures fail the build with the file and line.
- `run=` blocks compile MambaScript in the browser: bundle the compiler from
  <workspace>/mambascript/src/browser.mamba (compile it with `mamba -c --bare`, then
  esbuild) into public/assets/mamba-browser.js; show output and compiled JavaScript; render compile
  errors from the compiler's diagnostics (see `mamba --json`) in the same shape as the CLI.
- /examples/playground/: an editor (textarea is fine) + compiled JS + output + diagnostics.
- Reference pages generated from the compiler: keywords from lib/syntax-tables.js, errors from
  lib/diagnostics CATALOGUE with anchors #msNNNN (the compiler's `See` links land there), the long
  reference from docs/reference.md (heading ids GitHub-style: lowercase, spaces to hyphens, punctuation
  stripped), coverage from docs/coverage.md, vs-typescript from docs/vs-typescript.md, perf from docs/perf.md.
- Book pages from the compiler repo's book/src/*.mamba with the expected output from book/expected/*.txt
  and a solutions toggle (the chapters' prose is in comments: render comments as prose, code as code).
- Gates (build/test/*.mamba, `npm test`): registry both directions (warn/strict), links (including
  anchors), code blocks compile, run= blocks print `ok:` where they claim to, search index, UI at
  390/834/1440 (Playwright if installable; otherwise a DOM-level responsive check with jsdom and say so),
  accessibility basics, coverage matrix, YDKJS attribution present on citing pages.
- Design: port the course site's design tokens and components but make it MambaScript's own: a fresh
  palette (dark-first, high contrast), the same typography approach, self-hosted fonts copied from the
  course site, zero external network calls. Keep the ⌘K search palette, the right-rail "On this page",
  prev/next pager, reveal motion off under prefers-reduced-motion.

Deliver: `npm install && npm run build` renders every page that has content into public/; `npm test`
runs the gates; `npm start` serves public/ with Express 5 on port 31999 (SPA 404 page). README.md explains
the architecture, how to add a page (registry first), and the gates. Report: what was ported (file map
old -> new), what the gates cover, pages rendered vs missing, any compiler issue you hit (minimal
repro) and the workaround, and anything you could not port and why.
