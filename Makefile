# MambaScript 2.0 — thin wrappers around the node build scripts.
default: build

build:
	node scripts/build.js

check:
	node scripts/build.js --no-swap

sync:
	node scripts/check-sync.js

deps:
	node scripts/check-deps.js

test:
	npx jest

loc:
	wc -l src/*

clean:
	rm -rf lib.stage1 lib.stage2 lib.stage3 lib.prev lib.parity-peg lib.parity-fast lib.bench-ts coverage

.PHONY: default build check sync deps test loc clean
