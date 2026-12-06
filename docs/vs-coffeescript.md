# MambaScript against CoffeeScript 2

MambaScript grew out of CoffeeScript Redux and TypedCoffeeScript. The languages
share indentation-based syntax, `->` and `=>`, comprehensions, ranges,
heregexes, `is`/`isnt`/`and`/`or`/`not`/`yes`/`no`/`on`/`off`. It is not a
CoffeeScript superset and does not try to be: it adds sentence keywords, a
gradual type checker and stricter line rules, and it drops a handful of
CoffeeScript forms on purpose. This page lists every difference we know of,
in both directions, for people moving between the two.

How this page was made (2026-12-05): every `mamba` block was compiled with
MambaScript 2.0.0 on Node 24 (`mamba -c -p --strict` with the default parser
and `mambascript --js --bare --strict --parser peg` with the fallback), and
the error headlines and codes are quoted from the compiler. The `coffee`
blocks are not compiled here (there is no CoffeeScript in this repository):
they describe CoffeeScript 2.7 from its language reference and changelog, and
where a CoffeeScript detail is uncertain the entry says so instead of guessing.
The last section covers MambaScript 0.5 to 2.0, since 0.5 was closer to
CoffeeScript than 2.0 is.

Contents: [the words](#1-the-words) · [rejected with a hint](#2-forms-that-are-rejected-with-a-hint)
· [looks the same, behaves differently](#3-looks-the-same-behaves-differently) ·
[types](#4-the-type-system) · [error messages](#5-error-messages) ·
[compiled output](#6-the-compiled-output) · [tooling](#7-tooling) ·
[0.5 to 2.0](#8-mambascript-05-to-20)

---

## 1. The words

### 1.1 What is shared

**CoffeeScript 2**: `is`, `isnt`, `and`, `or`, `not`, `yes`, `no`, `on`, `off`,
`unless`, `until`, `loop`, `then`, `when`, `by`, `do`, `of`, `in`, `@`, `::`,
`?`, `?.`, `?=`, splats `args...`, ranges `[1..5]`, slices `list[1...3]`,
heredocs `"""`, heregexes `///…///`, `#` and `###` comments, embedded
JavaScript in backticks, chained comparisons `1 < x < 10`, postfix `if` /
`unless` / `for` / `while`, everything-is-an-expression, implicit returns,
implicit calls `f a, b`, implicit objects `f a: 1`.

```coffee
greet = (name) -> "hi #{name}" unless name is 'nobody'
evens = (n for n in [1..10] when n % 2 is 0)
```

**MambaScript 2.0**: the same program compiles unchanged.

```mamba
greet = (name) -> "hi #{name}" unless name is 'nobody'
evens = (n for n in [1..10] when n % 2 is 0)
ok = 1 < x < 10 and x not in [3, 4]
name = user?.profile?.name ? 'anon'
options ?= {}
```

`==` is also accepted and compiles to `===`, exactly as CoffeeScript does
(`a == b` becomes `a === b`; there is no loose equality in either language).

**Why**: the resemblance is historical. Everything in this list means the
same thing in both languages; the rest of this page is what differs.

### 1.2 The sentence words have JavaScript-word synonyms, in one direction

**CoffeeScript 2**: `class`, `extends`, `new`, `instanceof`, `delete`, `for`,
`switch`, `else`, `try`, `catch`, `finally`, `throw`, `break`, `continue`,
`in` (membership), `await`, `import`, `export`.

```coffee
class Dog extends Animal
  speak: -> super() + ' woof'
rex = new Dog 'Rex'
throw new Error 'no' unless rex instanceof Animal
```

**MambaScript 2.0**: each construct has a sentence word, and most of the
JavaScript words still work as synonyms (`class`, `extends`, `new`,
`instanceof`, `delete`, `for`, `switch`, `else`, `try`, `catch`, `finally`,
`throw`, `break`, `continue`). The exceptions are the module and async words:
`await`, `async`, `import` and `export` are **not** synonyms (1.9, 2.4).

```mamba
class Dog extends Animal
  speak: -> super() + ' woof'
rex = new Dog 'Rex'
throw new Error 'no' unless rex instanceof Animal

blueprint Cat inheritsFrom Animal
  speak: -> super() + ' meow'
tom = make Cat 'Tom'
panic 'no' unless tom areYouA Animal
```

Both halves compile to the same shape of JavaScript (`Dog = function (super$) { extends$(Dog, super$); … }(Animal)`, `rex = new Dog('Rex')`).

**Why**: the sentence words are the house style (the README's keyword table
is the canonical list); the synonyms exist so CoffeeScript habits do not
block anyone. The cost is two spellings for one thing. The style guide and the
agent skill always write the sentence form.

### 1.3 `blueprint` / `inheritsFrom` / `make` (classes)

**CoffeeScript 2**: `class A extends B`, `new A`; compiles to a native ES2015
`class` with `extends` and `super`.

```coffee
class Hero extends Human
  constructor: (name, @power) ->
    super name
  greet: -> super() + '!'
```

**MambaScript 2.0**: `blueprint A inheritsFrom B`, `make A`; compiles to an
ES5 constructor function with an `extends$` helper and `A.__super__`.

```mamba
blueprint Hero inheritsFrom Human
  constructor: (name, @power) ->
    super name
  greet: -> super() + '!'
```

```js
Hero = function (super$) {
  extends$(Hero, super$);
  function Hero(name, param$) {
    this.power = param$;
    Hero.__super__.constructor.call(this, name);
  }
  Hero.prototype.greet = function () {
    return Hero.__super__.greet.apply(this, arguments) + '!';
  };
  return Hero;
}(Human);
```

**Why**: a `blueprint` is a plan for an object, which is what a learner needs
to hear; `make` says what `new` does. The ES5 output is a real cost: a
blueprint cannot extend a native ES2015 class that requires `new` (todos.md
lists native `class` output as the fix), and `super` has different rules
(2.11).

### 1.4 `areYouA`, `thanos`, `has`, `of`, `in`

**CoffeeScript 2**: `x instanceof C`, `delete o.k`, `'k' of o` (key
membership), `x in list` (array membership).

```coffee
if dog instanceof Animal and 'name' of dog and dog.name in names
  delete dog.tmp
```

**MambaScript 2.0**: `areYouA`, `thanos`, `has` as the sentence forms; `of`
and `in` keep CoffeeScript's meanings (`of` is JavaScript's `in`; `in` is
array membership, a chain of `===` for a literal list or an `in$` helper for
a variable).

```mamba
if dog areYouA Animal and dog has 'name' and dog.name in names
  thanos dog.tmp
```

```js
if (dog instanceof Animal && 'name' in dog && in$(dog.name, names)) {
  delete dog.tmp;
}
```

**Why**: `areYouA` and `thanos` are memorable (one snaps a property out of
existence); `has` reads with the object first, which is how people say it.
The cost is that `'k' of o` and `o has 'k'` are two spellings of one thing.

### 1.5 `consider` / `when` / `otherwise` (switch)

**CoffeeScript 2**: `switch x` with `when a, b then …` and `else`; no
fallthrough, no `break` needed; a `switch` with no subject tests each `when`
as a boolean; usable as a value.

```coffee
kind = switch n
  when 1 then 'one'
  when 2, 3 then 'few'
  else 'many'
```

**MambaScript 2.0**: `consider` / `when` / `otherwise`; `switch` and `else`
remain synonyms; the same no-fallthrough, no-subject and value forms.

```mamba
kind = consider n
  when 1 then 'one'
  when 2, 3 then 'few'
  otherwise 'many'
```

```js
kind = function () {
  switch (n) {
  case 1:
    return 'one';
  case 2:
  case 3:
    return 'few';
  default:
    return 'many';
  }
}.call(this);
```

`case` is not a word: `case 1 then …` inside the block is MS1120 "expected
when or otherwise inside the consider block, found 'case'". A `consider` with
no branches as a value (`x = switch`) is MS1120 "expected when branches".

**Why**: `consider` says "consider the cases"; `otherwise` is the word people
say for the default branch, and it is the same word as the `else` of an
`if`/`then`. The cost: `otherwise` is one more reserved word.

### 1.6 `forEvery`, `keepGoing`, `bail`, labeled loops

**CoffeeScript 2**: `for x in list`, `for k, v of obj`, `for own k of obj`,
`for x from iterable`, `continue`, `break`; no labels.

```coffee
for row, r in grid
  for cell, c in row
    continue if cell is 0
    break if cell is target    # leaves the inner loop only
```

**MambaScript 2.0**: `forEvery` is the sentence form of `for` (all three
loop kinds, `own`, `by`, `when`); `keepGoing` / `bail`; and a loop may be
labeled with `name:` on its own line so `bail name` / `keepGoing name` leave
or advance an outer loop.

```mamba
rows: forEvery row, r in grid
  forEvery cell, c in row
    keepGoing if cell is 0
    bail rows if cell is target    # leaves both loops
present 'searched'
```

```js
rows:
  for (var i$ = 0, length$ = grid.length; i$ < length$; ++i$) {
    row = grid[i$];
    r = i$;
    for (var i$1 = 0, length$1 = row.length; i$1 < length$1; ++i$1) {
      cell = row[i$1];
      c = i$1;
      if (cell === 0)
        continue;
      if (cell === target)
        break rows;
    }
  }
```

A `name: forEvery …` line is read exactly as CoffeeScript reads it, as an
object with one member. In statement position that object would be thrown
away, so it becomes a label; as a value (the last line of a function or of a
file) it stays an object, and `bail rows` then says MS1131 "no loop is
labeled rows here … rows: … here is the last line of its block, so its value
is used". Put a line after the loop (the `present` above, or `return`).

**Why**: `forEvery` reads aloud; `bail` and `keepGoing` are the words a
person uses. Labels came in 2.0 because `bail` inside `consider` (3.3) and
nested loops needed them, and the implicit-object reading was kept so no
CoffeeScript-shaped program changed meaning.

### 1.7 `attempt` / `onFail` / `regardless` / `panic`

**CoffeeScript 2**: `try` / `catch e` / `finally`; `throw x` throws `x` as
it is, so `throw 'text'` throws a string with no stack.

```coffee
try
  risky()
catch err
  console.warn err.message
finally
  cleanup()
throw 'no port' unless config.port
```

**MambaScript 2.0**: `attempt` / `onFail err` / `regardless`; `panic`. A
string (or interpolated string) after `panic` becomes `new Error(...)`;
anything else is thrown as it is. `throw 'x'` is still accepted and still
throws the bare string.

```mamba
attempt
  risky()
onFail err
  complain err.message
regardless
  cleanup()
panic 'no port' unless config.port
panic make RangeError 'too big' if size > 10
```

```js
try {
  risky();
} catch (e$) {
  err = e$;
  complain(err.message);
} finally {
  cleanup();
}
if (!config.port)
  throw new Error('no port');
if (size > 10)
  throw new RangeError('too big');
```

**Why**: a thrown string has no stack trace and cannot be told apart from a
value; `panic 'text'` is what people mean and it always produces an `Error`.
The cost: `panic err` and `panic 'text'` behave differently, and `throw` and
`panic` are not quite synonyms.

### 1.8 `waitForIt` / `waitForAll` (async)

**CoffeeScript 2**: `await` is a keyword; a function that contains `await` is
compiled as `async` automatically (no `async` keyword), `for await` walks
async iterables. There is no `Promise.all` shorthand.

```coffee
load = ->
  res = await fetch url
  await res.json()
both = -> await Promise.all [load(), load()]
```

**MambaScript 2.0**: the same implicit-async design, with `waitForIt` and
`waitForAll` (= `await Promise.all`). `await` is **not** a keyword (2.4).

```mamba
load = ->
  res = waitForIt fetch url
  waitForIt res.json()
both = -> waitForAll [load(), load()]
lines = (stream) ->
  for waitForIt chunk from stream
    yield chunk.toString()
  return
```

```js
load = async function () {
  var res;
  res = await fetch(url);
  return await res.json();
};
both = async function () {
  return await Promise.all([load(), load()]);
};
```

A top-level `waitForIt` wraps the whole program in an async function (or is
a top-level `await` in `--esm` output); `waitForIt` in a `blueprint`
constructor is a compile error, because constructors cannot be async.

**Why**: "wait for it" is what `await` does; `waitForAll` is the shape every
parallel fetch takes. The cost: `await` and `async` look like they should
work and do not (2.4).

### 1.9 `grab` / `share` (modules)

**CoffeeScript 2**: `import` / `export` are passed through to the JavaScript
unchanged (CoffeeScript does not resolve or rewrite them), so the output is
an ES module whatever the rest of the file does; CommonJS is written by hand
with `require` and `module.exports`.

```coffee
import express from 'express'
import {join, resolve as abs} from 'path'
export default router
export {helper}
```

**MambaScript 2.0**: `grab` / `share` are the only module syntax; the same
source produces CommonJS (the default) or ES modules (`--esm`, or a
`"type": "module"` package). `import` and `export` are rejected (2.4).

```mamba
grab express from 'express'
grab {join, resolve: abs} from 'path'
grab * as fs from 'fs/promises'
grab './boot'
router = express.Router()
share {router, PORT: 3000}
```

CommonJS (default):

```js
express = require('express');
cache$ = require('path');
join = cache$.join;
abs = cache$.resolve;
require('./boot');
router = express.Router();
module.exports.router = router;
module.exports.PORT = 3e3;
```

`--esm`:

```js
import express from 'express';
import { join, resolve as abs } from 'path';
import './boot';
var PORT$, router;
router = express.Router();
PORT$ = 3e3;
export { router, PORT$ as PORT };
```

`share X` once per file is the default export; `share {a, b}` are named
exports; `share {a} from 'm'` and `share * from 'm'` re-export;
`waitForIt import('m')` is a dynamic import in both modes. `require` and
`module.exports` still work as plain JavaScript.

**Why**: one syntax for both module systems, decided at build time, keeps a
0.5 project on CommonJS and a new project on ES modules without touching the
source. The cost: `grab` destructures one level only (MS3001), and the ESM
form has its own rules (one default share, MS3003; top level only, MS3002).

### 1.10 `nothing` / `missing`, `exists`, `orElse`, `aint`

**CoffeeScript 2**: `null`, `undefined`, `x?`, `a ? b`, `isnt`.

```coffee
a = null
name = input ? 'anon' if input?
```

**MambaScript 2.0**: `nothing` (`null`), `missing` (`void 0`), `x exists`
(= `x?`), `a orElse b` (= `a ? b`), `aint` (= `isnt`). The CoffeeScript
spellings all still work.

```mamba
a = nothing
b = missing
name = input orElse 'anon' if input exists
different = mood aint 'good'
```

```js
a = null;
b = void 0;
if ('undefined' !== typeof input && null != input)
  name = 'undefined' !== typeof input && null != input ? input : 'anon';
different = mood !== 'good';
```

The 2.0 words are reserved: `missing = (x for x in xs)` is MS1106
"missing is a keyword and cannot be assigned to"; `make = 1` is MS1118
"expected a class or constructor after make, found '='"; `share = 1` is
MS1107 "expected a value or a {list of names} after share, found '='". In
CoffeeScript all of these are ordinary variable names.

**Why**: the words say what the values are. The cost is the reserved-word
list: a CoffeeScript program that names a variable `make`, `share`, `bail`,
`missing`, `has` or `exists` must rename it.

### 1.11 `present` / `complain`

**CoffeeScript 2**: `console.log`, `console.warn`.

**MambaScript 2.0**: `present` and `complain` are built-in values, declared
with a real `var` at the top of any program that uses them without defining
them (`var present = console.log, complain = console.warn;`). They are
ordinary values (`list.forEach present` works). `_` (the standard library,
Underscore ported to MambaScript) is injected the same way as
`var _ = require('mambascript/stdlib')`.

```mamba
present 'hello', 42
complain 'careful now'
[1, 2].forEach present
present _.map [1, 2], (n) -> n * 2
```

**Why**: `console.log` is the first thing a learner types and the hardest
thing to explain; `present` is a verb. The cost: a program that defines its
own `present` keeps it and gets no injection, which is the right behaviour
but can surprise.

### 1.12 `struct`, `::` types, `implements`, generics (no CoffeeScript equivalent)

**CoffeeScript 2**: no type system; `::` is prototype access only.

**MambaScript 2.0**: `x :: T` (with spaces) declares a type; `a::b` without
spaces is still prototype access. `struct` declares a named structural type
(no output), `blueprint X implements S` checks a class against it, `<T>` is
a generic parameter. See section 4.

```mamba
struct Point
  x :: Int
  y :: Int
add :: (Int, Int) -> Int = (a, b) -> a + b
p :: Point = {x: 1, y: 2}
A::late = -> 1
```

### 1.13 Generators: `yield`, `yield from`, `for … from`

**CoffeeScript 2**: a function containing `yield` is a generator; `yield from`
delegates; `for x from iterable` walks any iterable (added in 2.0).

```coffee
numbers = ->
  yield 1
  yield from [2, 3]
for n from numbers()
  console.log n
```

**MambaScript 2.0**: identical, with `forEvery … from` as the sentence form,
and the same diagnostics the rest of the language has (MS4001 `yield` outside
a function, MS4002 `yield from` needs an iterable, MS4003 a `from` loop takes
one variable and no `own` or `by`).

```mamba
numbers = ->
  yield 1
  yield from [2, 3]
forEvery n from numbers()
  present n
```

```js
numbers = function* () {
  yield 1;
  return yield* [2, 3];
};
for (n of numbers()) {
  present(n);
}
```

See 3.17 for a generator whose last statement is a loop.

---

## 2. Forms that are rejected with a hint

Each of these is valid CoffeeScript 2 and a compile error in MambaScript. The
headline and code are what `mamba` prints (the fallback `--parser peg` reports
the same position with a generic `unexpected "…"` message and asks you to
rerun without it).

### 2.1 `===` and `!==`

**CoffeeScript 2**: accepted as synonyms of `is` / `isnt`.

```coffee
same = a === b
```

**MambaScript 2.0**: MS1124 "=== is JavaScript; MambaScript spells it is";
MS1124 "!== is JavaScript; MambaScript spells it isnt".

```mamba
same = a is b
different = a isnt b
```

**Why**: one spelling for strict equality, and it is the one you can read
aloud. `==` is accepted as a courtesy and means `===` (1.1).

### 2.2 `//` floor division and `%%` modulo

**CoffeeScript 2**: `7 // 2` is `Math.floor(7 / 2)`; `-7 %% 3` is a true
modulo (2) through a `modulo` helper.

```coffee
half = 7 // 2
wrapped = -7 %% 3
```

**MambaScript 2.0**: MS1025 "// is not an operator, and an empty regular
expression is not allowed" (the fix it prints is `Math.floor 7 / 2`); `%%`
is MS1125 "unexpected '%'" with no special hint. `%` is JavaScript's
remainder (`7 % -3` is `1`).

```mamba
half = Math.floor 7 / 2
modulo = (a, b) -> ((a % b) + b) % b
wrapped = modulo -7, 3
```

**Why**: `//` and `%%` are invisible to a reader who knows JavaScript and
silently differ from `/` and `%`; writing `Math.floor` says what happens.
The cost is a helper for true modulo.

### 2.3 `.5`, holes in arrays, splice assignment, `while … when`

**CoffeeScript 2**: `.5` is a number; `[a, , b] = arr` skips an element
(elisions, added in a later 2.x release); `a[1..2] = [9]` splices; `while c
when guard` filters a `while` loop.

```coffee
x = .5
[first, , third] = list
list[1..2] = [9]
while x > 0 when x isnt 5
  x -= 1
```

**MambaScript 2.0**: `.5` is MS1125 "unexpected '.'"; the hole is MS1125
"unexpected ','"; the splice is MS1105 "the left side of = is not something
that can be assigned to"; the guard is MS1119 "expected an indented block or
then, found 'when'".

```mamba
x = 0.5
[first, _skip, third] = list
list.splice 1, 2, 9
while x > 0
  x -= 1
  keepGoing if x is 5
```

**Why**: a digit before the point and a name in every slot are readable; a
slice is a copy, so a slice on the left of `=` was a trap; `when` on a
`while` is a filter nobody expects. The cost: a line more in each case.

### 2.4 `import`, `export`, `function`, `var`, `let`, `const`, `await`, `async`

**CoffeeScript 2**: `import` / `export` pass through; `function`, `var`,
`let`, `const` are reserved-word errors; `await` is the async keyword.

```coffee
import fs from 'fs'
export {x}
data = await fs.promises.readFile path
```

**MambaScript 2.0**: `import express from 'express'` is MS1124 "import is
JavaScript; MambaScript spells it differently" (the Fix line shows `grab`);
`export x` is MS1124 "export is JavaScript; MambaScript spells it
differently" (fix: `share {x}`); `function hi() {}`, `var x = 1`,
`let x = 1`, `const x = 1` are each MS1124 "… is JavaScript; MambaScript
spells it differently". `await` and `async` are not keywords, but written the
JavaScript way they are MS1124 with a hint: `x = await p` reports "await is
JavaScript; MambaScript spells it waitForIt" and `f = async -> 1` reports
"async is JavaScript; MambaScript needs no async keyword". Used alone as
names (`x = await`, `async = 1`) they stay ordinary identifiers. Write
`waitForIt`.

```mamba
grab fs from 'fs'
share {x}
read = (path) -> waitForIt fs.promises.readFile path
```

**Why**: the hint-bearing words are JavaScript spellings of things MambaScript
spells differently, and the error says which. `await` escaping as a call is
an honest gap: the parser treats it as an identifier so that 0.5 programs
which used the name keep compiling; a diagnostic for a bare `await` /
`async` before a function is a reasonable future addition.

### 2.5 Trailing-comma continuation of an implicit call

**CoffeeScript 2**: a trailing comma lets an implicit call continue on the
next, indented line.

```coffee
f 1,
  2
```

**MambaScript 2.0**: MS1101 "this line is indented but nothing opened a
block". Use parentheses or one line.

```mamba
f(
  1
  2
)
f 1, 2
```

**Why**: indentation opens blocks, and only blocks; a comma that silently
opens one made indentation errors unreportable. The cost: a pair of
parentheses on long argument lists.

### 2.6 Backslash line continuation

**CoffeeScript 2**: a backslash at the end of a line continues the statement
on the next line, which may be indented (I believe both forms are accepted;
the trailing-operator form is the idiomatic one).

```coffee
total = a + \
    b
```

**MambaScript 2.0**: a backslash is allowed only at the very end of a line
(`x = 1 \ 2` is MS1024 "a backslash is only allowed at the end of a line"),
and the continuation must sit at the same indentation: the indented form is
MS1107 "the right side of + is missing". Prefer a trailing operator with the
next line at the same indentation.

```mamba
total = a + \
b
total = a +
b
```

**Why**: the continuation line is part of the same statement, and the same
indentation says so; an indented continuation looks like a block. The
headline for the indented backslash case ("the right side of + is missing")
is accurate but could name the backslash; that is a known rough edge.

### 2.7 An indented operand after a trailing operator

**CoffeeScript 2**: `a = b +` followed by an indented `c` is `a = b + c`.

```coffee
a = b +
    c
```

**MambaScript 2.0**: MS1107 "the right side of + is indented". The operand
goes on the next line at the same indentation (2.6), or on the same line.

```mamba
a = b +
c
```

**Why**: as 2.6; indentation means one thing.

### 2.8 Rest and spread with the dots in front

**CoffeeScript 2**: both `args...` and `...args` are accepted, in parameters,
calls, arrays and objects.

```coffee
f = (...args) -> args
o = {...defaults, debug: yes}
```

**MambaScript 2.0**: the dots go after the expression. `(...args) ->` is
MS1105 "expected a variable, property or destructuring pattern, found
'...'"; `{...a, b: 1}` is MS1128 "write the spread as name... (the dots go
after the expression)".

```mamba
f = (args...) -> args
o = {defaults..., debug: yes}
merged = {a..., b..., version: 2}
{id, rest...} = user
```

```js
o = Object.assign({}, defaults, { debug: true });
rest = objectWithoutKeys$(cache$, ['id']);
```

**Why**: one spelling, the CoffeeScript one, everywhere. The cost: a habit
from JavaScript to unlearn, which is why the error names the fix.

### 2.9 `case`, and `switch` without branches

See 1.5: `case` is MS1120; `x = switch` with nothing after it is MS1120
"expected when branches". `switch` used as a value with `when` branches is
fine in both languages.

### 2.10 JSX

**CoffeeScript 2**: JSX is supported natively (`<div className="a">hi</div>`
in a `.coffee` file).

**MambaScript 2.0**: not supported; the lexer reads the `/` in `</div>` as
the start of a regular expression and reports MS1016 "unterminated regular
expression: the closing / must be on the same line". Elements are built with
Decision (`require 'mambascript/decision'`), which gives every tag as a
function.

```mamba
Decision = require 'mambascript/decision'
$ = Decision(React).$
Counter = (props) ->
  $ 'main', {className: 'counter'}, ->
    $ 'h1', "#{props.count}"
```

**Why**: MambaScript has had a tag-function element builder since before JSX
support reached CoffeeScript, and it keeps the file one language. The cost:
no JSX, so designers' snippets must be translated.

### 2.11 `super.method()`, `super()` with no arguments, bare `super`

**CoffeeScript 2**: `super()` passes no arguments; `super arguments...`
forwards them; bare `super` (no parentheses) was removed in 2.0; `super.method()`
calls a different parent method (supported since 2.0). A derived-class
constructor must call `super` before touching `this` (a JavaScript rule).

```coffee
class B extends A
  constructor: (a, @b) ->
    super a
  m: -> super.helper() + super() + 1
```

**MambaScript 2.0**: `super.m()` is MS1117 "super followed by a property
access is not supported" (the fix it prints: `Parent::method.call this,
args`). Bare `super` and `super()` **both forward every argument**
(`.apply(this, arguments)`); only `super(x)` passes exactly `x`. A derived
constructor does not have to call `super` (ES5 constructors have no such
rule).

```mamba
blueprint B inheritsFrom A
  constructor: (a, @b) ->
    super a
  m: -> A::helper.call(this) + super() + 1
  n: -> super
```

```js
B.prototype.m = function () {
  return A.prototype.helper.call(this) + B.__super__.m.apply(this, arguments) + 1;
};
B.prototype.n = function () {
  return B.__super__.n.apply(this, arguments);
};
```

**Why**: the ES5 class output gives MambaScript the CoffeeScript 1 rules for
`super`, and that is where `super()` forwarding arguments comes from. It is a
real divergence from both CoffeeScript 2 and JavaScript, and the one to
remember when porting: `super()` means "the parent's version with everything
I was given"; to pass a subset, name the arguments (`super a, b`). A splat in
a `super` call works as in CoffeeScript (`super args...` and `super 'x', args...`
compile to `.apply(this, …)` in constructors, methods and statics). Native
`class` output is on the roadmap.

### 2.12 `new.target`, getters and setters, `#private`, class fields, decorators

**CoffeeScript 2**: no getter/setter syntax (use `Object.defineProperty`);
`#` is a comment so there are no `#private` fields; `x = 1` in a class body
is a local variable of the body, `x: 1` is a prototype property, `@x = 1` is
a static; no decorators. `new.target`: I am not sure whether CoffeeScript
accepts it.

```coffee
class A
  count: 0          # prototype property
  @total = 0        # static
  secret = 1        # local to the class body
  get name: -> 1    # NOT a getter: a call get({name: ...})
```

**MambaScript 2.0**: the same, and `new.target` is MS1118 "expected a class
or constructor after make, found '.'". Two silent traps are shared with
CoffeeScript and worth knowing: `get name: -> …` compiles to a call
`get({name: …})`, and `#secret = 1` is a comment. Decorators written as
`@dec` on a line compile to `this.dec;`.

```mamba
blueprint A
  count: 0
  @total: 0
  secret = 1
  constructor: -> @_name = 'a'
Object.defineProperty A.prototype, 'name', get: -> @_name
```

**Why**: none of these exist in either language; the difference is only that
MambaScript's `make` parser catches `new.target`. Use a `_private` property
and a method, or `Object.defineProperty`, in both.

### 2.13 `**` and BigInt

**CoffeeScript 2**: `a ** b` compiles to the native `**` operator, which
works on BigInt operands; numeric separators and BigInt literals are
accepted (2.5 and later).

```coffee
big = 2n ** 64n
```

**MambaScript 2.0**: `a ** b` compiles to `Math.pow(a, b)`, so `-2 ** 2` is
`Math.pow(-2, 2)` (4) and a BigInt operand throws at run time. The type
checker reports BigInt mixed with Int (MS2007). `1_000_000` and `10n`
literals are fine.

```mamba
x = 2 ** 10
n = 1_000_000
big = 10n
```

```js
x = Math.pow(2, 10);
n = 1e6;
big = 10n;
```

**Why**: the printer is ES5-era; native `**` arrives with the ES2020 output
target in the roadmap. Until then, multiply BigInts or use a backtick
literal.

---

## 3. Looks the same, behaves differently

### 3.1 A string that spans lines keeps the newline

**CoffeeScript 2**: a single- or double-quoted string broken across lines is
joined with a single space (`'one\ntwo'` in the source becomes `"one two"`).

```coffee
s = 'one
two'          # "one two"
```

**MambaScript 2.0**: the line break is kept as written, including the
indentation of the continuation line. Heredocs `"""` strip the common
indentation, as in CoffeeScript.

```mamba
s = 'one
two'
t = "a
  b"
present JSON.stringify s
```

```js
s = 'one\ntwo';
t = 'a\n  b';
```

Running it prints `"one\ntwo"`.

**Why**: what you see is what you get; the space-joining rule was a surprise
in CoffeeScript classrooms. The cost: a long message must use a heredoc or
`+`.

### 3.2 `panic 'x'` throws an `Error`

See 1.7. `throw 'x'` (the synonym) still throws the string, as CoffeeScript
does; `panic` is the one that wraps.

### 3.3 `bail` inside `consider` leaves the consider

**CoffeeScript 2**: `break` inside a `switch` that sits in a loop leaves the
`switch`, not the loop (JavaScript's rule, and CoffeeScript has no labels).

```coffee
for n in [1, 2, 3]
  switch n
    when 2 then break     # leaves the switch
  console.log n           # 1 2 3
```

**MambaScript 2.0**: the same JavaScript rule, so `bail` in a `when` leaves
the `consider`; label the loop to leave it.

```mamba
forEvery n in [1, 2, 3]
  consider n
    when 2 then bail
  present n
scan: forEvery n in [1, 2, 3]
  consider n
    when 2 then bail scan
  present n
present 'done'
```

Running it prints `1 2 3` then `1`.

**Why**: the output is a real `switch`, and MambaScript does not rewrite
`break` behind your back. Labels are the honest fix, and the compiler can
tell you when a label is not in scope (MS1131).

### 3.4 A line starting with `.` continues the innermost expression

**CoffeeScript 2**: a leading-dot line closes any trailing callback and
chains on the call: `list\n  .map (x) -> x * 2\n  .filter (x) -> x > 2` is
`list.map(…).filter(…)`.

```coffee
out = list
  .map (x) -> x * 2
  .filter (x) -> x > 2
```

**MambaScript 2.0**: the `.filter` attaches to the innermost expression,
which is the callback's body `x * 2`, and the program compiles silently to
the wrong thing:

```js
out = list.map(function (x) {
  return x * 2..filter(function (x) {
    return x > 2;
  });
});
```

(the fallback parser rejects it instead: `unexpected "("`). Wrap each
callback in parentheses to chain past it:

```mamba
out = list
  .map((x) -> x * 2)
  .filter((x) -> x > 2)
```

```js
out = list.map(function (x) {
  return x * 2;
}).filter(function (x) {
  return x > 2;
});
```

**Why**: this one is not a design choice; it is the first item on the
roadmap in todos.md ("make both parsers chain like CoffeeScript"). Until
then the recipe is the parentheses.

### 3.5 `arguments` inside `=>`

**CoffeeScript 2**: `=>` compiles to a native arrow function, so `arguments`
inside it belongs to the enclosing function.

```coffee
outer = ->
  inner = => arguments[0]    # the outer function's first argument
  inner 'ignored'
```

**MambaScript 2.0**: `=>` compiles to a plain `function` that captures `this`
(as `this$`) when `@` is used, so `arguments` is the bound function's own.
Use a rest parameter when you mean the arguments.

```mamba
count = =>
  arguments.length
present count 1, 2, 3
outer = (first) ->
  inner = => first
  inner 'ignored'
```

Running it prints `3`.

**Why**: the ES5 output again. The behaviour is consistent (every `->` and
`=>` has its own `arguments`) and the rest parameter form reads better
anyway.

### 3.6 Default values apply to `null` too

**CoffeeScript 2**: a parameter default `(a = 1) ->` applies when the
argument is `null` or `undefined` (a `== null` test), unlike JavaScript,
where only `undefined` triggers it.

**MambaScript 2.0**: the same CoffeeScript rule, for parameters and for
destructuring defaults (`{age = 18} = person`), so a `null` in the data is
replaced too. Same as CoffeeScript, different from JavaScript.

```mamba
f = (a = 1) -> a
present f(null), f(undefined), f(0)
{name, age = 18} = person
```

Running the first two lines prints `1 1 0`.

### 3.7 `by 1` pins the direction; `[1...n]` with `n = 0` visits 1

**CoffeeScript 2**: a range with a variable end decides its direction at run
time, so `for i in [1...n]` with `n = 0` counts *down* from 1 and visits 1
once; writing `by 1` compiles a plain ascending loop that runs zero times.

**MambaScript 2.0**: the same: without `by` the loop follows its bounds at
run time; a written `by 1` pins the count upwards (this was fixed on
2026-12-05, see tdd/AUTHORING.md). Same trap, same cure.

```mamba
n = 0
present (i for i in [1...n])
present (i for i in [1...n] by 1)
```

Running it prints `[ 1 ]` then `[]`.

```js
for (var i$ = 1; 1 <= n ? i$ < n : i$ > n; 1 <= n ? ++i$ : --i$) { ... }
for (var i$1 = 1; i$1 < n; ++i$1) { ... }
```

### 3.8 Spreads go through `Array.from`

**CoffeeScript 2**: `f xs...`, `[a..., b]` compile to the native `...`
operator, which walks any iterable.

**MambaScript 2.0**: `f xs...` compiles to `f.apply(null, Array.from(xs))`
and `[s...]` to `Array.from(s)`, so any iterable or array-like spreads
(strings by code point, Sets, `Map.values()`, generators, `arguments`); a
sparse array's holes become `undefined`.

```mamba
parts = ['héllo'...]
biggest = Math.max set...
keys = [m.keys()...]
```

Running the first line prints `[ 'h', 'é', 'l', 'l', 'o' ]`.

### 3.9 Heregexes strip whitespace and comments; `{nothing...}` adds nothing

Both the same as CoffeeScript (`/// ^ a b # letters \n \s+ c $ ///i` is
`/^ab\s+c$/i`; spreading `nothing` or `missing` into an object adds no
keys, as `{...null}` does in JavaScript).

```mamba
r = ///
  ^ a b   # letters
  \s+ c $
///i
o = {nothing..., a: 1}
```

```js
r = /^ab\s+c$/i;
o = Object.assign({}, null, { a: 1 });
```

### 3.10 A postfix loop after `if … then a else b` loops over `b` only

**CoffeeScript 2**: I believe the same parse (the postfix `for` binds to the
`else` expression), but I have not checked it.

**MambaScript 2.0**: `(if c then a else b for x in xs)` is
`c ? a : (b for x in xs)`. Parenthesise the `if` to loop over the whole
thing.

```mamba
xs = [1, 2]
a = (if yes then 'y' else 'n' for x in xs)
b = ((if yes then 'y' else 'n') for x in xs)
present a, b
```

Running it prints `y [ 'y', 'y' ]`.

### 3.11 Postfix stacking order

Both read a stack of postfix clauses left to right with the last one
outermost: `present n for n in xs if ok` is `if (ok) for (…) present(n)`,
and `present n if ok for n in xs` is `for (…) if (ok) present(n)`. Same in
CoffeeScript.

```mamba
present n for n in [1, 2, 3] if ok
present n if ok for n in [1, 2, 3]
```

### 3.12 An implicit object argument followed by a postfix `if`

**CoffeeScript 2**: `f a: 1 if c` is `if (c) f({a: 1})`: the postfix
condition guards the statement.

```coffee
res.status(403).json msg: 'nope' unless ok
```

**MambaScript 2.0**: the postfix binds to the last value of the implicit
object, so `f a: 1 if c` compiles to `f({a: c ? 1 : void 0})` and the call
always happens. This is an open grammar bug (todos.md, found in
mamba-cookout); until it is fixed, write braces or a block.

```mamba
f {a: 1} if c
unless ok
  res.status(403).json msg: 'nope'
```

```js
if (c)
  f({ a: 1 });
```

### 3.13 `x ?= v` declares; `x or= v` needs an assigned name

**CoffeeScript 2**: `name or= 'anon'` declares `name` with a `var` and
compiles to `name || (name = 'anon')` even when nothing assigned it before.

**MambaScript 2.0**: `x ?= v` declares `x` (it compiles to an
`if (null != x) … else x = v`); `x or= v` and `x and= v` on a name that was
never assigned earlier in the file is a compile error without a code:
"the variable "name" can't be assigned with or= because it has not been
assigned yet; assign it first (name = …), or use ?= which declares it."

```mamba
opts ?= {}
name = nothing
name or= 'anon'
```

```js
if (null != opts)
  opts;
else
  opts = {};
name = null;
name || (name = 'anon');
```

**Why**: `or=` reads "keep it, or set it", which only makes sense for a
name that has something to keep. The cost: a CoffeeScript idiom that must
become `?=` or an explicit first assignment.

### 3.14 Everything is an expression, including `attempt`

Both: `if`, `consider`/`switch`, loops and `try`/`attempt` have values. In
both the value of a `try` comes from its body or its `catch`, never from the
`finally` (`regardless` runs, its last expression is not the value; this was
a 0.5 bug fixed in 2.0). One difference of form: `attempt` needs an indented
block (`attempt then x` is MS1107 "expected an indented block after attempt,
found 'then'"); I am not sure whether CoffeeScript accepts a one-line `try`.

```mamba
config = attempt
  JSON.parse text
onFail e
  {}
```

### 3.15 Variables are function-scoped and hoisted in both; closures in a loop share the variable

Same as CoffeeScript (`var` output, no block scope, no temporal dead zone):
every closure created in a loop sees the final value; `do (x) ->` captures
per iteration. Note that a postfix `for` after `-> …` or `do (i) -> …`
becomes part of the function body, in both languages, so write the capture
as a block loop.

```mamba
fns = []
forEvery i in [1, 2, 3]
  fns.push do (i) -> -> i
present (fn() for fn in fns)
```

Running it prints `[ 1, 2, 3 ]`; without the `do (i)` it prints `[ 3, 3, 3 ]`.

### 3.16 `yield` binds looser than every operator except `=`

Same as CoffeeScript: `yield a + b` yields the sum; `(yield x) + 1` uses the
received value as an operand.

```mamba
g = ->
  a = yield 1 + 2
  b = (yield 3) + 1
  yield from [4]
```

```js
g = function* () {
  var a, b;
  a = yield 1 + 2;
  b = (yield 3) + 1;
  return yield* [4];
};
```

### 3.17 A loop in tail position of a generator still collects

**CoffeeScript 2**: a function that ends in a loop returns the collected
array; I have not checked what CoffeeScript does when that loop contains
`yield`.

**MambaScript 2.0**: the tail loop is still collected, through `yield*` of an
inner generator, so the iterator's final `value` is an array of
`undefined`s; end the generator with an explicit `return` when the loop's
values are not wanted.

```mamba
g = ->
  yield 0
  forEvery n in [1, 2]
    yield n
h = ->
  yield 0
  forEvery n in [1, 2]
    yield n
  return
present Array.from(g()), Array.from(h())
```

Both print `[ 0, 1, 2 ]`; only `g`'s iterator ends with `{ value: [ undefined, undefined ], done: true }`.

### 3.18 `@` in a plain `->`

Same meaning as CoffeeScript (`this` of whoever calls the function); the type
checker types it `Any` inside a plain callback and as the instance inside a
method or a `=>` callback.

```mamba
blueprint A
  constructor: -> @n = 1
  m: -> [1].map (x) => @n + x
```

### 3.19 `a?.b` compiles to a test, and evaluates the object chain twice

**CoffeeScript 2**: `user?.profile?.name` compiles to a conditional with a
cached reference (`(ref = user.profile) != null ? ref.name : void 0`); it
does not emit JavaScript's native `?.` (as far as I know).

**MambaScript 2.0**: the same syntax and the same null test, but the chain is
repeated rather than cached: `null != user.profile ? user.profile.name :
void 0`. A getter on `profile` therefore runs twice. Native `?.` output is on
the roadmap with the ES2020 target.

```mamba
name = user?.profile?.name
hit = fn?()
```

```js
name = 'undefined' !== typeof user && null != user && null != user.profile ? user.profile.name : void 0;
hit = 'function' === typeof fn ? fn() : void 0;
```

### 3.20 `a ? b` is the existential default, not a ternary

Same as CoffeeScript: `a ? b` is `a` unless it is `null`/`undefined`, then
`b`; a ternary is `if c then a else b`. MambaScript adds `orElse` as the
word form (1.10). A `?` directly after a name with no space (`a?`) is the
existence test.

### 3.21 Bound methods

Both keep `m: =>` bound when detached; CoffeeScript 2 binds in the
constructor (`this.m = this.m.bind(this)`), MambaScript wraps in the
constructor with an `instance$` capture. Same behaviour.

```mamba
blueprint Button
  constructor: (@label) ->
  click: => @label
```

---

## 4. The type system

CoffeeScript has none. MambaScript's is gradual: annotate what you want
checked, everything else is `Any` and never complained about. Mistakes
*warn* by default (the compile continues, exit 0); `--strict`,
`typeCheck: 'error'` or `MAMBA_TYPECHECK=error` make them fail; `--no-typecheck`
skips the checker.

```mamba
struct Point
  x :: Int
  y :: Int
distance :: (Point, Point) -> Number = (a, b) -> Math.hypot a.x - b.x, a.y - b.y
origin :: Point = {x: 0, y: 0}
blueprint Pixel implements Point
  constructor: (@x :: Int, @y :: Int) ->
box<T> :: T -> {value :: T}
box = (v) -> {value: v}
```

The annotations leave no trace in the output (`struct` produces nothing).
What it says when a type is wrong, verbatim from `mamba -c -p --strict`:

```
app.mamba:1:1  TypeError  age is declared as Int, but this value is String

> 1 | age :: Int = 'thirty'
    | ^^^^^^^^^^^^^^^^^^^^^

  age :: Int means every value assigned to age must be Int. The value on this line is String.

  Fix: make the value Int, or change the annotation to age :: String if String is what you meant.

  See https://mambascript.org/docs/reference/errors#ms2001
```

Other headlines: MS2001 "expected Int, but this value is String" (a function
returning the wrong type), MS2009 "Point has no member z" (a member a
struct or known blueprint does not declare), MS2008 "Ghost implements Named
but does not define name", MS2002 "x is declared again with a different
type", MS2007 for BigInt mixed with Int.

Built-in types: `Any`, `String`, `Int`, `Float`, `Number`, `Boolean`, `Null`,
`Undefined`, `Void`, `BigInt`; `T?` nullable, `T[]` arrays (nested),
`(A, B) -> R` and `A * B -> R` functions, `{x :: Int}` structural literals,
generics on structs, blueprints and functions. No unions, literal types or
narrowing (docs/vs-typescript.md has the honest comparison).

**Why**: the checker exists to catch what a learner or a small team gets
wrong (a string where a number was declared, a missing member, the wrong
argument) and to say so in a sentence with a fix. The cost: `::` with spaces
is a type and `::` without spaces is the prototype, which a CoffeeScript eye
must learn.

---

## 5. Error messages

**CoffeeScript 2**: `file.coffee:LINE:COL: error: unexpected X` (or
`reserved word 'var'`, `unmatched )`), the offending line and a caret.

**MambaScript 2.0**: every diagnostic, from both parsers and the type
checker, has the same shape: `file:line:column  Kind  headline`, a code frame
with the whole span underlined (and a second frame for the opener when a
bracket is unclosed), a paragraph on why, a `Fix:` built from the program's
own names, and a `See` link to a stable code (MS1001 to MS4003; the catalogue
is in docs/reference.md). `mamba --json` prints the same as a JSON array for
editors (`code`, `file`, `line`, `column`, `endColumn`, `headline`, `why`,
`fix`, `see`); `NODE_DISABLE_COLORS=1` turns colour off. Verbatim:

```
strict_eq.mamba:1:8  SyntaxError  === is JavaScript; MambaScript spells it is

> 1 | ok = a === b
    |        ^^^
```

The fallback `--parser peg` gives the position with a generic
`unexpected "="` headline and the code MS1900.

**Why**: an error should teach. Every `Fix:` in the catalogue is itself
compiled by the test suite (tdd/lang/error-messages.spec.mamba), so the
advice is never stale.

---

## 6. The compiled output

| | CoffeeScript 2.7 | MambaScript 2.0 |
|---|---|---|
| Header | `// Generated by CoffeeScript 2.7.0` (`--no-header` drops it) | `// Generated by MambaScript 2.0.0` |
| Wrapper | `(function() { … }).call(this);` unless `-b` | `mamba -c` is bare by default; `mambascript --js` wraps in `void function () { … }.call(this);` unless `--bare` |
| Variables | `var` hoisted to the top of each function | the same |
| `'use strict'` | not emitted | not emitted |
| Classes | native `class … extends`, `super` | ES5 constructor functions, `extends$` helper, `A.__super__` (1.3, 2.11) |
| `=>` | native arrow function | `function` with a `this$` capture (3.5) |
| Spread, rest | native `...` | `Array.from`, `[].slice.call(arguments, …)`, `objectWithoutKeys$` (3.8, 2.8) |
| Object spread | native `{...a}` | `Object.assign({}, a, …)` |
| String interpolation | template literal `` `a ${b}` `` | concatenation `'a ' + b` |
| Tagged templates | native | native (`tag`…${x}…``) |
| `**` | native | `Math.pow` (2.13) |
| `a?.b`, `a ? b` | conditionals with cached refs | conditionals, no caching (3.19) |
| `x in list` | `indexOf.call(list, x) >= 0` | `x === a \|\| x === b` for a literal list, `in$` helper otherwise |
| `for x in list` | indexed `for` with `len` | indexed `for` with `cache$`, `i$`, `length$` |
| Async, generators | native `async function`, `function*`, `for await` | the same |
| Default parameters | native | `if (null == a) a = 1` (3.6) |
| Numbers | as written | escodegen's shortest form: `3000` prints as `3e3`, `1_000_000` as `1e6` |
| Helpers | `indexOf`, `hasProp`, `slice`, `splice`, `modulo` | `extends$`, `isOwn$`, `in$`, `objectWithoutKeys$`, `_module_`; `var present = console.log, complain = console.warn, _ = require('mambascript/stdlib')` when used |
| Source maps | `-m` / `-M` | `mambascript --source-map-file`, and the require hook maps stack traces |

A full example, from the program in 1.3 plus a `make`:

```js
// Generated by MambaScript 2.0.0
var art, Hero;
Hero = function (super$) {
  extends$(Hero, super$);
  function Hero(name, param$) {
    this.power = param$;
    Hero.__super__.constructor.call(this, name);
  }
  Hero.prototype.greet = function () {
    return Hero.__super__.greet.apply(this, arguments) + '!';
  };
  return Hero;
}(Human);
art = new Hero('Art', 'code');
function isOwn$(o, p) {
  return {}.hasOwnProperty.call(o, p);
}
function extends$(child, parent) {
  for (var key in parent)
    if (isOwn$(parent, key))
      child[key] = parent[key];
  function ctor() {
    this.constructor = child;
  }
  ctor.prototype = parent.prototype;
  child.prototype = new ctor;
  child.__super__ = parent.prototype;
  return child;
}
```

(The helpers are emitted once per file, after the code that uses them, as
function declarations, so hoisting makes them available.)

**Why**: the printer is the vendored escodegen 0.0.28 with in-house patches
for `async`, generators, `for … of`, template literals and modules, and the
output runs unchanged on Node 18 and in every browser. The cost is the list
above (native classes, arrows, `**`, `?.`, `??`), all gathered under the
"ES2020 output target" item of the roadmap.

---

## 7. Tooling

| Task | CoffeeScript 2 | MambaScript 2.0 |
|---|---|---|
| Run a file | `coffee app.coffee` | `mamba app.mamba` |
| Compile | `coffee -c src -o lib` | `mamba -c src/*.mamba -o lib` |
| Print JavaScript | `coffee -p file` | `mamba -p file` (`-p` implies `-c`) |
| Bare output | `coffee -b` | `mamba -c` is bare; `mambascript --js --bare` |
| Join files | `coffee -j out.js -c a b` | `mamba -j out.js -c a b` |
| Watch | `coffee -w` | none yet (roadmap) |
| Evaluate a string | `coffee -e 'code'` | `mambascript --cli 'code' --js` |
| stdin to stdout | `coffee -s -p` | `mambascript --js < in.mamba` |
| Source maps | `coffee -m` / `-M` | `mambascript --js --source-map-file out.js.map -i in.mamba -o out.js` |
| Tokens, AST | `coffee -t` / `-n` | `mambascript --tokens` / `--parse` / `--compile` |
| Literate | `.litcoffee`, `-l` | `-l, --literate` on `mambascript` |
| Transpile with Babel | `coffee -t` (reads `.babelrc`) | none; the output is already ES5 plus native async/generators |
| REPL | `coffee` / `coffee -i` | `mamba` (with `present`, `complain`, `stdlib` predefined; `_` is the last result) |
| Modules | `import`/`export` only, passed through | `grab`/`share`; `--esm` or `--cjs` choose the output; `"type": "module"` in `package.json` is honoured |
| ES-module loader | none (compile first) | `node --import mambascript/esm app.mamba` |
| `require` hook | `require 'coffeescript/register'` | `require 'mambascript'` (registering is automatic; `register()` still works), or `node -r mambascript index.js` |
| Jest | a community transform | `"transform": {"\\.mamba$": "mambascript/jest"}`, written by `mamba init`; `MAMBA_TYPECHECK` and `MAMBA_PARSER` env vars |
| Scaffold | none (Cakefiles for tasks) | `mamba init my-app` |
| Type checking | none | default warn; `--strict`, `--no-typecheck`, `--json` for editors |
| Dependencies | none at run time | none at run time; one dev dependency (jest) |
| Template engine, element builder | none | MambaView (HTML), Decision (React/Preact) shipped in the package |
| Fallback parser | one parser | `--parser peg` / `MAMBA_PARSER=peg` for one more release |

**Why**: `mamba` is meant to be the one command a learner needs; `mambascript`
keeps the fine-grained flags for build scripts. Folding the two together is on
the roadmap.

---

## 8. MambaScript 0.5 to 2.0

0.5 was a typed CoffeeScript with `blueprint`, `inheritsFrom`, `forEvery`,
`also`, `thanos`, `areYouA`, `present` and a type walker that never spoke.
2.0 changed these things (CHANGELOG.md, "Breaking", and the README's
"Migrating from 0.5.x"):

| | 0.5.x | 2.0 |
|---|---|---|
| New reserved words | | `waitForIt waitForAll panic attempt onFail regardless otherwise keepGoing bail consider exists orElse aint nothing missing has grab share make`, plus `yield` and `as` in their positions; `from` only after `grab` and in `for … from`. Rename any variable that used one (1.10). |
| Built-ins | `present` injected | `present`, `complain`, `_` declared with a real `var` when used; a program that assigns them keeps its own value |
| Type checking | warnings silently swallowed (`has_errors` always false) | warnings print to stderr; `--strict` / `typeCheck: 'error'` fail the build; `--no-typecheck` / `MAMBA_TYPECHECK=off` silence; `MambaScript.parse` throws `TypeError` objects, not strings |
| CoffeeScript forms | `===`, `//`, splice assignment, `while … when`, holes, `.5`, trailing-comma continuation, indented operand after an operator accepted (or silently wrong) | all rejected with hints (section 2) |
| `panic 'text'` | threw the string | throws `new Error('text')` |
| `bail` in `consider` | left the consider (same) | the same, and loops can be labeled |
| Leading-dot lines | continued the innermost expression | the same (3.4), documented and on the roadmap |
| Multi-line strings | kept the line break | the same |
| Ranges | always built an array; a variable range always counted up | counted directly; `[a..b]` follows its bounds at run time; `by 1` pins the direction; a wrong-sign step gives no iterations (3.7) |
| Spreads | `[].slice.call` | `Array.from`: iterators spread, holes fill, strings walk code points |
| `attempt` value | last expression of `regardless` was returned | the value comes from the body or `onFail` |
| `arguments` in a collected loop | the collecting helper's | the enclosing function's |
| Modules | CommonJS only | `grab`/`share` to CommonJS or ES modules, loader, `--esm` |
| New syntax | | destructuring defaults, object rest/spread, computed keys, labeled loops, generators, `for … from`, tagged templates, `1_000`, `10n`, every regex flag, typed `@` parameters, `make(X).method()` |
| Errors | PEG `unexpected "x"` | codes, frames, why, fix (section 5) |
| Parser | PEG.js (about 100 KB/s) | hand-written (about 15 MB/s); `--parser peg` for one release |
| Dependencies | coffeescript, lodash, escodegen, esmangle, nopt, … | none; escodegen, estraverse, source-map vendored and patched |
| Removed | `--minify`, `--nodejs`, `--self`, `.coffee` through the coffeescript package | gone; `.coffee` files compile through MambaScript itself |
| `register()` | required | automatic on `require 'mambascript'`; calling it is a no-op |

Unchanged for existing projects: `require('mambascript').register()`,
`{MambaView} = require 'mambascript'`, `Decision = require 'mambascript/decision'`,
`Decision(React).$`, and CommonJS output byte-identical to 0.5 for programs
that use none of the new syntax.

---

## In one paragraph

If you write CoffeeScript 2 today: keep your indentation, comprehensions,
`is`/`and`/`or`/`?`; rename variables that collide with the 2.0 words; replace
`===`, `//`, `%%`, `.5`, holes, splice assignment, `while … when`, trailing
commas and indented operands with the forms above; move the dots after the
spread; write `grab`/`share` instead of `import`/`export` and `waitForIt`
instead of `await`; remember that `super()` forwards every argument (and a splat after `super`
does not compile), that a
multi-line string keeps its newline, that `panic 'x'` makes an `Error`, that
a leading `.` after a bare callback needs the callback wrapped, and that
`or=` wants a name that was assigned. Then add `::` types where they help.
