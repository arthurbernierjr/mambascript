![MambaScript 2.0 — code that reads like a sentence](https://raw.githubusercontent.com/arthurbernierjr/mambascript/master/docs/assets/mambascript-2.0.png)

# MambaScript 2.0

**Typed, sentence-like JavaScript. Zero dependencies.**

MambaScript is a compile-to-JavaScript language with CoffeeScript's indentation
and a vocabulary chosen so that code reads out loud: `blueprint`, `forEvery`,
`also`, `thanos`, `waitForIt`, `attempt … onFail … regardless`. Optional type
annotations are checked at compile time and *warn* rather than nag. The compiler,
its JavaScript printer, source maps, a standard library (`_`), an HTML template
engine (MambaView) and a React element builder (Decision) all ship in one
package with no runtime dependencies.

```mamba
grab {readFile} from 'fs/promises'

blueprint Greeter
  name :: String
  constructor: (name :: String) ->
    @name = name

  greet: ->
    template = waitForIt readFile 'hello.txt', 'utf8'
    attempt
      template.replace '{name}', @name
    onFail err
      complain err.message
      "Hello, #{@name}"

g = make Greeter 'Art'
present waitForIt g.greet()

share {Greeter}
```

## Install

```
npm install -g mambascript     # Node 18 or newer, nothing else
mamba hello.mamba              # run a file
mamba -c src/*.mamba -o lib    # compile
mamba init my-app              # start a project
mamba                          # REPL
```

Inside a project, `npm install mambascript` and either compile ahead of time or
register the `require` hook (see [Using with Node and Jest](#using-with-node-and-jest)).

## Start here (from this repository)

Everything below is tested on Node 18 to 24 with nothing installed but jest.

```
git clone https://github.com/arthurbernierjr/mambascript && cd mambascript
npm install                 # jest, the only dev dependency
npm install -g .            # links THIS checkout as the global `mamba` / `mambascript`
mamba examples/keywords.mamba
npm test                    # 187 specs, written in MambaScript
```

`npm install -g .` creates a symlink, so after `npm run build` the global
commands use the new compiler immediately; nothing to reinstall.

**Playground.** A sibling project with an Express server, a MambaView page, a
Decision + React page and a 0.5.x legacy page lives in
[`../mamba-playground`](../mamba-playground) (`npm install && npm start`,
then open <http://localhost:3030>). Its README lists every script.

**Examples.** Each file in `examples/` runs with `mamba <file>`:

| File | Shows |
|---|---|
| `keywords.mamba` | every 2.0 sentence keyword, one per line, commented |
| `async.mamba` | `waitForIt`, `waitForAll`, implicit async |
| `errors.mamba` | type warnings with code frames (program still runs); try `--strict` |
| `stdlib.mamba` | the `_` standard library |
| `modules/main.mamba` | `grab … from` and `share` across two files |
| `classes.mamba`, `struct.mamba`, `generics.mamba`, `nullable.mamba` | blueprints, structs and the type system |
| `mambaview.mamba`, `ks.mamba` | MambaView HTML server on <http://localhost:3389> (Ctrl-C to stop) |
| `decision.mamba` | Decision element builder with a fake React pragma |
| `pipeline.mamba` | using the compiler as a library: source → AST → JS |
| `basics.mamba`, `function.mamba`, `existential.mamba`, `ira.mamba`, `dominique.mamba`, `sandbox.mamba` | classic syntax, unchanged since 0.5 |
| `require-extension/foo.mamba` | the `require` hook loading `.mamba` files |

**Editors.** Atom: the `language-mambascript` package highlights `.mamba`
files (version 0.2.0 knows the 2.0 words). VS Code: the extension in
[`../mambascript-vscode-extension`](../mambascript-vscode-extension)
(`code --install-extension *.vsix`). Both include snippets for `blueprint`,
`attempt`, `grab`, `share`, `waitForIt` and `consider`.

## 60-second tour

The program above compiles to this JavaScript (header comment stripped):

```js
var g, Greeter, readFile;
var present = console.log, complain = console.warn;
readFile = require('fs/promises').readFile;
Greeter = function () {
  function Greeter(name) {
    this.name = name;
  }
  Greeter.prototype.greet = async function () {
    var err, template;
    template = await readFile('hello.txt', 'utf8');
    try {
      return template.replace('{name}', this.name);
    } catch (e$) {
      err = e$;
      complain(err.message);
      return 'Hello, ' + this.name;
    }
  };
  return Greeter;
}();
g = new Greeter('Art');
present(await g.greet());
module.exports.Greeter = Greeter;
```

What happened:

- `grab {readFile} from 'fs/promises'` is a `require`.
- `blueprint` is a class; `make Greeter 'Art'` is `new Greeter('Art')`.
- `greet` uses `waitForIt`, so it became an `async function` by itself.
- `attempt` / `onFail` is `try` / `catch`; `complain` is `console.warn`,
  `present` is `console.log`, both declared for you.
- `share {Greeter}` exports it.
- `name :: String` is a type annotation. Hand `make Greeter 42` to the compiler
  and it tells you, with a code frame, that `Int` is not a `String`.

Because the file awaits at the top level too, the whole program is wrapped in an
async function and run immediately.

## Why MambaScript

**It reads like a sentence.** `if user exists then welcome user otherwise signUp()`.
`bail if n > 10`. `panic 'no config'`. The words were picked to be remembered,
not abbreviated.

**Fast enough to not think about.** The compiler loads in about 20 ms, the
hand-written parser reads source at the speed of TypeScript's own parser
(19.5 against 17.8 MB/s on the same programs), a full compile with type
checking runs at over 500 KB/s, and the compiler's own 67 KB source compiles in
under 0.2 s (it was 3 s in 0.5.5). TypeScript is faster at the whole job
(about 2.4x with type checking, 5x without) and starts a little quicker
(47 against 67 ms for one small file); both are well under the time it takes
to notice. `npm run bench:ts` measures it; `docs/perf.md` and
`docs/vs-typescript.md` have the numbers and the feature comparison.

**Types that warn, not nag.** Annotate what you want checked. Mistakes print a
`file:line:col` message with a code frame and the build keeps going; pass
`--strict` when you want them to fail. Leave annotations off and nothing
changes.

**Batteries included.** `_` (the whole of Underscore, ported to MambaScript) is
there whenever you use it. MambaView renders HTML from nested tag functions.
Decision builds React elements without JSX. All of it in a package with zero
runtime dependencies.

**Where it comes from.** I have been coding since I was fourteen, in a class
at Brooklyn Tech where paying attention suddenly made everything make sense.
Years later I saw Michael Ficarra's CoffeeScript Redux and wanted to build a
language the way he had; Jeff Nelson, who built Concourse DB and its query
language from scratch, showed me how to think about it. I forked a fork of the
scrapped Redux and kept going until it was a language with its own principles,
used in production at my startup, for clients, with my students, and at the
space company I worked for. It was going to be KofuScript; when Kobe Bryant
died as I was finishing it, it became MambaScript: Python's and Ruby's feel
without the braces, the JavaScript of it all, and a type system that is strict
when you ask and flexible when you do not. I built it for students who struggle
with syntax before they struggle with ideas: read it, and you get it. The whole
story is at [mambascript.org/story](https://mambascript.org/story/).

**Tested like it matters.** Both parsers run every suite: the conformance
suites under `tdd/lang`, the 0.x legacy suites, the Super Coder course corpus
(`tdd/course`: arrays, strings, linked lists, stacks and queues, hash maps,
trees, heaps, tries, graphs, dynamic programming and more), an original suite
covering every topic of You Don't Know JS (`tdd/ydkjs`), the Smooth MambaScript
book run chapter by chapter against its expected output (`book/`, `tdd/book`),
golden JavaScript baselines (`tdd/golden`), rendered error snapshots
(`tdd/errors`), the CLI through child processes, and a coverage matrix
(`docs/coverage.md`) that fails the build when a feature lacks its page, its
test or its example. The agent skill in `skills/mambascript` teaches Claude Code
and other editors to write it the readable way.

## Keywords

Every MambaScript word and the JavaScript it becomes. The full list with
compiled output for each is in [docs/reference.md](docs/reference.md).

### Classic

| MambaScript | JavaScript | Example |
|---|---|---|
| `blueprint` | `class` | `blueprint Human` |
| `inheritsFrom` | `extends` | `blueprint Hero inheritsFrom Human` |
| `implements` | structural type check | `blueprint Box implements Size` |
| `struct` | type declaration (no output) | `struct Point` |
| `module` | namespace | `module App.Models` |
| `super` | parent call | `super name` |
| `@` | `this` | `@name = name` |
| `forEvery … in` | `for` over an array | `forEvery n in nums` |
| `forEvery … of` | `for … in` over keys | `forEvery k, v of obj` |
| `by` | loop step | `forEvery n in [0..10] by 2` |
| `when` | `case` in a switch, filter in a loop | `when 1 then …` |
| `then` | one-line body | `if ok then go()` |
| `unless` | `if (!…)` | `unless ready then wait()` |
| `until` | `while (!…)` | `until done` |
| `loop` | `while (true)` | `loop` |
| `do` | call immediately | `do (n) -> …` |
| `also`, `and` | `&&` | `a also b` |
| `or` | `\|\|` | `a or b` |
| `is` / `isnt` | `===` / `!==` | `a is b` |
| `not` | `!` | `not done` |
| `areYouA` | `instanceof` | `dog areYouA Animal` |
| `thanos` | `delete` | `thanos obj.key` |
| `typeof` | `typeof` | `typeof value` |
| `yes` / `on` | `true` | `lights = on` |
| `no` / `off` | `false` | `lights = off` |
| `of` | `in` (key membership) | `'name' of obj` |
| `in` | array membership | `2 in [1, 2, 3]` |
| `x?` | exists | `if user?` |
| `a?.b` | soak | `user?.profile?.name` |
| `a ?= b` | assign if null | `options ?= {}` |

### New in 2.0

| MambaScript | JavaScript | Example |
|---|---|---|
| `waitForIt` | `await` (function becomes `async`) | `res = waitForIt fetch url` |
| `waitForAll` | `await Promise.all` | `waitForAll [a(), b()]` |
| `panic` | `throw new Error` / rethrow | `panic 'boom'`, `panic err` |
| `attempt` / `onFail` / `regardless` | `try` / `catch` / `finally` | see tour |
| `present` | `console.log` | `present 'hi'` |
| `complain` | `console.warn` | `complain 'careful'` |
| `otherwise` | `else`, `default:` | `if a then b otherwise c` |
| `consider` | `switch` | `consider n` |
| `keepGoing` | `continue` | `keepGoing if n % 2 is 0` |
| `bail` | `break` | `bail if n > 10` |
| `x exists` | `x?` | `if token exists` |
| `a orElse b` | `a ? b` (existential default) | `name = input orElse 'anon'` |
| `aint` | `!==` | `mood aint 'good'` |
| `nothing` | `null` | `a = nothing` |
| `missing` | `undefined` | `b = missing` |
| `obj has 'k'` | `'k' in obj` | `if config has 'port'` |
| `grab x from 'm'` | `x = require('m')` | `grab {readFile} from 'fs'` |
| `grab 'm'` | `require('m')` | `grab 'dotenv/config'` |
| `share X` | `module.exports = X` | `share Server` |
| `share {a, b}` | `module.exports.a = a; …` | `share {add, sub}` |
| `make` | `new` | `make Human 'Art', 33` |

All the 2.0 words are reserved: you cannot name a variable `share` or `make`.
`from` is only a keyword after `grab`.

## Types

```mamba
n :: Int = 3
x :: Number? = nothing                       # nullable
list :: Int[] = [1, 2, 3]                 # typed array
add :: (Int, Int) -> Int = (a, b) -> a + b
mul :: Int * Int -> Int = (a, b) -> a * b # same thing, other spelling
map<T, U> :: T[] * (T -> U) -> U[]        # generics
map = (xs, f) -> (f x forEvery x in xs)

struct Point
  x :: Number
  y :: Number
p :: Point = {x: 1, y: 2}

blueprint Entity inheritsFrom Base implements Point
  x :: Number
  y :: Number
```

Built-in types: `Any`, `String`, `Int`, `Float`, `Number`, `Boolean`, `Null`,
`Undefined`, `Void`. Anything you do not annotate is `Any` and is never
complained about.

When something does not line up:

```
$ mamba -c app.mamba
app.mamba:1:1 TypeError required:
Int
assignee:
String
1 : age :: Int = 'thirty'
^ : ^
```

| Mode | How | What happens |
|---|---|---|
| warn (default) | nothing to do | message on stderr, compile continues |
| error | `--strict`, `typeCheck: 'error'`, `MAMBA_TYPECHECK=error` | compile fails, exit 1 |
| off | `--no-typecheck`, `typeCheck: 'off'`, `MAMBA_TYPECHECK=off` | checker skipped |

The annotation syntax needs spaces: `a :: B` is a type, `a::b` is prototype
access.

## Async

`waitForIt` is `await`. There is no `async` keyword: any function whose own body
contains `waitForIt` (or `waitForAll`) is emitted as `async function`.

```mamba
fetchUser = (id) ->
  res = waitForIt fetch "/users/#{id}"
  waitForIt res.json()

both = -> waitForAll [fetchUser(1), fetchUser(2)]
```

```js
fetchUser = async function (id) {
  var res;
  res = await fetch('/users/' + id);
  return await res.json();
};
both = async function () {
  return await Promise.all([fetchUser(1), fetchUser(2)]);
};
```

Comprehensions and `consider`/`attempt` used as values work too. A `waitForIt`
at the top level of a file wraps the program in an async function that runs
immediately. The one place it is refused is a `blueprint` constructor, because
JavaScript constructors cannot be async.

## Errors

```mamba
attempt
  config = JSON.parse text
onFail err
  complain "bad config: #{err.message}"
  panic err                      # rethrow
regardless
  present 'checked config'

panic 'no port given' unless config has 'port'
```

`panic 'text'` throws a fresh `Error`; `panic value` throws the value as is.

## Standard library

Use `_` and it is there:

```mamba
evens = _.filter [1, 2, 3, 4], (n) -> n % 2 is 0
byAge = _.sortBy people, (p) -> p.age
copy  = _.cloneDeep state
```

The compiler inserts `var _ = require('mambascript/stdlib')` at the top of any
program that uses `_` without declaring it. It is Underscore, ported to
MambaScript, with no global: `each`, `map`, `reduce`, `filter`, `find`,
`every`, `some`, `include`, `pluck`, `max`, `min`, `sortBy`, `groupBy`,
`first`, `last`, `rest`, `compact`, `flatten`, `uniq`, `without`, `range`,
`zip`, `keys`, `values`, `extend`, `clone`, `cloneDeep`, `isEqual`,
`isString`, `isArray`, `isFunction`, `bind`, `memoize`, `once`, `delay`,
`defer`, `wrap`, `compose`, `uniqueId`, `template`, `identity`, `times` and
the rest. Also reachable as `MambaScript.stdlib` and `require 'mambascript/stdlib'`.

## MambaView

HTML templates are MambaScript functions; tags are function calls.

```mamba
grab {MambaView} from 'mambascript'

layout = ->
  doctype 5
  html ->
    head -> title 'Hi'
    body ->
      h1 '#top.big', 'Hello'
      p -> text @name

page = MambaView.render layout, {name: 'mamba'}
# <!DOCTYPE html><html><head><title>Hi</title></head>
# <body><h1 id="top" class="big">Hello</h1><p>mamba</p></body></html>
```

- `MambaView.render template, data, options` returns a string; `data` is `@`
  inside the template.
- `MambaView.compile template, options` returns a standalone
  `(data) -> html` function with no dependency on the compiler.
- First-argument shorthand `'#id.class.other'`; `data: {k: v}` becomes
  `data-k="v"`; `checked: yes` becomes `checked="checked"`; void elements
  self-close.
- Helpers inside a template: `doctype`, `text`, `h` (escape), `comment`,
  `mambascript ->` (inline `<script>` compiled from MambaScript), `ie`,
  `yieldMe`, `tag`.
- Options: `locals` (variables by name), `hardcode`, `format` (indented
  output), `autoescape`, `cache`.
- `MambaView.adapters.express` plugs into Express. `MambaScript.BlackMamba` is
  the same object, and `require 'mambascript/mambaview'` works too.

`examples/ks.mamba` serves a MambaView page from a plain `http` server.

## Decision

Decision builds elements for React, Preact or any `createElement` pragma, with
the same tag-function style as MambaView. This is the pattern used on
mambascript.org:

```mamba
grab Decision from 'mambascript/decision'
grab React from 'react'
{useState} = React
$ = Decision(React).$

Counter = (props) ->
  [count, setCount] = useState 0
  $ 'main', {className: 'counter'}, ->
    $ 'h1', "#{count}"
    $ 'button', {onClick: -> setCount count + 1}, -> $.text 'more'

share Counter
```

`tags = Decision(React)` also gives you every HTML tag as a bound function
(`tags.div '#app.dark', -> tags.h1 'hi'`), plus `tags.pureComponent`,
`tags.text` and `tags.use plugin`. Selector shorthand, `className` merging and
`data:` expansion behave as in MambaView; self-closing tags refuse children.

## In the browser

`src/browser.mamba` is the compiler's browser entry (the playground on
mambascript.org bundles it). Compile it with `mamba -c --bare` and bundle with
esbuild or webpack **without renaming functions** (`--keep-names` in esbuild):
the optimiser and the type checker dispatch on `node.constructor.name`, so a
minifier that renames classes breaks every compile at run time.

## Command line

`mamba` is the everyday command:

| | |
|---|---|
| `mamba app.mamba [args]` | run a file |
| `mamba -c a.mamba b.mamba -o lib` | compile files into a directory |
| `mamba -z src/*.mamba -o dist` | compile with ESM-style `import`/`export` output |
| `mamba -p file.mamba` | print compiled JavaScript |
| `mamba -j bundle.js -c src/*.mamba` | concatenate into one file |
| `mamba init my-app` | scaffold a project |
| `mamba` | REPL (`present`, `complain` and `stdlib` are predefined; `_` holds the last result) |
| `--strict`, `--no-typecheck`, `--bare`, `--debug`, `--csast`, `-v`, `-h` | |
| `--json` | print compile errors as one JSON array on stderr (code, file, line, column, endColumn, headline, why, fix, see), for editors |
| `--esm`, `--cjs` | choose the module output: ES modules (`import`/`export`; the default in a `"type": "module"` package) or CommonJS. `node --import mambascript/esm.js app.mamba` runs `.mamba` files as ES modules |

`mambascript` is the fine-grained compiler, happy on stdin/stdout:

| | |
|---|---|
| `mambascript --js -i in.mamba -o out.js` | compile one file |
| `mambascript --js < in.mamba` | stdin to stdout |
| `mambascript --js --source-map-file out.js.map -i in.mamba -o out.js` | with a source map |
| `mambascript --source-map -i in.mamba` | print only the map |
| `mambascript --parse` / `--compile` | print the MambaScript or JavaScript AST |
| `mambascript --cli "present 1" --js` | compile a string |
| `mambascript script.mamba a b` | run (`--eval` implied) |
| `--bare`, `--strict`, `--no-typecheck`, `--no-optimise`, `--debug`, `--repl`, `-I lib` | |

## Using with Node and Jest

Loading the package installs the `require` hook, so one `require` is all it
takes before `.mamba` files load directly (type checking in warn mode, or
whatever `MAMBA_TYPECHECK` says). In a CommonJS JavaScript entry point:

```js
require('mambascript');
const app = require('./app.mamba');
```

From a JavaScript entry point that never mentions the package, use Node's
preload flag instead: `node -r mambascript index.js`. The old
`require('mambascript').register()` still works and is now a no-op.

Jest needs one line in `package.json`:

```json
"jest": {
  "moduleFileExtensions": ["mamba", "js"],
  "transform": { "\\.mamba$": "mambascript/jest" },
  "testMatch": ["<rootDir>/tdd/**/*.spec.mamba"]
}
```

`mamba init` writes exactly this, plus a first spec. Specs are ordinary
MambaScript (`describe`, `it`, `expect`); end each `it` body with an explicit
`return` so the implicit return value is not handed to jest.

**Reference project.** [`../mamba-cookout`](../mamba-cookout) is a complete
Express 5 API (JWT auth, bcrypt passwords, an in-memory Mongoose-shaped store,
MambaView pages) written in 2.0 with a supertest suite that boots it and hits
every route, under both parsers and with the type checker in error mode. It is
a rewrite of a production MambaScript 0.5 app and shows the shape of a real
project: `grab`/`share` modules, `blueprint`s, `waitForIt` handlers, typed
config, `mambascript/jest`.

Source maps: `mambascript --js --source-map-file`, and the hook maps runtime
stack traces back to `.mamba` lines.

## Contributing and building

The compiler is written in MambaScript and compiles itself. `src/` holds the
source, `lib/` the committed compiled compiler, `vendor/` the vendored
JavaScript printer and source-map libraries (patched in-house, see
`vendor/README.md`), `tools/pegjs/` the generator for the fallback PEG parser, `tdd/` the jest
suites, `examples/` runnable programs, `docs/` the reference.

```
npm install              # jest only
npm run build            # bootstrap: lib -> stage1 -> stage2 -> stage3 (must be identical),
                         # smoke tests, parity gate, sister-project compatibility gate, atomic swap,
                         # jest, sister suites; rolls back lib/ if anything fails before the swap
npm run build:check      # the same, without swapping lib/
npm test
npm run check:sync       # lib/ matches compile(src/)
npm run check:deps       # nothing requires a package outside Node's builtins
npm run vendor:verify    # vendored trees match their recorded versions and patches
npm run compat           # compile the sister projects with the current compiler (the two sites, the
                         # playground and public example apps: SISTERS in scripts/lib.js)
npm run compat:test      # run the sister projects' own jest suites against lib/ (the build does this last)
npm run bench            # load, parse and compile throughput per parser; `node scripts/bench.js lib lib.prev` compares builds
node scripts/parity.js   # both parsers over every .mamba file: positions, JS, source maps, warnings must match
node scripts/perf-gate.js  # the fast parser must stay >= 5x the PEG parser
```

The parser is hand-written (`src/lexer.mamba`, `src/fast-parser.mamba`);
`src/grammar.pegjs` is the reference grammar and still generates the fallback
parser (`--parser peg`). `npm run build` refuses to swap `lib/` unless `src/`
compiles identically with both parsers and `scripts/parity.js` is clean.

One rule: `src/*.mamba` is compiled by the compiler already in `lib/`, so new
syntax may only be used inside `src/` after a build containing it has shipped.
Tests and examples can use it right away.

## Migrating from 0.5.x

- New reserved words: `waitForIt`, `waitForAll`, `panic`, `attempt`, `onFail`,
  `regardless`, `otherwise`, `keepGoing`, `bail`, `consider`, `exists`,
  `orElse`, `aint`, `nothing`, `missing`, `has`, `grab`, `share`, `make`.
  Rename variables that used them.
- Type warnings now print. They were being swallowed before. `--no-typecheck`
  silences them; `--strict` makes them fatal.
- `present` is declared with a real `var`, and `complain` and `_` join it.
- `--minify` is gone (no more esmangle); so are `coffeescript`, `lodash` and
  every other runtime dependency.
- `register()` is no longer needed: loading the package installs the hook. Calling it still works.
- Unchanged: `require('mambascript').register()`, `grab {MambaView} from 'mambascript'`,
  `grab Decision from 'mambascript/decision'`, `Decision(React).$`.

## Roadmap

Native ESM `import`/`export` behind `grab`/`share`, object rest/spread and
destructuring defaults, `??`, `let`/`const` output, `--watch`, a single
unified CLI, and porting `vendor/` to MambaScript.

## Credits

MambaScript grew out of [TypedCoffeeScript](https://github.com/mizchi/TypedCoffeeScript)
and [CoffeeScriptRedux](https://github.com/michaelficarra/CoffeeScriptRedux).
MambaView descends from CoffeeKup and Markaby; the standard library from
Underscore. Vendored libraries keep their licences in `vendor/`.

## License

MIT. See [LICENSE](LICENSE).
