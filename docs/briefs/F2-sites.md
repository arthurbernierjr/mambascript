# Brief: rebuild three styled static sites in MambaScript 2.0 as ../mamba-sites (the static standard)

Originals (read-only), each an Express 5 static server (server.js) plus public/{index.html,
styles.css, script.js, favicon.svg, images/, audio/ ...}:
- kingchrissy: <workspace>/reference-site (single page,
  loader, theme song + mute prompt, custom cursor, nav + mobile menu, IntersectionObserver reveals,
  gallery, back-to-top)
- eleven28: <workspace>/reference-site (index + teaser page,
  flipbook script, videos, audio, ~330 asset files)
- devonie: <workspace>/reference-site (entrance gate
  with video + soundtrack, data-driven itinerary from data.js, checklist and choice in localStorage
  with a toast, timeline, carousel, weather tabs, "today" button in Europe/Athens time, /credits and
  /plan.pdf routes, reduced-motion handling)
The SOP that produced them: <workspace>/reference-sites/WEBSITE-CREATION-SOP.md
(section 3.4 is the code structure). Ports: reference-sites/manifest.json.
Language: compiler at <workspace>/mambascript (docs/reference.md, README, the
MambaView section of the reference and examples/mambaview.mamba; read tdd/AUTHORING.md first).
Shape template for a sibling repo: <workspace>/mamba-cookout (package.json with
"mambascript": "file:../mambascript", jest transform "mambascript/jest", check.js, scripts/smoke.sh).

<workspace>/mamba-sites (git; one repo, three directories kingchrissy/, eleven28/,
devonie/, plus a shared tdd/ harness; commit as you go in THAT repo only; never touch the compiler repo
or the originals). Each site is a 100% recreation:
- server.mamba: Express 5 static server with the same routes (pretty routes such as /credits,
  /plan.pdf, /teaser), same cache headers, same SPA/404 behaviour, port from env with the manifest's default.
- pages/*.mamba: MambaView templates that render the EXACT DOM of the original index.html (and
  teaser.html / credits.html where present) at build time into public/ (`npm run build`).
- public/styles.css copied verbatim; client/*.mamba: the page scripts rewritten in MambaScript 2.0
  (forEvery, blueprint for the flipbook/carousel/gate, attempt/onFail, `?.`, `orElse`), compiled by
  `mamba -c --bare` to public/script.js (no require, no stdlib `_`); devonie's data.js becomes
  data.mamba with a `struct Trip`; assets copied byte for byte; a README per site with the deployment
  block (subdomain, port, path from manifest.json) and the SOP's Build Status checklist.

Parity proof (tdd/parity.spec.mamba, parameterised over the three sites): DOM parity (parse built vs
original HTML, compare tag tree, attributes, text with whitespace normalised; per-site parity-allow.txt);
behaviour parity (jsdom drives every interaction listed above and asserts the DOM state the original
produces); asset parity (set and sha1 of files under public/ excluding generated html/js); visual parity
with Playwright at 390/834/1440 if chromium installs, else say so. check.js: every .mamba compiles strict
under both parsers with identical JS. `npm test` green. scripts/smoke.sh starts each server, curls the
routes, stops.

Report: files created per site, test counts, what parity was proven and how, anything not at parity and
why, any compiler bug (minimal repro) with the workaround.
