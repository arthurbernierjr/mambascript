# MambaScript 2.0: the 100 most distinctive features

Each feature below is shown the same way: an **Explanation** (what it is, what it compiles to, the
rule or quirk you must know, and when to reach for it) and a **Demonstration** (a complete program
you can paste into a file and run with `mamba file.mamba`, followed by the exact output it prints).
Every demonstration compiles under both parsers with type checking set to fail on error
(`mamba --strict` and `mambascript --js --strict --parser peg`), and the output shown is the real
output of running it.

The examples follow the Super Coder course: orders, menus, guilds and players. Where MambaScript
gives a word and a symbol for the same thing, the word is used. The full rules are in
[reference.md](reference.md); the JavaScript each form becomes is shown there next to it.

## Contents

1. [Variables](#variables) (1–8)
2. [Types](#types) (9–18)
3. [Control flow](#control-flow) (19–28)
4. [Arrays](#arrays) (29–36)
5. [Objects](#objects) (37–44)
6. [Blueprints](#blueprints) (45–53)
7. [Functions](#functions) (54–62)
8. [OOP](#oop) (63–69)
9. [Complex data structures](#complex-data-structures) (70–77)
10. [Functional programming](#functional-programming) (78–85)
11. [Design patterns](#design-patterns) (86–93)
12. [Algorithms](#algorithms) (94–100)

## Variables

### 1. The first assignment declares

**Explanation.** There is no `let`, `const` or `var`: the first assignment to a name declares it,
and the compiler writes one `var` line at the top of the enclosing function. That means variables
are function scoped and hoisted, exactly like JavaScript's `var`: a name assigned inside an `if`
is visible after it, and reading a name before its assignment gives `undefined` instead of a
temporal-dead-zone error. Assigning to a name that an outer function already declared updates
that outer variable, which is how closures share state.

**Demonstration.**
```mamba
total = 0
addToOrder = (price) ->
  total = total + price      # the outer total: no new variable is made
  count = 1                  # count is local to addToOrder
  total

if total is 0
  status = 'empty cart'      # declared for the whole file, not just the if

present status
addToOrder 4.5
addToOrder 3
present total
present typeof count
present tip                  # hoisted: exists, but not yet assigned
tip = 2
```
```text
empty cart
7.5
undefined
undefined
```

### 2. Words for values: yes, no, on, off, nothing, missing

**Explanation.** `yes`/`on` are `true`, `no`/`off` are `false`, `nothing` is `null` and `missing`
is `undefined` (the JavaScript spellings still work). Pick the word that reads best in the
sentence: `on`/`off` for switches, `yes`/`no` for answers. `nothing` and `missing` are different
values (`nothing is missing` is false), but every existence check in the language (`?`, `exists`,
`orElse`, defaults) treats both as absent.

**Demonstration.**
```mamba
player =
  name: 'Mia'
  online: on
  banned: no
  guild: nothing

present player.online, player.banned
present player.guild, player.title
present player.guild is nothing, player.title is missing
present nothing is missing
lights = off
present "lights are #{if lights then 'on' else 'off'}"
```
```text
true false
null undefined
true true
false
lights are off
```

### 3. Existence: `x?` and `x exists`

**Explanation.** `x?` (or the word form `x exists`) is true when `x` is neither `nothing` nor
`missing`, so `0`, `''` and `no` all exist. On a name that was never declared anywhere it compiles
to a `typeof` guard, so it never throws a `ReferenceError`; on a known variable it is a plain
`x != null`. Use it instead of truthiness whenever zero or the empty string is a real value.

**Demonstration.**
```mamba
order = {id: 7, tip: 0, note: '', coupon: nothing}

present order.tip?, order.note?, order.coupon?, order.missingField?
if order.tip exists
  present "tip recorded: #{order.tip}"
present 'no coupon' unless order.coupon exists
present neverDeclaredAnywhere?
```
```text
true true false false
tip recorded: 0
no coupon
false
```

### 4. Defaults: `orElse`, `?` and `?=`

**Explanation.** `a orElse b` (or `a ? b`) gives `a` unless it is `nothing` or `missing`, and only
then evaluates `b`; unlike `or`, it keeps `0`, `''` and `no`. `x ?= v` assigns only when `x` is
absent and, unlike `x or= v`, it also declares `x`, so it works as the first line that mentions a
name. `or=` and `and=` need the name to exist already (assign it earlier in the file).

**Demonstration.**
```mamba
settings = {volume: 0, theme: nothing}

volume = settings.volume orElse 50
theme = settings.theme ? 'dark'
loose = settings.volume or 50          # or throws away the 0
present volume, theme, loose

cache ?= {}                            # declares cache and assigns it
cache.menu ?= ['tacos']
cache.menu ?= ['ignored']              # already there: left alone
present cache

greeting = ''
greeting or= 'welcome'
present greeting
```
```text
0 dark 50
{ menu: [ 'tacos' ] }
welcome
```

### 5. Numbers: separators, BigInt, bases and `**`

**Explanation.** Numbers take `_` between digits (`1_000_000`), and hex `0xFF`, binary `0b1010`
and octal `0o17` are all available. A whole number followed by `n` is a BigInt, printed verbatim so
no digit is rounded; mixing a BigInt with an ordinary number in arithmetic is a type error (see
feature 17). `a ** b` compiles to `Math.pow(a, b)`, so it does not work on BigInts. A fraction
needs a digit before the point: `0.5`, never `.5`.

**Demonstration.**
```mamba
goldCap = 1_000_000
flags = 0b1010_1010
colour = 0xFF
perms = 0o755
huge = 9_007_199_254_740_993n
present goldCap, flags, colour, perms
present huge, huge * 2n
present 9007199254740993             # an ordinary number rounds
present 2 ** 10, 0.5 * 3
```
```text
1000000 170 255 493
9007199254740993n 18014398509481986n
9007199254740992
1024 1.5
```

### 6. Strings: interpolation, line breaks and heredocs

**Explanation.** Only double-quoted strings interpolate with `#{…}`; single quotes are literal, and
`\#{` keeps a literal `#{`. Any string may span lines and keeps the line break (a quirk coming from
JavaScript: there is no implicit joining). Triple-quoted heredocs `"""…"""` strip the common
indentation and the newlines right after the opening and before the closing quotes, and need no
escaping of quotes inside. Use heredocs for templates and messages that run over several lines.

**Demonstration.**
```mamba
dish = 'ramen'
qty = 2
present "#{qty} x #{dish.toUpperCase()} = $#{qty * 6.5}"
present 'single quotes stay #{literal}'
present "escaped \#{not interpolated}"
receipt = "line one
line two"
present receipt
menu = """
  Today's menu:
    - #{dish}
    - "chef's" special
  """
present menu
```
```text
2 x RAMEN = $13
single quotes stay #{literal}
escaped #{not interpolated}
line one
line two
Today's menu:
  - ramen
  - "chef's" special
```

### 7. Regular expressions and heregexes

**Explanation.** Regex literals are written as in JavaScript (`/a+/g`) and accept every flag
(`g i m s u y d v`). A heregex `///…///` ignores whitespace and `#` comments and interpolates
`#{…}`, so a long pattern can be laid out and annotated line by line; it compiles to a `RegExp`
built from the pieces. Reach for a heregex whenever a pattern needs a comment to be understood.

**Demonstration.**
```mamba
prefix = 'ORD'
orderId = ///
  ^ #{prefix} -     # the order prefix and a dash
  (\d{4})           # the year
  - (\d+) $         # the sequence number
///i
match = orderId.exec 'ord-2026-42'
present match[1], match[2]
present 'a1b22c333'.match /\d+/g
present /^taco$/i.test 'TACO'
```
```text
2026 42
[ '1', '22', '333' ]
true
```

### 8. Compile-time macros and embedded JavaScript

**Explanation.** `__LINE__`, `__FILENAME__`, `__DATE__`, `__TIME__`, `__DATETIMEMS__` and
`__MAMBA_VERSION__` are replaced by constants when the file is compiled; any other `__NAME__` is
an error (MS1115). A backtick literal is JavaScript evaluated where it stands, with the surrounding
variables in scope (it compiles to a direct `eval`). Keep backticks for the rare lesson about a
JavaScript-only behaviour, such as loose `==`, which MambaScript does not have.

**Demonstration.**
```mamba
present "compiled by MambaScript #{__MAMBA_VERSION__}"
present "this is line #{__LINE__}"
mask = `0xFF & ~0x0F`
present mask
qty = '1'
present `qty == 1`          # loose equality, only through JavaScript
present qty is 1            # is is always strict
```
```text
compiled by MambaScript 2.0.0
this is line 2
240
true
false
```

## Types

The type checker runs on every compile. By default (`warn`) it prints problems and carries on;
`mamba --strict` (or `typeCheck: 'error'` in the API, `MAMBA_TYPECHECK=error` for the require hook
and jest) makes them fail the compile; `--no-typecheck` skips it. Several demonstrations below
compile a broken snippet through the API, so the program itself still compiles under `--strict`
and prints the diagnostic the snippet would produce.

### 9. Optional annotations that leave no trace

**Explanation.** `name :: Type` declares a type for a variable, `(a :: Int) :: String ->` types a
function's parameters and its return value, and anything without an annotation is `Any`. The
annotations are checked at compile time and erased: the JavaScript is exactly what the program
would compile to without them, so adding types never changes behaviour or speed. Built-in types are
`Any`, `String`, `Int`, `Float`, `Number`, `Boolean`, `Null`, `Undefined`, `Void` and `BigInt`.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'

price :: Float = 6.5
label = (name :: String, qty :: Int) :: String -> "#{qty} x #{name}"
present label 'ramen', 2
present price * 2

js = MambaScript.cs2js """
  price :: Float = 6.5
  label = (name :: String, qty :: Int) :: String -> qty
  """, bare: yes, typeCheck: 'off'
present js
```
```text
2 x ramen
13
// Generated by MambaScript 2.0.0
var label, price;
price = 6.5;
label = function (name, qty) {
  return qty;
};
```

### 10. Nullable and nested types: `T?`, `T[]`, `T[][]`

**Explanation.** `T?` accepts `nothing` as well as a `T`; a plain `T` does not, so `nothing`
assigned to an `Int` is MS2001. `T[]` is an array of `T`, and arrays nest (`String[][]`,
`Int[][][]`): a list literal of lists is inferred as one, a loop variable walking it is one level
down, and the depths must match. `T?[]` is a list of nullable elements and `T[]?` a list that may
itself be absent.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'
firstError = (source) ->
  attempt
    MambaScript.cs2js source, typeCheck: 'error', filename: 'menu.mamba'
    'compiles'
  onFail e
    e.message.split('\n')[0]

discount :: Float? = nothing
seating :: String[][] = [['A1', 'A2'], ['B1']]
forEvery row in seating
  present row.join ' '
present discount
present firstError 'tip :: Float = nothing'
present firstError "seats :: String[][] = ['A1']"
present firstError 'tips :: Int?[] = [1, nothing, 3]'
```
```text
A1 A2
B1
null
menu.mamba:1:1  TypeError  tip is declared as Float, but this value is Null
menu.mamba:1:1  TypeError  seats is declared as String[][], but this value is String[]
compiles
```

### 11. `struct`: named structural types

**Explanation.** `struct Name` followed by indented `member :: Type` lines names a shape. Any value
with those members fits it, whether it is an object literal or an instance of some blueprint:
typing is structural, not nominal. Members typed `T?` (or `T[]?`) are optional. A `struct`
produces no JavaScript at all, and it may extend others (`struct Combo implements Item, Drink`)
and take type parameters (`struct Pair<T>`).

**Demonstration.**
```mamba
struct Item
  name :: String
  price :: Float
  note :: String?

struct Pair<T>
  left :: T
  right :: T

lunch :: Item = {name: 'ramen', price: 6.5}
dinner :: Item = {name: 'curry', price: 9, note: 'extra spicy'}
seats :: Pair<Int> = {left: 4, right: 7}
priceOf = (item :: Item) :: Float -> item.price
present priceOf(lunch) + priceOf(dinner)
present dinner.note, lunch.note
present seats.left + seats.right
```
```text
15.5
extra spicy undefined
11
```

### 12. `implements`: a blueprint must define the whole struct

**Explanation.** `blueprint Dog implements Named` asks the checker to prove that every instance has
every required member of the struct; leaving one out is MS2008 ("Dog implements Named but does not
define name"). A member counts wherever the blueprint defines it: a constructor `@` parameter, an
`@x = …` in any method, a method, or something inherited. Use it to pin a blueprint to the shape
the rest of the program expects.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'

struct Priced
  name :: String
  price :: Float

blueprint MenuItem implements Priced
  constructor: (@name, @price) ->

taco = make MenuItem 'taco', 3.5
present "#{taco.name} costs #{taco.price}"

attempt
  MambaScript.cs2js """
    struct Priced
      name :: String
      price :: Float
    blueprint Freebie implements Priced
      constructor: (@name) ->
    """, typeCheck: 'error', filename: 'menu.mamba'
onFail e
  present e.message.split('\n')[0]
```
```text
taco costs 3.5
menu.mamba:4:1  TypeError  Freebie implements Priced but does not define price
```

### 13. MS2009: members a type does not have

**Explanation.** Reading a member that a struct, a known blueprint instance, or `@` inside such a
blueprint does not have is an error: `p.z` on a `Point`, or a typo like `@nmae` in a method, is
MS2009 "Point has no member z". Members defined anywhere in the blueprint count, in any order, as do
inherited ones and ones the program assigns from outside. A blueprint that extends something the
checker cannot see (`Error`, `React.Component`), a plain object literal and an `Any` value stay
open, so ordinary dynamic code is never flagged.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'
firstError = (source) ->
  attempt
    MambaScript.cs2js source, typeCheck: 'error', filename: 'guild.mamba'
    'compiles'
  onFail e
    e.message.split('\n')[0]

present firstError """
  blueprint Player
    constructor: (@name) ->
    greet: -> "hi " + @nmae
  """
present firstError """
  blueprint Player
    constructor: (@name) ->
    promote: -> @rank = 'captain'
    title: -> @rank + ' ' + @name
  """
present firstError 'config = {port: 3000}\npresent config.host'
```
```text
guild.mamba:3:21  TypeError  Player has no member nmae
compiles
compiles
```

### 14. Every branch must agree, and `Mixed`

**Explanation.** Because everything is an expression, the value of an `if`, a `consider` or a
comprehension can be assigned to an annotated name, and the checker requires every branch (and
every list member) to fit. When branches disagree the checker calls the value `Mixed` (or `Mixed[]`
for a mixed list), so `n :: Int = if c then 1 else ''` and `xs :: Int[] = [1, 'two']` are MS2001.
A list of objects that differ only in optional members still fits. When a mixed list is what you
mean, annotate it `Any[]`.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'
firstError = (source) ->
  attempt
    MambaScript.cs2js source, typeCheck: 'error', filename: 'menu.mamba'
    'compiles'
  onFail e
    e.message.split('\n')[0]

present firstError "qty :: Int = if yes then 1 else 'one'"
present firstError "prices :: Int[] = [1, 'two']"
present firstError 'labels :: Int[] = ("#" + n for n in [1, 2, 3])'
loose :: Any[] = [1, 'two', nothing]
present loose
```
```text
menu.mamba:1:1  TypeError  qty is declared as Int, but this value is Mixed
menu.mamba:1:1  TypeError  prices is declared as Int[], but this value is Mixed[]
menu.mamba:1:1  TypeError  labels is declared as Int[], but this value is String
[ 1, 'two', null ]
```

### 15. Function types and curried types

**Explanation.** A function type is written `(A, B) -> R` (or `A * B -> R`), and `A -> B -> C` is a
curried function that takes an `A` and returns a function from `B` to `C`. Annotating a variable
with a function type checks the arguments at every call, and a callback passed to a typed
parameter is checked against it. `()` is the `Void` type.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'

add :: (Int, Int) -> Int = (a, b) -> a + b
times :: Int * Int -> Int = (a, b) -> a * b
addTax :: Float -> Float -> Float = (rate) -> (price) -> price * (1 + rate)
present add(2, 3), times(4, 5)
present addTax(0.5)(10)

attempt
  MambaScript.cs2js """
    add :: (Int, Int) -> Int = (a, b) -> a + b
    add 1, 'two'
    """, typeCheck: 'error', filename: 'menu.mamba'
onFail e
  present e.message.split('\n')[0]
```
```text
5 20
15
menu.mamba:2:1  TypeError  expected Int, but this value is String
```

### 16. Generics

**Explanation.** Structs, blueprints and functions take type parameters: `struct Box<T>`,
`blueprint Shelf<T>` (built with `make Shelf<String>`), and a generic function declared as
`identity<T> :: T -> T` with its value on the next line. A call may name the type
(`identity<Int> 3`), and then the result has that type; called without type arguments, the
parameters are `Any` for that call. Like all types, the angle brackets are erased. (The one-line
form `identity<T> :: T -> T = (x) -> x` type-checks, but the fallback parser miscompiles it in 2.0,
so declare the type and the value on separate lines.)

**Demonstration.**
```mamba
MambaScript = require 'mambascript'

struct Box<T>
  value :: T

blueprint Shelf<T>
  constructor: -> @items = []
  add: (item :: T) -> @items.push item

box :: Box<Int> = {value: 6}
shelf = make Shelf<String>
shelf.add 'ramen'
identity<T> :: T -> T
identity = (x) -> x
present box.value, shelf.items, identity<Int> 3
present identity 'no type arguments: Any'

attempt
  MambaScript.cs2js """
    identity<T> :: T -> T
    identity = (x) -> x
    name :: String = identity<Int> 3
    """, typeCheck: 'error', filename: 'menu.mamba'
onFail e
  present e.message.split('\n')[0]
```
```text
6 [ 'ramen' ] 3
no type arguments: Any
menu.mamba:3:1  TypeError  name is declared as String, but this value is Int
```

### 17. BigInt and Int cannot be mixed (MS2007)

**Explanation.** A literal like `10n` has the type `BigInt`, and arithmetic that mixes a `BigInt`
with an `Int` is a compile-time error, because JavaScript throws a `TypeError` at run time when the
two kinds of number meet. The fix line says what to do: write both operands as BigInt, or convert
explicitly with `Number(big)` or `BigInt(n)`.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'

gold = 9_007_199_254_740_993n
present gold + 1n
present Number(10n) + 1

attempt
  MambaScript.cs2js 'total = 10n + 1', typeCheck: 'error', filename: 'bank.mamba'
onFail e
  present e.message
```
```text
9007199254740994n
11
bank.mamba:1:9  TypeError  BigInt and Int cannot be mixed

> 1 | total = 10n + 1
    |         ^^^^^^^

  JavaScript throws a TypeError when a BigInt meets a Number in arithmetic; the two kinds of number never convert on their own.

  Fix: write both operands as BigInt (1n + 1n), or convert explicitly: Number(big) + 1.

  See https://mambascript.org/docs/reference/errors#ms2007
```

### 18. Diagnostics with a Fix line

**Explanation.** Every error, from both parsers and the type checker, has one shape:
`file:line:column  Kind  headline`, a code frame with the whole span underlined, a paragraph on why
it is wrong, a `Fix:` built from the program's own names, and a `See` link to a stable code
(`MS1107`, `MS2001`, …). JavaScript habits are caught by name (`===`, `import`, `//`).
`mamba --json` prints the same fields as JSON for editors. With the default `warn` mode a type
problem goes to the `warn` callback and the compile continues.

**Demonstration.**
```mamba
MambaScript = require 'mambascript'

attempt
  MambaScript.cs2js 'total = 0\nif total === 0 then present total', filename: 'cart.mamba'
onFail e
  present e.message

warnings = []
MambaScript.cs2js "qty :: Int = 'two'", filename: 'cart.mamba', warn: (message) -> warnings.push message
present warnings.length, 'warning; the compile still finished'
```
```text
cart.mamba:2:10  SyntaxError  === is JavaScript; MambaScript spells it is

  1 | total = 0
> 2 | if total === 0 then present total
    |          ^^^

  Every comparison in MambaScript is strict, so there is no separate === spelling: is (and the two-character ==) compile to ===.

  Fix: write a is b.

  See https://mambascript.org/docs/reference/errors#ms1124
1 warning; the compile still finished
```
