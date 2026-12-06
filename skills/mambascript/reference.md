# MambaScript 2.0 in one page (each row compiles to the JavaScript on the right)

| MambaScript | JavaScript |
|---|---|
| `x = 1` | `var x; x = 1;` (declared once at the top of the scope) |
| `a is b`, `a isnt b` | `a === b`, `a !== b` |
| `a and b`, `a or b`, `not a` | `a && b`, `a \|\| b`, `!a` |
| `yes`/`on`, `no`/`off`, `nothing`, `missing` | `true`, `false`, `null`, `void 0` |
| `make Dog 'Rex'` | `new Dog('Rex')` |
| `d areYouA Dog` | `d instanceof Dog` |
| `thanos o.k` | `delete o.k` |
| `x in list` / `'k' of o` / `o has 'k'` | `list.indexOf(x) >= 0` / `'k' in o` / `'k' in o` |
| `1 < x < 10` | `1 < x && x < 10` (x evaluated once) |
| `x?` / `x exists` | `x != null` (typeof guard for undeclared names) |
| `a ? b` / `a orElse b` | `a != null ? a : b` |
| `a?.b`, `a?[i]`, `f?()` | null-safe access and call |
| `a ?= b` | `a != null ? a : a = b` |
| `if c then x otherwise y`, `x if c`, `unless c` | `if (c) {x} else {y}`, `if (!c)` |
| `consider v` / `when 1, 2 then …` / `otherwise …` | `switch (v) { case 1: case 2: … break; default: … }` |
| `forEvery x in list` / `forEvery x, i in list` | indexed `for` loop |
| `forEvery k, v of obj` / `forEvery own k of obj` | `for (k in obj)` (+ hasOwnProperty) |
| `forEvery x from iterable` / `forEvery waitForIt x from s` | `for (x of iterable)` / `for await` |
| `forEvery i in [1..5]`, `[1...5]`, `by 2`, `[10..0]` | counted loops, inclusive/exclusive, step, descending |
| `while c`, `until c`, `loop` | `while (c)`, `while (!c)`, `while (true)` |
| `bail`, `keepGoing`, `outer: forEvery …` + `bail outer` | `break`, `continue`, labels |
| `(x * 2 forEvery x in xs when x > 0)` | a collected array |
| `list[1..3]`, `list[2..]`, `list[-2..]` | `slice` |
| `f = (a, b = 2, rest...) -> a + b` | function with default and rest |
| `g = (x) => @x + x` | function with `this` captured (`this$`) |
| `f a, b` / `f a: 1, b: 2` / `f {a, b}` | `f(a, b)` / `f({a: 1, b: 2})` / `f({a: a, b: b})` |
| `do (x) -> …` | `(function (x) {…})(x)` |
| `{a, b = 1, rest...} = o`, `[x, y...] = l` | destructuring with defaults and rest |
| `{o..., k: v}`, `{[expr]: v}` | `Object.assign({}, o, {k: v})`, computed key |
| `"a #{b} c"`, `"""heredoc"""`, `tag"x #{y}"` | `'a ' + b + ' c'`, multi-line string, tagged template |
| `/re/g`, `///  a  # comment  ///i` | regex, heregex |
| `blueprint A inheritsFrom B` / `constructor: (@x) ->` / `super x` / `m: ->` / `@s: ->` / `A::m` | class with extends, constructor, super, method, static, prototype |
| `struct P` + `x :: Int` lines / `blueprint C implements P` | structural type / checked members |
| `n :: Int = 1`, `(a :: Int) :: String ->`, `T?`, `T[]`, `(A, B) -> R`, `S<T>` | annotations (erased) |
| `attempt … onFail e … regardless …` / `panic 'x'` | `try/catch/finally` / `throw new Error('x')` |
| `f = -> waitForIt p` / `waitForAll [p, q]` | `async function` + `await` / `await Promise.all` |
| `gen = -> yield 1; yield from other()` | `function*` with `yield`, `yield*` |
| `grab x from 'm'`, `grab {a, b: c} from 'm'`, `grab * as ns from 'm'` | `require` or `import` |
| `share X`, `share {a, b}`, `share {a} from 'm'` | `module.exports` or `export` |
| `present x`, `complain x` | `console.log(x)`, `console.warn(x)` |
| `1_000`, `10n`, `0xFF`, `0b1010` | numbers, BigInt, hex, binary |
| `` `raw js` `` | evaluated in place (direct `eval`) |
| `__LINE__`, `__FILENAME__`, `__MAMBA_VERSION__` | compile-time constants |

Prefer the word forms `exists` and `orElse`; the symbolic entries above document
compatibility and soaking. Prefer `isnt`; `aint` is its equivalent alias. Keep `_` for the
bundled standard library, and use named unused variables in patterns or callback parameters.
The compiled module imports `_` when needed; the interactive REPL instead exposes the
library as `stdlib` and uses `_` for the previous result.

## A complete small program

```mamba
grab express from 'express'
grab {readFile} from 'fs/promises'

struct Item
  name :: String
  price :: Float

blueprint Menu
  constructor: (@items = []) ->
  add: (item :: Item) :: Menu ->
    @items.push item
    @
  total: :: Float -> _.reduce @items, ((sum, item) -> sum + item.price), 0

loadMenu = (file :: String) :: Menu ->
  text = waitForIt readFile file, 'utf8'
  menu = make Menu
  forEvery line in text.split '\n' when line.trim()
    [name, price] = line.split ','
    amount = Number price
    unless name?.trim() and price?.trim() and Number.isFinite(amount) and amount >= 0
      panic 'Each menu row needs a name and a nonnegative price'
    menu.add {name: name.trim(), price: amount}
  menu

app = express()
app.get '/menu', (req, res) ->
  attempt
    menu = waitForIt loadMenu 'menu.csv'
    res.json {items: menu.items, total: menu.total()}
  onFail e
    complain e.message
    res.status(500).json {error: 'menu unavailable'}

share {app, Menu, loadMenu}
```
