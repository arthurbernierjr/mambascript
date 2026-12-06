# MambaScript against IcedCoffeeScript

IcedCoffeeScript (Max Krohn, 2011 onwards) is CoffeeScript with two
keywords, `await` and `defer`, that turn callback-passing code into
straight-line code. The compiler rewrites every function that contains
`await` into continuation-passing style and ships a small runtime (`iced`)
to do the bookkeeping. MambaScript 2.0 gets the same straight-line shape from
promises: `waitForIt` is JavaScript's `await`, `waitForAll` is
`await Promise.all`, and a function that uses either becomes `async` by
itself. This page shows how each Iced pattern is written in MambaScript, what
has no equivalent, and every CoffeeScript-level difference that carries over,
because Iced is a dialect of CoffeeScript 1 (the 1.x and 108.x releases track
CoffeeScript 1.12; a later "iced3" line tracked CoffeeScript 2, and I have not
checked it in the same detail).

How this page was made (2026-12-05): every `mamba` block was compiled with
MambaScript 2.0.0 on Node 24 (`mamba -c -p --strict` and `mambascript --js
--bare --strict --parser peg`) and the ones with output were run. The `coffee`
blocks are Iced and are not compiled here; they are written from the Iced
README and language notes, and where I am not sure of an Iced detail the
entry says so. Read docs/vs-coffeescript.md first for the CoffeeScript
differences; this page repeats only what changes for Iced.

