# Brief: create-mamba-app, the project generator (npm `create-mamba-app`, bins `create-mamba-app` and `mamba-new`)

Repo to create: <workspace>/create-mamba-app (git init, commit as you go there only;
never modify the compiler repo <workspace>/mambascript or the reference repos).
Language: MambaScript 2.0 (read the compiler's tdd/AUTHORING.md, skills/mambascript/SKILL.md and
docs/reference.md first). The package depends on "mambascript": "file:../mambascript" while developed
(and `mambascript` ^2 when published) and on nothing else at run time except `prompts` (devDeps: jest).
It replaces the old `create-kofujs-app` and `big-poppa-code-react-starter`/`lets-code` generators:
one prompts → copy → rename (`_gitignore` → `.gitignore`, `_env` → `.env`) → `npm install` flow.

Three templates, each EXTRACTED from a passing reference repository and kept in sync by a test that
regenerates the reference's harness from the template and diffs:
- `api` from <workspace>/mamba-cookout: Express 5 + lib/store.mamba (in-memory
  Mongoose-shaped store with a MONGO_URI switch) + JWT auth + a resource router factory + supertest
  suite; prompts: name, port, Mongo yes/in-memory, resources list (generates model + router + spec per
  resource from a resource template).
- `fullstack` from <workspace>/mamba-goat-cafe: the API above + the Decision/React
  client + webpack with tools/mamba-loader.js + seed + auth + the jsdom client spec and the Playwright
  e2e spec; prompts: name, port, Mongo yes/in-memory, auth yes/no.
- `static` from <workspace>/mamba-sites/kingchrissy (when that repo has its three
  sites committed; if it is still being written when you get there, build `api` and `fullstack` first
  and the static template last): server.mamba, pages/Index.mamba + Layout.mamba (MambaView),
  client/app.mamba, styles.css with the CSS-variable scaffold from
  <workspace>/reference-sites/WEBSITE-CREATION-SOP.md, public/ with favicon /
  apple-touch / og placeholders, the og-image script, README with the SOP's Build Status checklist and
  the deployment block (subdomain, port, path), .env.example (PORT), the jest + jsdom parity harness
  wired to `npm test`, scripts/smoke.sh; prompts: name, title, port, subdomain, music yes/no, gate yes/no.
Every template ships: check.js (every .mamba strict under both parsers with identical JS),
scripts/smoke.sh, a jest config with `mambascript/jest`, .env.example, a README with the deployment
checklist, and a `--manifest ../manifest.json` option that appends a row like
reference-sites/manifest.json (index, username/name, subdomain, fullSubdomain, port, folderName).

CLI: `npx create-mamba-app [--template static|fullstack|api] [--yes] [--manifest FILE] <dir>` (and the
same as `mamba-new`); interactive prompts when flags are missing; `--yes` takes defaults; prints the
next steps. Written in MambaScript (bin/create-mamba-app.mamba run through the compiler's require hook
or compiled to lib/ on `prepublishOnly`).

Tests (jest, `npm test`): tdd/generate.spec.mamba runs each template into a temp dir with `--yes`,
runs `npm install --offline` from a local cache if available else `npm install`, then `npm test` and
`node check.js` inside it, and for `static` diffs the generated tree against ../mamba-sites/kingchrissy
minus the content files; tdd/cli.spec.mamba covers the flags, the manifest row and the rename of
`_gitignore`/`_env`. README.md: what it generates, the three templates and their prompts, how the
templates are kept in sync with the reference repositories.

Report: files created, the templates and their prompts, test counts and what each test proves, anything
you could not extract and why, any compiler bug (minimal repro) with the workaround.
