# Brief: every syntax quirk that differs from CoffeeScript 2 and from IcedCoffeeScript

Repo: <workspace>/mambascript. Write docs/vs-coffeescript.md (CoffeeScript 2 and
MambaScript 0.5 → 2.0) and docs/vs-iced-coffeescript.md (IcedCoffeeScript), commit them; never touch
src/, lib/, tests or scripts. Every MambaScript code block must compile (`bin/mamba -c -p --strict
/tmp/x.mamba`, and `bin/mambascript --js --bare --strict --parser peg -i /tmp/x.mamba`); every
CoffeeScript block is marked ```coffee and is NOT compiled (there is no CoffeeScript here); say what it
does from knowledge of CoffeeScript 2.7 (https://coffeescript.org/#changelog, the language reference),
and where you are not sure, say so rather than guess.

For each difference, use this shape:
- **Heading**: the construct.
- **CoffeeScript 2** (or **Iced**): the form and what it means, in one or two sentences, with a
  ```coffee block.
- **MambaScript 2.0**: the form (```mamba block, compiled), what it compiles to, and the error message
  (code) when the CoffeeScript form is rejected (run it and quote the headline).
- **Why MambaScript does it this way**: the reason (readability, strictness, JavaScript truth, the
  author's rules) and the cost, honestly.

Cover at least: keywords (`is`/`isnt`/`and`/`or`/`not`/`yes`/`no`/`on`/`off` shared; `blueprint`,
`inheritsFrom`, `make`, `areYouA`, `thanos`, `has`, `consider`/`when`/`otherwise`, `forEvery`,
`keepGoing`/`bail`, `attempt`/`onFail`/`regardless`, `panic`, `waitForIt`/`waitForAll`, `grab`/`share`,
`nothing`/`missing`, `exists`, `orElse`, `aint`, `present`/`complain`, `struct`, `::` types, labeled
loops, `yield from`, `for … from`); what is rejected with a hint (`===`/`!==`, `//`, `%%`,
`import`/`export`, `function`, `var`/`let`/`const`, `switch` as a value?, `case`, `.5`, array holes,
splice assignment `a[1..2] = x`, `while … when`, trailing-comma continuation, backslash line
continuation, an indented operand after a trailing operator, `super.method`, bare `super` semantics,
`?.` vs `?.`, `new.target`, getters/setters, `#private`, class fields, decorators, JSX, `**`
semantics, `%%`, `in` vs `of`, `a ? b` meaning); things that look the same but behave differently
(`panic 'x'` throws an Error; strings spanning lines keep the newline; `bail` inside `consider`; a
leading-dot line continues the innermost expression; `arguments` inside `=>`; default values apply to
`null` too; `by 1` pins the direction and `[1...n]` with n = 0; spreads walk iterators; `[x...]` of a
string; heregex strips spaces; `{nothing...}`; comprehension precedence after `if … else`; postfix
stacking order; implicit object + postfix if; `x ?= v` declares; `or=` needs an assigned name;
everything is an expression incl. `attempt`; generators' tail loops; `yield` precedence; `@` in a
plain `->` typed Any by the checker); the type system (none in CoffeeScript); error messages; the
compiled output style (`var` hoisting, helpers, ES5-style classes, `Array.from` spreads, no `'use
strict'`); tooling (`mamba` vs `coffee`, jest transform, `--esm`, the loader). Pull the facts from
docs/reference.md, tdd/AUTHORING.md, tdd/lang/*.spec.mamba (each `it` is a verified rule),
CHANGELOG.md (Breaking), todos.md, and verify each by running the compiler.

For IcedCoffeeScript: `await`/`defer` (the continuation style), `autocb`, `iced` runtime, how each
maps to `waitForIt`/`waitForAll`/promises in MambaScript, with a side-by-side for the common
patterns (serial requests, parallel requests with `defer` in a loop vs `waitForAll`, error handling),
plus every CoffeeScript-2 difference that also applies (Iced is a CoffeeScript 1 dialect).

Final report: the two files with word counts, the number of differences documented in each, and any
difference you could not verify.
