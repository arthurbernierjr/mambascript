# MambaScript 2.0 reference

Use this page to look up syntax, generated JavaScript, compiler options and types.
The JavaScript examples show the relevant parts of the output. Some omit
declarations, helpers and the file header. To see the full output without
the optimiser, use `MambaScript.cs2js src, {bare: yes, optimise: no}`.
Add `modules: 'esm'` for the ES module example.

## Contents

- [Program structure](#program-structure)
- [Classes](#classes)
- [Loops](#loops)
- [Conditionals](#conditionals)
- [Operators](#operators)
- [Values](#values)
- [Existence](#existence)
- [Generators](#generators)
- [Async](#async)
- [Errors](#errors)
- [Output](#output)
- [Error messages](#error-messages)
- [Modules](#modules)
- [Types](#types)
- [Standard library](#standard-library)
- [MambaView](#mambaview)
- [Decision](#decision)
- [API](#api)
- [Parsers](#parsers)
- [Command line](#command-line)
- [Environment variables](#environment-variables)
- [Reserved words](#reserved-words)
- [Incremental projects](#incremental-projects)

---

## Program structure

Indentation delimits blocks. The last expression of a function is returned.
Functions are `->` (plain) or `=>` (bound to the enclosing `@`). Calls may
omit parentheses: `present 'hi', 42`.

### Indentation and lines

Any indentation width works as long as a block is consistent (tabs too); a
line indented between two open levels, or indented where nothing opened a
block, is an error (MS1021, MS1101). Blank and comment-only lines do not
count. The first line of the file sets the base indentation. A statement ends
at the end of its line unless the line ends with an operator (the right side
continues on the next line at the same indentation), or the next line starts
with `.` (the chain continues), or a bracket is still open. In the 2.0.2 release, an indented
`.map (x) -> x * 2` followed by `.filter (x) -> x > 2` filters the mapped array.
For 2.0.0 and 2.0.1, wrap the callback as `.map((x) -> x * 2)`.
Use `_.map` and `_.filter` for ordinary collection transformations.

Several statements may share a
line separated by `;`. Arguments may continue on indented lines inside
parentheses, and an implicit object may continue below its call:

```mamba
total = items
  .map((item) -> item.price)
  .reduce(((sum, price) -> sum + price), 0)
server.listen
  port: 3000
  host: 'localhost'
```
```js
total = items.map(function (item) {
  return item.price;
}).reduce(function (sum, price) {
  return sum + price;
}, 0);
server.listen({
  port: 3000,
  host: 'localhost'
});
```

### Comments, embedded JavaScript and macros

`#` starts a comment; `###` … `###` is a block comment. Both are dropped from
the output. A backtick literal is JavaScript evaluated where it stands, with
the surrounding variables in scope (it compiles to a direct `eval`; a function
expression needs parentheses). The macros `__LINE__`, `__FILENAME__`,
`__DATE__`, `__TIME__`, `__DATETIMEMS__` and `__MAMBA_VERSION__` are replaced
at compile time; an unknown `__NAME__` is an error (MS1115).

```mamba
# the next line is JavaScript
mask = `0xFF & ~0x0F`
present "compiled on line #{__LINE__} of #{__FILENAME__}"
```
```js
mask = eval('0xFF & ~0x0F');
present('compiled on line ' + 3 + ' of ' + 'app.mamba');
```

## Classes

### `blueprint` → `class`

```mamba
blueprint Human
  constructor: (@name) ->
  greet: -> "hi #{@name}"
```
```js
var Human;
Human = function () {
  function Human(param$) {
    this.name = param$;
  }
  Human.prototype.greet = function () {
    return 'hi ' + this.name;
  };
  return Human;
}();
```

`class` still works as a synonym.

### `inheritsFrom` → `extends`, `super`

```mamba
blueprint Hero inheritsFrom Human
  constructor: (name, @power) ->
    super name
  greet: -> super() + '!'
```
```js
var Hero;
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
(the `extends$` helper is emitted once per file.)

### `make` → `new`

```mamba
art = make Human 'Art', 33
```
```js
art = new Human('Art', 33);
```

### `@` → `this`

```mamba
blueprint Counter
  constructor: -> @count = 0
  bump: -> @count += 1
```
```js
Counter = function () {
  function Counter() {
    this.count = 0;
  }
  Counter.prototype.bump = function () {
    return this.count += 1;
  };
  return Counter;
}();
```

### `implements`, `struct`

Type-only; see [Types](#types). `struct` declarations produce no code.

### `module` → namespace

```mamba
module App.Models
  blueprint @User
    constructor: (@name) ->
```
```js
_module_('App.Models', function (App, Models) {
  this.User = function () {
    function User(param$) {
      this.name = param$;
    }
    return User;
  }();
});
```
The `_module_` runtime helper is prepended by `mamba` when a file uses
`module`.

## Loops

### `forEvery … in` → `for` over an array

```mamba
forEvery n in [1, 2, 3]
  present n
```
```js
for (var cache$ = [1, 2, 3], i$ = 0, length$ = cache$.length; i$ < length$; ++i$) {
  n = cache$[i$];
  present(n);
}
```

### `forEvery … of` → `for … in` over keys

```mamba
forEvery key, value of obj
  present key, value
```
```js
for (key in obj) {
  value = obj[key];
  present(key, value);
}
```
`forEvery own key of obj` adds a `hasOwnProperty` guard. `for` is a synonym.

### `by` → step

```mamba
forEvery n in [0..10] by 2
  present n
```
```js
for (var i$ = 0; i$ <= 10; i$ += 2) {
  n = i$;
  present(n);
}
```

A range counts in the direction its bounds say (`[10..0]` counts down, `[a..b]` decides at run
time, so `forEvery i in [1...n]` with `n = 0` visits 1 once: write `by 1` when the count must only
go up); a `by` step overrides that: a negative step counts down (`[10..0] by -5` is 10, 5, 0) and
a step with the wrong sign gives no iterations (`[1..5] by -1` is empty, never an endless loop).
Over a list, a negative step walks from the end (`forEvery x in list by -1` visits the last element
first). The step expression is evaluated once, before the loop; a variable step picks the direction
at run time:

```mamba
walk = (s) -> (i forEvery i in [6..0] by s)      # walk(-2) is [6, 4, 2, 0], walk(3) is []
```
```js
walk = function (s) {
  return function (accum$) {
    for (var step$ = s, i$ = 6; step$ > 0 ? i$ <= 0 : i$ >= 0; i$ += step$) {
      i = i$;
      accum$.push(i);
    }
    return accum$;
  }.call(this, []);
};
```

### `when` as a loop filter

```mamba
eat food forEvery food in menu when food isnt 'cheese'
```

### `until` → `while (!…)`, `loop` → `while (true)`

```mamba
until done
  tick()

loop
  bail if finished()
```
```js
while (!done) {
  tick();
}
while (true) {
  if (finished())
    break;
}
```

### `keepGoing` → `continue`, `bail` → `break`

```mamba
forEvery n in nums
  keepGoing if n % 2 is 0
  bail if n > 10
  present n
```
```js
for (var i$ = 0, length$ = nums.length; i$ < length$; ++i$) {
  n = nums[i$];
  if (n % 2 === 0)
    continue;
  if (n > 10)
    break;
  present(n);
}
```
`continue` and `break` remain available.


### Labeled loops

Put the label on the same line as the loop header. Inside a nested loop,
`bail name` exits the named loop and `keepGoing name` advances it.
This works with `forEvery`, `while`, `until` and `loop`.

A label also looks like an object key. In a value position, including the last
line of a file or function, the compiler reads the loop as an object member.
Put another statement after the loop to make the label unambiguous.
MS1131 means the compiler cannot find an enclosing loop with that label.

```mamba
rows: forEvery row, r in grid
  forEvery cell, c in row
    bail rows if cell is target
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
      if (cell === target)
        break rows;
    }
  }
present('searched');
```
### `do` → call immediately

```mamba
forEvery n in [1, 2]
  do (n) -> setTimeout (-> present n), 10
```
```js
(function (n) {
  return setTimeout(function () {
    return present(n);
  }, 10);
}(n));
```

### Comprehensions

A loop used as a value collects its body:

```mamba
squares = (n * n forEvery n in [1..3])
```

## Conditionals

### `if` / `then` / `otherwise` (`else`)

```mamba
if hungry then eat() otherwise nap()
```
```js
if (hungry) {
  eat();
} else {
  nap();
}
```
Postfix form: `go() if ready`. `else` still works.

### `unless` → `if (!…)`

```mamba
unless ready then wait()
```
```js
if (!ready)
  wait();
```

### `consider` → `switch`, `when` → `case`, `otherwise` → `default`

```mamba
consider n
  when 1 then present 'one'
  when 2, 3 then present 'few'
  otherwise present 'many'
```
```js
switch (n) {
case 1:
  present('one');
  break;
case 2:
case 3:
  present('few');
  break;
default:
  present('many');
}
```
`switch` and `else` are synonyms here. A `consider` with no subject tests each
`when` as a boolean.

## Operators

| MambaScript | JavaScript |
|---|---|
| `a also b`, `a and b` | `a && b` |
| `a or b` | `a \|\| b` |
| `a is b` | `a === b` |
| `a isnt b`, `a aint b` | `a !== b` |
| `not a` | `!a` |
| `a areYouA B` | `a instanceof B` |
| `thanos a.b` | `delete a.b` |
| `typeof a` | `typeof a` |
| `'k' of obj` | `'k' in obj` |
| `obj has 'k'` | `'k' in obj` |
| `x in [1, 2, 3]` | `x === 1 \|\| x === 2 \|\| x === 3` (array membership) |
| `a ** b` | native `a ** b` in the 2.0.2 release |
| `a < b < c` | `a < b && b < c` (chained comparison) |

```mamba
ok = a also b
same = a is b
different = a aint b
flag = not done
if dog areYouA Animal then present 'yes'
thanos obj.key
if config has 'port' then listen config.port
if 2 in [1, 2, 3] then present 'found'
```
```js
ok = a && b;
same = a === b;
different = a !== b;
flag = !done;
if (dog instanceof Animal)
  present('yes');
delete obj.key;
if ('port' in config)
  listen(config.port);
if (2 === 1 || 2 === 2 || 2 === 3)
  present('found');
```

Compound assignment works with the word forms too, on variables that already exist: `flag also= ready`, `name or= 'anon'`.

## Values

| MambaScript | JavaScript |
|---|---|
| `yes`, `on`, `true` | `true` |
| `no`, `off`, `false` | `false` |
| `nothing`, `null` | `null` |
| `missing`, `undefined` | `void 0` |

```mamba
a = nothing
b = missing
lights = on
```
```js
a = null;
b = void 0;
lights = true;
```

### Numbers

Decimal, float and exponent (`42`, `3.5`, `2.5e-2`; a float needs a digit
before the point, so `0.5` not `.5`), hex `0xFF`, binary `0b1010`, octal
`0o17`. Numbers take `_` between digits (`1_000_000`, `0b1010_1010`); the separator
is dropped. A whole number followed by `n` is a BigInt (`10n`, `0xFFn`,
`9_007_199_254_740_993n`), printed verbatim so no digit is rounded; its type
is `BigInt`, and mixing it with an `Int` in arithmetic is a type error
(MS2007), because JavaScript throws at run time. In the 2.0.2 release, `2n ** 3n` produces
`8n`. A BigInt exponent must be a nonnegative BigInt. In 2.0.0 and 2.0.1,
use repeated multiplication because `Math.pow` rejects BigInts.

### Strings, ranges and regular expressions

Double-quoted strings interpolate with `#{…}` (any expression, nested strings
included); single-quoted strings do not. A string may span lines and keeps the
line break; `"""` and `'''` heredocs strip the common indentation and the
surrounding newlines, and need no escaping of quotes inside. `\#{` keeps a
literal `#{`. Regexes are `/x/g` with any of the flags `g i m s u y d v`; a
heregex `///…///` ignores whitespace and `#` comments and interpolates. Ranges: `[1..5]` inclusive, `[1...5]`
exclusive; slices `list[1..3]`, `list[2..]`, `list[-2..]`, `text[1...3]`
(a slice is a copy; to replace a stretch, call `splice`). Destructuring
`{a, b} = obj`, `[x, y] = pair`; rest and spread `(first, rest...) ->`,
`f args...`, `[a..., b...]`. A spread value may be any iterable or array-like
(an array, a string, `arguments`, a Set, a Map's `values()`, a generator): it
compiles to `Array.from(value)`.

```mamba
name = 'Mamba'
greeting = "hello #{name.toUpperCase()}, you have #{count + 1} messages"
poem = """
  roses are red
    violets are blue
  """
word = ///
  ^ #{name}   # the word itself
  s? $        # optional plural
///i
```
```js
name = 'Mamba';
greeting = 'hello ' + name.toUpperCase() + ', you have ' + (count + 1) + ' messages';
poem = 'roses are red\n  violets are blue';
word = RegExp('^' + name + 's?$', 'i');
```

### Destructuring defaults

A member of a pattern may carry a default with `=`. The default applies when
the value is `nothing` or `missing` (a `== null` check, the same rule as
parameter defaults), so a `null` in the data is replaced too. Defaults run
left to right, only when needed, and may use names bound earlier in the same
pattern.

```mamba
{name, age = 18, address: {city = 'NYC'}} = person
[first = 'a', second] = letters
greet = ({name, greeting = 'Hello'}) -> "#{greeting}, #{name}"
```
```js
cache$ = person;
name = cache$.name;
age = null != (ref$ = cache$.age) ? ref$ : 18;
cache$1 = cache$.address;
city = null != (ref$1 = cache$1.city) ? ref$1 : 'NYC';
cache$2 = letters;
first = null != (ref$2 = cache$2[0]) ? ref$2 : 'a';
second = cache$2[1];
greet = function (param$) {
  var name, greeting;
  name = param$.name;
  greeting = null != (ref$ = param$.greeting) ? ref$ : 'Hello';
  return '' + greeting + ', ' + name;
};
```

A default only makes sense where a value is taken apart: `x = {a = 1}` is an
error (MS1301), because that object is a value.

### Object rest and spread

`rest...` inside a pattern collects the keys the pattern did not name;
`expr...` inside an object literal copies that object's keys in place. Both
copy own enumerable keys only, shallowly, in source order; a later spread
overwrites an earlier key; spreading `nothing` or `missing` adds nothing. The
dots go after the expression, as in `f args...` and `[first, rest...]`.

```mamba
{id, password, safe...} = user
clone = {user..., active: yes}
merged = {defaults..., options..., version: 2}
```
```js
cache$ = user;
id = cache$.id;
password = cache$.password;
safe = objectWithoutKeys$(cache$, ['id', 'password']);
clone = Object.assign({}, user, { active: true });
merged = Object.assign({}, defaults, options, { version: 2 });
```

A pattern may have one `rest...` (MS1302). `{...a}` with the dots in front
is an error with a hint (MS1128).

### Tagged templates

A string written directly after a value, with no space between them, is a
tagged template: the value is called with the string pieces (and their raw
forms in `strings.raw`) followed by the interpolated values. `#{…}` becomes
`${…}`; heredocs strip indentation as usual. `tag "…"` with a space is an
ordinary call, and `` tag`…` `` is an error (MS1132), because backticks hold
embedded JavaScript.

```mamba
present upper"hello #{name}, you are #{age}"
query = sql"""
  SELECT * FROM users
  WHERE id = #{id}
  """
```
```js
present(upper`hello ${name}, you are ${age}`);
query = sql`SELECT * FROM users
WHERE id = ${id}`;
```

### Computed keys

`{[expr]: value}` computes the key; members keep their source order and the
key expression runs once. In a pattern, `{[key]: v} = obj` reads `obj[key]`.
Braces are required (MS1129 otherwise).

```mamba
key = 'score'
stats = {[key]: 10, ["#{key}Max"]: 100, total: 1}
{[key]: current} = stats
```
```js
key = 'score';
stats = (cache$ = {}, cache$[key] = 10, cache$['' + key + 'Max'] = 100, cache$.total = 1, cache$);
current = stats[key];
```


## Existence

### `x?`, `x exists`

```mamba
if token exists then go()
```
```js
if ('undefined' !== typeof token && null != token)
  go();
```
When `token` is known to be declared, the check shortens to `token != null`.

### `a ? b`, `a orElse b` → existential default

```mamba
name = input orElse 'anon'
```
```js
name = 'undefined' !== typeof input && null != input ? input : 'anon';
```

### `a?.b`, `a?[i]`, `a?()` → soak

```mamba
name = user?.profile?.name
```
```js
var cache$, name;
name = 'undefined' !== typeof user && null != user && null != (cache$ = user.profile) ? cache$.name : void 0;
```

In 2.0.2 the compiler saves `user.profile` in `cache$`. A getter on `profile` runs once when `user` exists.

### `a ?= b` → assign when null or undefined

```mamba
options ?= {}
```
```js
var options;
if (null != options)
  options;
else
  options = {};
```

## Generators

A function that contains `yield` is a generator: calling it returns an
iterator, each `yield` hands out one value and pauses, and the function's
last expression is the iterator's final value. `yield from` delegates to
another iterable. `forEvery x from iterable` walks any
iterable, including generators, strings, Maps and Sets; a function that uses
both `waitForIt` and `yield` is an async generator and `forEvery waitForIt x from
source` walks an async iterable.

```mamba
numbers = ->
  yield 1
  yield from [2, 3]
  yield 4

echo = ->
  received = yield 'ready'
  yield "got #{received}"

present (n forEvery n from numbers())
forEvery n from numbers() when n > 1
  present n

lines = (stream) ->
  forEvery waitForIt chunk from stream
    yield chunk.toString().trim()
  return
```
```js
numbers = function* () {
  yield 1;
  yield* [2, 3];
  return yield 4;
};
echo = function* () {
  var received;
  received = yield 'ready';
  return yield 'got ' + received;
};
present(function (accum$) {
  for (n of numbers()) {
    accum$.push(n);
  }
  return accum$;
}.call(this, []));
for (n of numbers()) {
  if (!(n > 1))
    continue;
  present(n);
}
lines = async function* (stream) {
  for await (chunk of stream) {
    yield chunk.toString().trim();
  }
};
```

`yield` binds looser than every operator except `=`: `yield a + b` yields the
sum; write `(yield x) + 1` to use a received value as an operand. Bound
generators (`=>` with `yield`) keep `@`. A loop in tail position of a generator
collects the values it yields (the collector becomes `yield*`). A tail loop that
contains `return`, or that does not yield, stays a statement. End a generator
with an explicit `return` when a yielding loop's values are not wanted. `yield` cannot
appear at the top level, in a constructor or directly in a blueprint body
(MS4001); `yield from` needs an iterable (MS4002); a `from` loop takes one
variable and no `own` or `by` (MS4003).

## Async

### `waitForIt` → `await`

Any function whose own body contains `waitForIt` is emitted as `async`.
Nested functions are judged separately.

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

Precedence is that of a unary operator: `(waitForIt p).name` and
`waitForIt a + b` do what they say. Comprehensions, `consider` and `attempt`
used as values become awaited async IIFEs. A top-level `waitForIt` wraps the
program in an immediately-invoked async function. `waitForIt` inside a
`blueprint` constructor is a compile error.

### `waitForAll` → `await Promise.all`

```mamba
load = -> waitForAll [fetchA(), fetchB()]
```
```js
load = async function () {
  return await Promise.all([fetchA(), fetchB()]);
};
```

## Errors

### `attempt` / `onFail` / `regardless` → `try` / `catch` / `finally`

```mamba
attempt
  risky()
onFail err
  complain err.message
regardless
  cleanup()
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
```
`try`, `catch` and `finally` remain synonyms. `onFail` without a name is
allowed.

### `panic` → `throw`

```mamba
panic 'something broke'
panic err
```
```js
throw new Error('something broke');
throw err;
```
A string or interpolated string operand becomes `new Error(...)`; anything else
is thrown as is. `throw` still works.

## Output

### `present` → `console.log`, `complain` → `console.warn`

```mamba
present 'hello', 42
complain 'careful now'
```
```js
var present = console.log, complain = console.warn;
present('hello', 42);
complain('careful now');
```
The declaration is added only when the program uses the name and does not
define it itself. `present` is an ordinary value, so `list.forEach present`
works.

## Error messages

Both parsers and the type checker use this format for coded diagnostics.
`file:line:column  Kind  headline`, a code frame with the whole span
underlined (and a second frame for the opener when a bracket is unclosed),
an explanation, a `Fix:` suggestion and a `See` link to the reference entry for the
code. `mamba --json` prints the same information as one JSON array on stderr
(`code`, `file`, `line`, `column`, `endColumn`, `headline`, `why`, `fix`,
`see`) for editors; `NODE_DISABLE_COLORS=1` or a non-TTY turns colour off.
The fallback parser (`--parser peg`) reports the same position with a generic
headline and asks you to rerun without it for the precise message.

```
app.mamba:2:11  SyntaxError  the right side of + is missing

  1 | total = 0
> 2 | total = a +
    |           ^

  + needs a value on both sides; the line ends right after it.

  Fix: add the right operand after +, or remove the operator.

  See https://mambascript.org/docs/reference/errors#ms1107
```

Codes (the headline is the message's first line; the rendering adds the why
and the fix):

**Lexer: characters, numbers, strings, comments, indentation**

| Code | Headline |
|---|---|
| MS1001 | unexpected character |
| MS1002 | malformed number |
| MS1003 | a digit separator must sit between two digits |
| MS1010 | unclosed string |
| MS1011 | unclosed interpolation |
| MS1012 | octal escape in a string |
| MS1013 | a string cannot end with a lone backslash |
| MS1014 | unclosed block comment |
| MS1015 | unclosed JavaScript literal |
| MS1016 | unterminated regular expression |
| MS1017 | invalid regular expression flags |
| MS1018 | unclosed heregex |
| MS1019 | unclosed character class in a heregex |
| MS1020 | inconsistent base indentation |
| MS1021 | ambiguous indentation |
| MS1022 | dedent inside an open bracket |
| MS1023 | unmatched closing bracket |
| MS1024 | a backslash is only allowed at the end of a line |
| MS1025 | `//` is neither a division operator nor a valid empty regular expression |

**Parser: statements, brackets, keywords**

| Code | Headline |
|---|---|
| MS1101 | this line is indented but nothing opened a block |
| MS1102 | the file ended inside an open construct |
| MS1103 | expected one thing, found another |
| MS1104 | statement not allowed at the top level |
| MS1105 | the left side of an assignment is not assignable |
| MS1106 | a keyword or literal cannot be assigned to |
| MS1107 | the right side of an operator is missing |
| MS1108 | unclosed parenthesis |
| MS1109 | unclosed bracket |
| MS1110 | unclosed brace |
| MS1111 | unclosed call |
| MS1112 | expected a property name |
| MS1113 | expected an object key |
| MS1114 | an object key cannot be an interpolated string |
| MS1115 | unknown macro |
| MS1116 | expected a function literal |
| MS1117 | super followed by a property access |
| MS1118 | expected a class after new |
| MS1119 | expected an indented block or then |
| MS1120 | expected when or else inside consider |
| MS1121 | loop header |
| MS1122 | grab statement |
| MS1123 | type annotation |
| MS1124 | a keyword cannot be used as a value here |
| MS1125 | unexpected token |
| MS1127 | range or slice |
| MS1128 | object spread or rest written the wrong way round |
| MS1129 | a computed key needs braces around the object |
| MS1131 | no loop with that label encloses this line |
| MS1132 | backticks are embedded JavaScript, not a template |

**Compiler: shapes the parser accepts but the language does not**

| Code | Headline |
|---|---|
| MS1300 | the compiler could not lower this construct |
| MS1301 | a default value only belongs in a destructuring pattern |
| MS1302 | a pattern can collect the rest only once |

**Fallback parser**

| Code | Headline |
|---|---|
| MS1900 | the fallback parser could not continue here |

**Types**

| Code | Headline |
|---|---|
| MS2001 | value does not match the declared type |
| MS2002 | double bind: a name was declared twice with different types |
| MS2004 | unknown type |
| MS2007 | BigInt and Int cannot be mixed |
| MS2008 | a blueprint does not define a member of the struct it implements |
| MS2009 | a member the type does not have |
| MS2010 | an unknown type name |
| MS2011 | a trailing condition controls the last field while the call still runs |
| MS2012 | a referenced module is no longer available in the current scope |
| MS2013 | a loop reads a name before the inner loop binds it |

In the 2.0.2 release, MS2011 and MS2013 warn by default and stop a strict build.
Use an indented guard to skip the call or parentheses around a conditional field
to keep the call. In a chain of postfix loops the rightmost loop runs first.
For a grid of rows, write `(cell forEvery cell in row forEvery row in grid)`.

**Modules**

| Code | Headline |
|---|---|
| MS3001 | grab cannot destructure deeper than one level |
| MS3002 | grab and share must be at the top level of an ES module |
| MS3003 | conflicting shares |
| MS3004 | grab * needs as; share * needs from |

**Generators and from loops**

| Code | Headline |
|---|---|
| MS4001 | yield outside a function, in a constructor or in a blueprint body |
| MS4002 | yield from needs an iterable |
| MS4003 | a from loop takes one variable and no own, by or waitForIt without from |

## Modules

`grab` and `share` are the module syntax. The output format is chosen by
`modules: 'esm'` in the API, `mamba -c --esm`, or `"type": "module"` in the
nearest `package.json`. The default is CommonJS.

| MambaScript | CommonJS (default) | ES module (`--esm`) |
|---|---|---|
| `grab x from 'm'` | `x = require('m')` | `import x from 'm'` |
| `grab {a, b: c} from 'm'` | destructured `require` | `import {a, b as c} from 'm'` |
| `grab * as ns from 'm'` | `ns = require('m')` | `import * as ns from 'm'` |
| `grab 'm'` | `require('m')` | `import 'm'` |
| `share X` (once) | `module.exports = X` | `export default X` |
| `share {a, b}` | `module.exports.a = a; …` | `export {a, b}` |
| `share {name: expr}` | `module.exports.name = expr` | `name$ = expr; export {name$ as name}` |
| `share {a, b} from 'm'` | `module.exports.a = require('m').a; …` | `export {a, b} from 'm'` |
| `share * from 'm'` | `Object.assign(module.exports, require('m'))` | `export * from 'm'` |
| `waitForIt import('m')` | `await import('m')` | `await import('m')` |

```mamba
grab express from 'express'
grab {join, resolve: abs} from 'path'
grab * as fs from 'fs/promises'
grab './boot'

router = express.Router()
loadChart = -> waitForIt import('./chart.mamba')
share {router, loadChart, PORT: 3000}
```
```js
import express from 'express';
import { join, resolve as abs } from 'path';
import * as fs from 'fs/promises';
import './boot';
var loadChart, PORT$, router;
router = express.Router();
loadChart = async function () {
  return await import('./chart.mamba');
};
PORT$ = 3e3;
export { router, loadChart, PORT$ as PORT };
```

In ES module output the program is bare, imports come first, the standard
library is imported, and a top-level `waitForIt` is a top-level `await`. A
file has one `share X` (MS3003); in CommonJS a `share X` after named shares
would overwrite them, so it is rejected (MS3003); `grab` and `share` sit at the
top level (MS3002) and `grab` destructures one level deep (MS3001). `import`
and `export` themselves are JavaScript words: the error says how to spell
them (MS1124).

Running: `node --import mambascript/esm.js app.mamba` compiles `.mamba` files on
import (Node 22 or later for CommonJS files loaded through the hook), and
`mamba app.mamba` picks ES-module mode from `package.json`. With jest, the
`mambascript/jest` transform emits ES modules when jest runs in ESM mode
(`MAMBA_MODULES=esm` forces it).

## Types

Annotations are optional. Unannotated parameters default to `Any`. The checker can still catch errors in expressions such as `1n + 2`.

### Grammar

| Form | Meaning |
|---|---|
| `x :: T` | declare `x` of type `T` |
| `x :: T = v` | declare and assign |
| `(a :: T, b :: U) -> …` | parameter types |
| `(a) :: T -> …` | return type |
| `T?` | nullable |
| `T[]`, `T[][]`, `T?[]`, `T[]?` | arrays, arrays of arrays, nullable elements, a nullable array |
| `(A, B) -> R`, `A * B -> R` | function types |
| `A -> B -> C` | curried function type |
| `()` | `Void` |
| `{x :: Int, y :: Int}` | structural type |
| `A.B` | dotted type reference (modules) |
| `T...` | splat parameter type |
| `struct Name` + indented `m :: T` lines | named structural type |
| `struct Name implements A, B` | structural extension |
| `struct S<T, U>`, `blueprint C<A>`, `f<T> :: …`, `f<Int> x`, `make C<Int>` | generics |
| `blueprint X inheritsFrom Y implements Z` | class with structural check |

Built-in types: `Any`, `String`, `Int`, `Float` (extends `Int`), `Number`
(extends `Float`), `BigInt`, `Boolean`, `Null`, `Undefined`, `Void`.

```mamba
n :: Int = 3
x :: Number? = nothing
list :: Int[] = [1, 2, 3]
add :: (Int, Int) -> Int = (a, b) -> a + b
mul :: Int * Int -> Int = (a, b) -> a * b
```
compiles to plain assignments; types leave no trace in the output.

### Modes

| `typeCheck` | CLI | Behaviour |
|---|---|---|
| `'warn'` (default) | | errors and warnings printed via `warn` (stderr), compile continues |
| `'error'` | `--strict` | errors throw `MambaScript.TypeError`, exit 1 |
| `'off'` | `--no-typecheck` | walker skipped |

For example, `--strict` rejects a string assigned to an integer.

```
app.mamba:1:1  TypeError  age is declared as Int, but this value is String

> 1 | age :: Int = 'thirty'
    | ^^^^^^^^^^^^^^^^^^^^^

  age :: Int means every value assigned to age must be Int. The value on this line is String.

  Fix: make the value Int, or change the annotation to age :: String if String is what you meant.

  See https://mambascript.org/docs/reference/errors#ms2001
```

Checks performed: assignments to annotated variables (including the value of an
`if`, `consider` or comprehension, which must agree in every branch, and list
literals, whose members must all fit the element type), function argument and
return types (including nested `return`s, method bodies, callbacks passed to
typed functions, and `make` against a constructor's typed parameters), struct
member sets (a blueprint must define every member of a struct it `implements`;
members typed `T?` or `T[]?` and pattern members with a default are optional),
nullability, arrays, generics instantiated at the call site (or `Any` when no
type arguments are given), double declarations, and member names: a struct, a
blueprint instance (whose parents the checker can see) and `@` inside such a
blueprint declare every member they have, so `p.z` on a `Point` without `z`,
`@nmae` in a method, or a child's member read through the parent's type is
MS2009 "Point has no member z". Members a blueprint defines anywhere count
(fields, constructor `@` parameters, `@x = …` in any method, methods in any
order, `A::late = …`, inherited and implemented members), as do members the
program assigns to some object from outside (`doc.model = …`,
`Object.defineProperty doc, 'model', …`); a blueprint that extends something
the checker cannot see (`Error`, `React.Component`), a plain object literal and
an `Any` value stay open. Unknown patterns are accepted with a warning.

## Standard library

`_` is Underscore ported to MambaScript (`src/underscore.mamba`). Using it
inserts `var _ = require('mambascript/stdlib')`; it is also
`MambaScript.stdlib` and `grab stdlib from 'mambascript/stdlib'`. No global is created.
Keep `_` free for this library: do not bind it as a discarded parameter, pattern member or
loop variable. In the interactive REPL, `_` is the last result and `stdlib` is the library.

```mamba
evens = _.filter [1, 2, 3, 4], (n) -> n % 2 is 0
```
```js
var _ = require('mambascript/stdlib');
evens = _.filter([1, 2, 3, 4], function (n) {
  return n % 2 === 0;
});
```

| Group | Functions |
|---|---|
| Collections | `each`/`forEach`, `map`, `reduce`/`inject`, `reduceRight`, `detect`/`find`, `filter`/`select`, `reject`, `every`/`all`, `some`/`any`, `include`/`contains`, `invoke`, `pluck`, `max`, `min`, `sortBy`, `groupBy`, `indexBy`, `countBy`, `sortedIndex`, `toArray`, `size` |
| Arrays | `first`/`head`, `rest`/`tail`, `last`, `initial`, `union`, `difference`, `compact`, `flatten`, `without`, `uniq`, `intersect`, `zip`, `indexOf`, `lastIndexOf`, `range` |
| Functions | `bind`, `bindAll`, `memoize`, `delay`, `defer`, `once`, `after`, `wrap`, `compose` |
| Objects | `keys`, `values`, `functions`/`methods`, `extend`, `defaults`, `clone`, `cloneDeep`, `tap`, `isEqual`, `isEmpty`, `isElement`, `isArray`, `isArguments`, `isFunction`, `isString`, `isNumber`, `isBoolean`, `isDate`, `isRegExp`, `isNaN`, `isNull`, `isUndefined` |
| Utilities | `noConflict`, `identity`, `times`, `mixin`, `uniqueId`, `template`, `templateSettings`, chaining via `_(obj).chain()` |

`cloneDeep` copies plain objects, arrays, dates and regexps, preserves cycles,
and copies ordinary instance own properties while retaining their prototype. Functions remain shared.
Do not use it as a universal copier for Maps, Sets, DOM nodes or other special runtime objects.
`each`, `find` and `last` tolerate `nothing`. `groupBy`, `indexBy` and `countBy` accept
property-name strings; `sortBy`, `min` and `max` need callbacks when selecting a property.
`extend` and `defaults` mutate their first argument; use a fresh target for a shallow copy.
`last` has no count option, and `flatten` has no shallow option. Chain with
`_(items).chain()…value()`, not `_.chain(items)`.

## MambaView

HTML string renderer (`src/black.mamba`). `grab {MambaView} from 'mambascript'`,
`MambaScript.BlackMamba` (alias), `grab MambaView from 'mambascript/mambaview'`.

| | |
|---|---|
| `MambaView.render(template, data = {}, options = {})` | returns HTML; `data` is `@` in the template; `options` are merged into `data` |
| `MambaView.compile(template, options = {})` | returns `(data) -> html`, self-contained |
| `MambaView.tags` | the tag names a template may use |
| `MambaView.self_closing` | void elements |
| `MambaView.doctypes` | map used by `doctype` |
| `MambaView.adapters.express` | `compile(template, data)` for Express views |

`template` is a MambaScript function or a MambaScript source string.

Inside a template: every HTML tag as a function (`div`, `span`, `h1`, …, and
`tag 'custom'`), `doctype 5`, `text str`, `h str` (escape), `comment str`,
`mambascript ->` (a `<script>` whose body is compiled from MambaScript), `ie
'lt IE 9', ->` (conditional comment), `yieldMe fn`.

Tag arguments: an optional leading `'#id.class'` string, an attribute object,
then content as a string, number or a function body. `data: {k: v}` renders
`data-k="v"`; `attr: yes` renders `attr="attr"`; `null`/`false`/`undefined`
attributes are omitted; function values render as inline handlers.

Options: `locals` (an object whose keys become variables), `hardcode` (same but
inlined at compile time), `format` (indent and newline), `autoescape`, `cache`.

```mamba
MambaView.render ->
  doctype 5
  html ->
    head -> title 'Hi'
    body ->
      h1 '#top.big', 'Hello'
      p 'world'
# <!DOCTYPE html><html><head><title>Hi</title></head><body><h1 id="top" class="big">Hello</h1><p>world</p></body></html>
```

## Decision

Element builder for React, Preact or any object with `createElement` and
`isValidElement` (`src/decision.mamba`). `grab Decision from 'mambascript/decision'` or
`MambaScript.Decision`.

| | |
|---|---|
| `Decision(Pragma)` | returns bound tag functions |
| `tags.$ type, attrs?, children...` | `Pragma.createElement(type, attrs, ...children)`; `type` is a string or component |
| `tags.div`, `tags.span`, … | `$ 'div', …` for every HTML tag |
| `tags.text str` | push a string child |
| `tags.pureComponent fn` | a component whose children are collected in isolation |
| `tags.use plugin` | `plugin(decision)` |
| `require('mambascript/decision').Decision` | the class, for `normalizeArgs`/`parseSelector` |

First-argument selector `'#id.a.b'` sets `id` and merges `className`; `data:
{k: v}` expands to `data-k`; a function argument's body collects children;
element or component children pass straight through; void elements throw when
given content.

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

## API

`grab MambaScript from 'mambascript'`

| Member | Signature | Notes |
|---|---|---|
| `parse` | `(source, options) -> CS-AST` | options: `typeCheck` `'off'`/`'warn'`/`'error'`, `warn(msg)`, `filename`, `inputSource`, `raw`, `optimise`, `literate`, `persistScope` |
| `compile` | `(csAst, options) -> JS-AST` | options: `bare`, `inScope`, `stdlibPath` (the string required for `_`, default `'mambascript/stdlib'`) |
| `js` | `(jsAst, options) -> String` | options: `compact`, `format` |
| `jsWithSourceMap` | `(jsAst, name, options) -> {code, map}` | |
| `sourceMap` | `(jsAst, name, options) -> SourceMapGenerator` | |
| `jsEsm` | `(jsAst) -> String` | `require`/`module.exports` rewritten to `import`/`export` |
| `cs2js` | `(source, options) -> String` | whole pipeline; `parse` + `compile` options apply |
| `smoothCompile`, `esCompile` | `(source, options) -> String` | `cs2js` with ESM-style output |
| `compileTypedToCS` | `(csAst) -> String` | mscodegen pretty-printer (not aware of `waitForIt`) |
| `createProject` | `(options) -> session` | [Incremental projects](#incremental-projects) |
| `register` | `() -> ` | installs `require` hooks for `.mamba`, `.kofu`, `.coffee`, `.litcoffee` |
| `TypeError` | `Error` subclass | `.message`, `.errors` `[{line, column, text, raw}]`, `.file` |
| `reporter` | | the error collector (`errors`, `warnings`, `clean()`) |
| `stdlib`, `stdlibPath` | | the `_` object and its absolute path |
| `MambaView`, `BlackMamba`, `Decision` | | see above |
| `Parser`, `Preprocessor`, `Compiler`, `Optimiser`, `Nodes` | | compiler internals |
| `VERSION` | | The installed compiler version |

Package entry points: `mambascript` (also installs the `.mamba` require hook
on load), `mambascript/register` (the hook alone, for `node -r`),
`mambascript/stdlib`, `mambascript/mambaview`, `mambascript/decision`,
`mambascript/jest` (a jest transform).

### Parsers

MambaScript ships two parsers that build the same syntax tree. The default is
the hand-written one (`src/lexer.mamba` + `src/fast-parser.mamba`); the
previous PEG.js parser is kept for one release as a fallback and as the test
oracle.

| | |
|---|---|
| `mamba --parser peg file.mamba`, `mambascript --parser peg ...` | use the PEG parser for one run |
| `MAMBA_PARSER=peg` | the same for the `require` hook, jest and any `parse` call without a `parser` option |
| `MambaScript.parse src, parser: 'fast' \| 'peg'` | from the API; `MambaScript.parsers` and `MambaScript.defaultParser` |
| `mambascript --tokens -i file.mamba` | print the token stream |

Differences you may notice, all on the fast side: correct line numbers after a
backslash-newline inside a string, `offset`/`range` measured in the original
file, indented member chains keeping every access, `super(...)` followed by
accesses, and syntax errors that name the construct and where it was opened
(same line:column and code frame as before). To report a difference between
the two parsers: `node scripts/parity.js --only path/to/file.mamba --diff`.

## Command line

### `mamba`

| Flag | Meaning |
|---|---|
| `FILE [args]` | run FILE (`-e FILE` explicitly) |
| `-c, --compile` | compile FILEs to `.js` beside them or into `-o DIR` |
| `--esm`, `-z, --svelte` | emit ES modules |
| `--cjs` | force CommonJS even in a package with `"type": "module"` |
| `--json` | print diagnostics as a JSON array on stderr |
| `--parser fast`, `--parser peg` | choose the parser |
| `-o, --out DIR` | output directory |
| `-j, --join FILE` | concatenate compiled output |
| `-p, --print` | print instead of writing |
| `-b, --bare` | no top-level wrapper |
| `-s, --strict` | type errors fail |
| `--no-typecheck` | checker off |
| `-d, --debug` | compiled code (or the AST with `--csast`) on stderr |
| `--csast`, `--mscodegen` | print the AST / mscodegen output and stop |
| `init DIR` | scaffold a project |
| `-v`, `-h` | version, help |
| no arguments | REPL |

### `mambascript`

| Flag | Meaning |
|---|---|
| `-j, --js` | emit JavaScript |
| `--tokens` | print tokens using the fast parser |
| `--parser fast`, `--parser peg` | choose the parser |
| `-p, --parse` | print the MambaScript AST |
| `-c, --compile` | print the JavaScript AST |
| `--source-map` | print only the source map |
| `--source-map-file FILE` | write a map next to `--js` output |
| `-e, --eval` | run (implied by a positional file) |
| `-f, --mscodegen` | mscodegen output |
| `-i, --input FILE`, `-o, --output FILE`, `--cli STRING` | input/output |
| `-I, --require FILE` | require before `--eval` |
| `-b, --bare`, `-l, --literate`, `--raw`, `--no-optimise`, `--debug` | |
| `--strict`, `--no-typecheck` | type-check modes |
| `--repl`, `-v`, `--help` | |

### Environment variables

| Variable | Effect |
|---|---|
| `MAMBA_TYPECHECK=off\|warn\|error` | default mode for the `require` hook and the jest transform |
| `MAMBA_PARSER=fast\|peg` | default parser for the API, require hook and Jest |
| `MAMBA_MODULES=esm\|cjs` | module output for the Jest transform |
| `NODE_DISABLE_COLORS=1` | plain error output |

## Reserved words

Cannot be used as identifiers. Classic: `and also or is isnt not yes no on off
of in unless until loop then when by do typeof thanos areYouA struct
inheritsFrom forEvery blueprint implements super` plus JavaScript's own.
New in 2.0: `waitForIt waitForAll panic attempt onFail regardless otherwise
keepGoing bail consider exists orElse aint nothing missing has grab share make`.
Contextual (usable as a name elsewhere): `from`.

## Incremental projects

Use `createProject()` in a Node build tool. Pass the complete set of inputs
on every build as a Map from normalized POSIX filenames to source strings.
A body-only edit rebuilds the edited module and any partners in its import
cycle. A changed export type also rechecks consumers. Propagation stops at
a module whose public types stayed the same. The returned
`output` is a new Map keyed by source filename, with CommonJS code as each
value. The `emitted` array names the modules rebuilt during this call.

```mamba
grab {createProject} from 'mambascript'
session = createProject()
files = make Map()
files.set 'price.mamba', "net = (cents :: Int) :: Int -> cents - 5\nshare {net}"
files.set 'main.mamba', "grab {net} from './price'\npresent net 100"
first = session.build files
present first.emitted
present session.build(files).emitted
files.set 'price.mamba', "net = (cents :: Int) :: Int -> cents - 8\nshare {net}"
updated = session.build files
present updated.output.get 'main.mamba'
```

Write each result to its corresponding `.js` file, preserving directories.
Use extensionless relative imports. The builder never reads, writes or runs
application code. Removing a filename removes its output. A missing provider,
syntax error or strict diagnostic leaves the last successful snapshot intact.

The default mode checks static local imports, aliases, function arguments,
returns and record shapes. Use `share {price}` with a named import or
`grab * as cart from './cart'`. Forward named bindings with
`share {price} from './cart'` or `share * from './cart'`. To export just one
function, pair `share price` with `grab price from './cart'`. Keep default
and named exports separate. Bind computed expressions to a name first.

Give cycle participants explicit types. A type-safe graph can still read an
uninitialized CommonJS export at runtime. Avoid eager reads across cycles.
External package imports use the ordinary single-file rules. Dynamic imports and handwritten require calls do not establish
dependency edges. The cache lives in the session and is discarded when the
process exits. Use `createProject {typeCheck: 'off'}` for source-only
invalidation without checking imported signatures.
