# Brief: rebuild goat-cafe in MambaScript 2.0 as ../mamba-goat-cafe (the full-stack standard)

Done 2026-12-05 (see <workspace>/mamba-goat-cafe/README.md). Original:
<reference-workspace>/goat-cafe (Express 4 + Mongoose + JWT API; React 18 + react-router 6 + SCSS
modules; webpack/gulp) with its 9-chapter build guide at
~/code/goat-cafe-full-stack-mern-app-lesson/FULL_STACK_COURSE. Shape template: ../mamba-cookout.
Server in MambaScript (Express 5, jsonwebtoken, bcryptjs, in-memory Mongoose-shaped store with a
MONGO_URI switch), the same route table and JSON shapes; client in MambaScript with Decision (React 18)
and the original SCSS modules, bundled by webpack through tools/mamba-loader.js; parity proofs:
tdd/api (supertest), tdd/models, tdd/client (react-dom/server against mocked APIs), tdd/e2e (Playwright,
screenshots at 390/834/1440); check.js strict under both parsers; scripts/smoke.sh.