Contents: [the Iced model](#1-the-iced-model-and-its-mambascript-shape) ·
[side by side](#2-side-by-side) · [what has no equivalent](#3-what-has-no-equivalent) ·
[CoffeeScript 1 differences that carry over](#4-coffeescript-1-differences-that-carry-over)

---

## 1. The Iced model and its MambaScript shape

### 1.1 `await` / `defer` (continuations) against `waitForIt` (promises)

**Iced**: `await` opens a block; inside it, each `defer slot` creates a
callback that fills `slot` when called; the code after the block runs once
every deferred callback has fired. The function containing `await` returns
immediately (its value is not meaningful) and the rest of its body runs
later; callers therefore pass a callback too.

```coffee
fetchUser = (id, cb) ->
  await $.getJSON "/users/#{id}", defer user
  cb user
```

**MambaScript 2.0**: `waitForIt` waits for a promise and gives its value;
the function is compiled as `async function` and returns a promise; callers
`waitForIt` it in turn. `await` and `defer` are not keywords: `x = await p`
compiles to a *call* `await(p)` and throws `ReferenceError: await is not
defined` when it runs, and `defer` is a plain name you may use.

```mamba
fetchUser = (id) ->
  res = waitForIt fetch "/users/#{id}"
  waitForIt res.json()
```

```js
fetchUser = async function (id) {
  var res;
  res = await fetch('/users/' + id);
  return await res.json();
};
```

**Why**: promises are the asynchronous value JavaScript settled on after Iced
was designed; `async`/`await` in the engine do what Iced's CPS transform did
in the compiler, with no runtime and with ordinary return values. The cost:
callback-style APIs (Node's `fs.readFile(path, cb)`, old client libraries)
need a promise wrapper first (2.4), which Iced's `defer` did for free.

### 1.2 `autocb`

**Iced**: naming a parameter `autocb` makes the function call it
automatically when the body finishes, with the function's return value;
`return x` inside it means `autocb x`.

```coffee
delay = (ms, autocb) ->
  await setTimeout defer(), ms
  'done'
```

**MambaScript 2.0**: an async function's return value *is* what the caller
gets, so there is nothing to name: the last expression (or `return`) resolves
the promise.

```mamba
delay = (ms) ->
  waitForIt make Promise (resolve) -> setTimeout resolve, ms
  'done'
```

```js
delay = async function (ms) {
  await new Promise(function (resolve) {
    return setTimeout(resolve, ms);
  });
  return 'done';
};
```

### 1.3 The `iced` runtime

**Iced**: compiled code calls `iced.Deferrals`, `__iced_k`,
`__iced_deferrals`, `iced.Rendezvous`; the runtime is inlined into every
compiled file by default or required from `iced-runtime` (`-I inline`,
`-I node`, `-I window`, `-I none`), and `iced.trace` / stack-trace options
exist for debugging the transformed code.

**MambaScript 2.0**: no runtime for async at all. The output is a native
`async function` with `await` and `Promise.all`; the only helpers MambaScript
ever emits are for classes, `in`, and object rest (`extends$`, `in$`,
`objectWithoutKeys$`), and only when used. Nothing to include, no flag.

```mamba
both = -> waitForAll [fetchUser(1), fetchUser(2)]
```

```js
both = async function () {
  return await Promise.all([fetchUser(1), fetchUser(2)]);
};
```

**Why**: zero runtime dependencies is a locked decision for 2.0 (README,
"Why MambaScript"). The cost: Node 18 or newer and a browser with native
`async`/`await` (every current one).

### 1.4 Where `await` may appear

**Iced**: `await` is a statement block; it can sit anywhere in a function
body, inside loops, `if`, `try`; the whole function is transformed. At the
top level of a file it works too (the file becomes continuation-shaped).

**MambaScript 2.0**: `waitForIt` is an expression with unary precedence
(`(waitForIt p).name`, `waitForIt a + b` do what they say); it may appear in
loops, conditions, comprehensions, `consider` and `attempt` used as values
(those become awaited async IIFEs), and at the top level of a file, which
wraps the program in an immediately-invoked async function (or is a
top-level `await` in `--esm` output). The one refusal: a `blueprint`
constructor, because constructors cannot be async.

```mamba
fetchUser = (id) -> Promise.resolve {id}
user = waitForIt fetchUser 7
present user.id
```

```js
(async function () {
  var fetchUser, user;
  var present = console.log;
  fetchUser = function (id) {
    return Promise.resolve({ id: id });
  };
  user = await fetchUser(7);
  present(user.id);
}.call(this));
```

Running it prints `7`.

---

## 2. Side by side

Every MambaScript program in this section was compiled with both parsers and
run; the printed output is quoted.

### 2.1 Serial requests

**Iced**: one `await` after another; each waits for its `defer` before the
next line runs.

```coffee
await fetchUser 1, defer a
await fetchUser a.id + 1, defer b
console.log a.name, b.name
```

**MambaScript 2.0**:

```mamba
fetchUser = (id) -> make Promise (resolve) -> setTimeout (-> resolve {id, name: "user#{id}"}), 5

main = ->
  a = waitForIt fetchUser 1
  b = waitForIt fetchUser a.id + 1
  present a.name, b.name

main()
```

Prints `user1 user2`.

### 2.2 Parallel requests: `defer` in a loop against `waitForAll`

**Iced**: the signature move. Several `defer`s inside one `await` block fire
their requests together; the block ends when all have called back. Each
`defer` names where its result lands (`results[i]`).

```coffee
results = []
await
  for id in [1, 2, 3]
    fetchUser id, defer results[id - 1]
console.log (u.name for u in results)
```

(The serial version is the same loop with the `await` inside it:
`for id in ids then await fetchUser id, defer results[id - 1]`.)

**MambaScript 2.0**: start every promise first (a comprehension does it in
one line), then `waitForAll` them; the results come back in order.

```mamba
fetchUser = (id) -> make Promise (resolve) -> setTimeout (-> resolve {id, name: "user#{id}"}), 5

main = ->
  users = waitForAll (fetchUser id forEvery id in [1, 2, 3])
  present (u.name forEvery u in users)

main()
```

```js
main = async function () {
  var id, u, users;
  users = await Promise.all(function (accum$) {
    for (var cache$ = [1, 2, 3], i$ = 0, length$ = cache$.length; i$ < length$; ++i$) {
      id = cache$[i$];
      accum$.push(fetchUser(id));
    }
    return accum$;
  }.call(this, []));
  …
};
```

Prints `[ 'user1', 'user2', 'user3' ]`. The serial version is 2.1's shape
inside a loop: `forEvery id in ids` then `users.push waitForIt fetchUser id`.

**Why**: Iced's "put the `await` around the loop or inside it" is exactly
"collect the promises or await each one"; `waitForAll` names the parallel
case so the two cannot be confused by indentation alone.

### 2.3 Error handling

**Iced**: errors travel as the first callback argument by Node convention;
you bind it with `defer err, data` and test it. `try`/`catch` around an
`await`: the 1.x line did not catch an error thrown after the `await`
boundary as far as I know (the continuation runs outside the `try`), and
later versions changed the rules; I am not certain of the details, so Iced
code in the wild checks `err` by hand.

```coffee
await fs.readFile path, 'utf8', defer err, text
if err
  console.warn "could not read: #{err.message}"
else
  console.log text
```

**MambaScript 2.0**: a rejected promise becomes an exception at the
`waitForIt`, so `attempt` / `onFail` / `regardless` work across it, and an
error thrown inside an async function rejects its promise for the caller.

```mamba
flaky = (ok) -> if ok then Promise.resolve 'fine' otherwise Promise.reject make Error 'server down'

main = ->
  attempt
    present waitForIt flaky yes
    present waitForIt flaky no
  onFail err
    complain "caught: #{err.message}"
  regardless
    present 'finished'

main()
```

Prints `fine`, `caught: server down`, `finished`.

### 2.4 A callback-style API (what `defer` wrapped for you)

**Iced**: `defer` turns any `(err, result)` callback into a slot.

```coffee
await readConfig 'app.json', defer err, text
```

**MambaScript 2.0**: wrap the call in a promise once, or use `util.promisify`
for Node-style callbacks; then `waitForIt` it.

```mamba
grab {promisify} from 'util'

readConfig = (path, callback) -> setTimeout (-> callback nothing, "contents of #{path}"), 5

main = ->
  text = waitForIt make Promise (resolve, reject) ->
    readConfig 'app.json', (err, data) -> if err then reject err otherwise resolve data
  present text
  readConfigAsync = promisify readConfig
  present waitForIt readConfigAsync 'other.json'

main()
```

Prints `contents of app.json`, `contents of other.json`.

**Why**: this is the one place Iced is shorter. In 2026 nearly every API
(fetch, `fs/promises`, database drivers) already returns promises, so the
wrapper is rare and `promisify` covers the rest.

### 2.5 Waiting for a timer

**Iced**:

```coffee
await setTimeout defer(), 100
console.log 'later'
```

**MambaScript 2.0**: a `sleep` helper, written once.

```mamba
sleep = (ms) -> make Promise (resolve) -> setTimeout resolve, ms

main = ->
  waitForIt sleep 10
  present 'ten milliseconds later'

main()
```

Prints `ten milliseconds later`.

### 2.6 `iced.Rendezvous` (first to finish, or any order)

**Iced**: a `Rendezvous` collects deferrals with ids and `wait`s for them one
at a time in completion order, which is how "whichever comes first" and
"handle each as it lands" are written.

```coffee
rv = new iced.Rendezvous
slow 100, rv.id('slow').defer()
fast 50, rv.id('fast').defer()
await rv.wait defer which
console.log which      # 'fast'
```

**MambaScript 2.0**: `Promise.race` for the first, `Promise.allSettled` for
every outcome without throwing, `Promise.any` for the first success; for
"handle each as it lands", attach a `.then` to each promise and `waitForAll`
the results.

```mamba
slow = make Promise (resolve) -> setTimeout (-> resolve 'slow'), 20
fast = make Promise (resolve) -> setTimeout (-> resolve 'fast'), 5

main = ->
  winner = waitForIt Promise.race [slow, fast]
  present winner
  results = waitForIt Promise.allSettled [slow, Promise.reject(make Error 'nope')]
  present (r.status forEvery r in results)

main()
```

Prints `fast`, then `[ 'fulfilled', 'rejected' ]`.

### 2.7 `autocb` and returning a value

**Iced**:

```coffee
finish = (autocb) ->
  console.log 'working'
  'result'
finish (r) -> console.log r
```

**MambaScript 2.0**: the callback parameter disappears; the caller awaits the
value.

```mamba
finishAsync = ->
  present 'working'
  'result'

main = -> present waitForIt finishAsync()
main()
```

Prints `working`, `result`. (A plain callback-taking function still works in
MambaScript, of course; it is just not what `waitForIt` is for.)

### 2.8 Top-level `await`

Both allow it (1.4): in MambaScript the file is wrapped in an async IIFE, or
becomes a top-level `await` in an ES module.

---

## 3. What has no equivalent

### 3.1 `await`, `defer`, `autocb`, `iced` as words

In MambaScript none is reserved. `defer = (x) -> x` compiles and runs;
`await p` compiles to the call `await(p)` and fails at run time (1.1); a
parameter named `autocb` is an ordinary parameter and is never called for
you; there is no `iced` object. An Iced file therefore does not fail to
compile in MambaScript: it fails to run, with `ReferenceError: await is not
defined` (or a silent no-op for `autocb`). That is the first thing to look
for when porting.

```mamba
defer = (x) -> x
present defer 3
```

Prints `3`.

### 3.2 The runtime flags

`-I inline|node|window|none`, `--runtime`, `iced.trace`: nothing to
configure (1.3).

### 3.3 Deferred slots that write into members and arrays

`defer @user`, `defer results[i]`, `defer err, data` are Iced's way of
naming where a result goes. In MambaScript the result is the value of the
`waitForIt` expression, so assign it wherever you like: `@user = waitForIt
load()`, `results[i] = waitForIt load i`, and a function that calls back with
`(err, data)` is wrapped as in 2.4.

```mamba
blueprint Profile
  load: (id) ->
    @user = waitForIt fetchUser id
    @user
```

### 3.4 Function return values

An Iced function containing `await` returns `undefined` to its caller at the
first `await` (its result comes through a callback or `autocb`). A MambaScript
function containing `waitForIt` returns a promise of its last expression. Code
that relied on an Iced function returning nothing and signalling through
`autocb` becomes code that returns a value.

---

## 4. CoffeeScript 1 differences that carry over

Iced's base language is CoffeeScript 1.12, so every entry in
docs/vs-coffeescript.md applies, and a few of them read differently against
CoffeeScript 1. This section lists them all, briefly, with the CoffeeScript 1
angle; the headlines and codes are the ones the compiler prints.

### 4.1 Classes and `super`

**CoffeeScript 1 / Iced**: ES5 constructor functions with an `__extends`
helper; bare `super` forwards every argument; `super()` passes none;
`super.method()` is not supported.

**MambaScript 2.0**: the same ES5 output (`extends$`, `A.__super__`), so
porting Iced classes is close to mechanical, with two differences: `super()`
**forwards every argument** (it means the same as bare `super`, unlike
CoffeeScript 1 where it passes none), and a splat after `super`
(`super args...`) crashes the 2.0.0 compiler with an internal error rather
than a diagnostic; name the arguments (`super a, b`). `super.m()` is MS1117
"super followed by a property access is not supported" in both.

```mamba
blueprint Animal
  constructor: (@name) ->
  speak: (loud) -> if loud then @name.toUpperCase() otherwise @name
blueprint Dog inheritsFrom Animal
  speak: (loud) -> super(loud) + ' woof'
  shout: -> super
rex = make Dog 'rex'
present rex.speak yes
```

Prints `REX woof`.

### 4.2 `=>` and `arguments`

**CoffeeScript 1 / Iced**: `=>` is a `function` with `_this` captured;
`arguments` inside it is its own.

**MambaScript 2.0**: the same (`this$`). No change when porting (this is the
one spot where Iced and MambaScript agree against CoffeeScript 2).

### 4.3 Modules

**CoffeeScript 1 / Iced**: no `import`/`export`; `require` and
`module.exports` by hand (Iced itself is often used in Node and in the
browser with a bundler).

**MambaScript 2.0**: `require` and `module.exports` still work; `grab` /
`share` are the sentence forms and also give ES-module output with `--esm`.

```mamba
fs = require 'fs'
grab {join} from 'path'
share {join}
```

### 4.4 Operators and literals rejected with a hint

All present in CoffeeScript 1.12 and Iced, all rejected: `===` / `!==`
(MS1124 "=== is JavaScript; MambaScript spells it is"), `//` (MS1025 "// is
not an operator, and an empty regular expression is not allowed"), `%%`
(MS1125 "unexpected '%'"), `.5` (MS1125 "unexpected '.'"), splice assignment
`a[1..2] = x` (MS1105 "the left side of = is not something that can be
assigned to"), `while … when` (MS1119 "expected an indented block or then,
found 'when'"), a trailing comma continuing an implicit call (MS1101 "this
line is indented but nothing opened a block"), an indented operand after a
trailing operator (MS1107 "the right side of + is indented"), `function`,
`var`, `let`, `const` (MS1124). `**` compiles to `Math.pow` in both
CoffeeScript 1 and MambaScript.

```mamba
same = a is b
half = Math.floor 7 / 2
x = 0.5
list.splice 1, 2, 9
total = a +
b
```

### 4.5 Things that behave differently at run time

- A string broken across lines keeps its newline in MambaScript;
  CoffeeScript 1 joins the lines with a space.
- `panic 'text'` throws an `Error`; CoffeeScript's `throw 'text'` (still
  accepted in MambaScript) throws the string.
- `or=` needs a name assigned earlier; `?=` declares (CoffeeScript declares
  for both).
- A line starting with `.` after an unparenthesised trailing callback attaches
  to the callback body; wrap the callback (`.map((x) -> x * 2)`).
- `f a: 1 if c` guards the value, not the call (an open bug); write
  `f {a: 1} if c`.
- The last expression of `finally` / `regardless` is not the value of the
  `try` / `attempt` (CoffeeScript 1 agrees; MambaScript 0.5 did not).
- `bail` (`break`) inside `consider` (`switch`) leaves the switch in both;
  MambaScript adds labels (`name: forEvery …`, `bail name`), which
  CoffeeScript 1 lacks.
- Spreads go through `Array.from` (iterators spread; CoffeeScript 1 used
  `[].slice.call`, which does not).
- `a?.b` repeats the chain instead of caching it, so a getter runs twice.

```mamba
s = 'one
two'
attempt
  panic 'boom'
onFail e
  present e areYouA Error
name = nothing
name or= 'anon'
rows: forEvery row in grid
  forEvery cell in row
    bail rows if cell is target
present 'searched'
```

### 4.6 New since CoffeeScript 1 that Iced does not have

Generators (`yield`, `yield from`), `for … from` over iterables, async
generators (`for waitForIt x from`), tagged templates (`tag"…"`), object
rest and spread (`{a..., b: 1}`, `{id, rest...} = o`), destructuring
defaults (`{age = 18} = p`), computed keys `{[k]: v}`, numeric separators
and BigInt, labeled loops, every regex flag, the type system (`x :: Int`,
`struct`, `implements`, generics), `grab`/`share` with ES-module output, and
the sentence keywords (`blueprint`, `make`, `consider`, `attempt`, `panic`,
`forEvery`, `bail`, `keepGoing`, `nothing`, `missing`, `exists`, `orElse`,
`has`, `present`, `complain`). Each is documented with its JavaScript in
docs/reference.md.

```mamba
numbers = ->
  yield 1
  yield from [2, 3]
forEvery n from numbers() when n > 1
  present n
{id, safe...} = user
query = sql"""
  SELECT * FROM users WHERE id = #{id}
  """
```

### 4.7 Reserved words

An Iced program may use `make`, `share`, `bail`, `has`, `exists`, `missing`,
`nothing`, `panic`, `attempt`, `consider`, `grab` and the other 2.0 words as
variable names (and, being Iced, uses `defer`, `await`, `autocb` and `iced`,
which stay free in MambaScript). Rename the first group: `missing = …` is
MS1106 "missing is a keyword and cannot be assigned to", `make = 1` is MS1118
"expected a class or constructor after make, found '='", `share = 1` is
MS1107 "expected a value or a {list of names} after share, found '='".

### 4.8 Tooling

`iced` (the CLI, same flags as `coffee` 1.x plus `-I`) against `mamba`
(run, compile, REPL, `init`) and `mambascript` (stdin/stdout, source maps,
AST); `require 'iced-coffee-script/register'` against `require 'mambascript'`
(automatic registration); `mambascript/jest` for tests; `--esm` and the
`node --import mambascript/esm` loader have no Iced counterpart. The
docs/vs-coffeescript.md tooling table has the full list.

---

## In one paragraph

Porting Iced: replace each `await f args, defer x` with `x = waitForIt f args`
(wrap a callback API in a promise first, or `promisify` it); a loop of
`defer`s inside one `await` becomes `waitForAll` over a comprehension; drop
`autocb` and return the value; check errors with `attempt`/`onFail` instead
of `err`; remove the runtime flags. Then apply the CoffeeScript 1 list:
rename the reserved words, fix `===`, `//`, `%%`, `.5`, splices and
`while … when`, remember that `super()` forwards everything and a splat after
`super` does not compile, that multi-line strings keep their newline, and that
`or=` wants an assigned name.
