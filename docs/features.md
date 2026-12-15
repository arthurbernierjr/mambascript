# MambaScript 2.0: the 100 most distinctive features

Each **Explanation** introduces a language feature or programming technique. Each
**Demonstration** includes a complete program and its output. Save the program as `file.mamba`
in a CommonJS project with MambaScript 2.0.3 installed and run `mamba file.mamba`.
Both parsers compile these examples with strict type checking. Try `mamba --strict file.mamba`
and `mamba --strict --parser peg file.mamba`. The sample output uses Node.js on a system
with forward slashes in file paths.

The examples use orders, menus, guilds and players from the Super Coder course.
For the syntax rules and the JavaScript each form produces, see the
[language reference](reference.md).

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
present "lights are #{if lights then 'on' otherwise 'off'}"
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
Fancy tier (`?=` and `orElse` chains); the plain form is `cache = {} unless cache?`.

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
feature 17). The 2.0.2 release emits native powers, including `2n ** 3n`. Earlier 2.0 releases use `Math.pow` and require Number operands. A fraction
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

**Explanation.** Regex literals use JavaScript syntax (`/a+/g`). Your JavaScript engine must support
the flags you use. A heregex `///…///` ignores whitespace and `#` comments and interpolates
`#{…}`, so a long pattern can be laid out and annotated line by line; it compiles to a `RegExp`
built from the pieces. Reach for a heregex whenever a pattern needs a comment to be understood.
Fancy tier (heregex with interpolation); the plain form is
`make RegExp '^' + prefix + '-(\\d{4})-(\\d+)$', 'i'`.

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
Fancy tier (macros and embedded JavaScript); the plain form is ordinary MambaScript with a `# differs from JavaScript:` comment.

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
compiled by MambaScript 2.0.2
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
function's parameters and its return value. Unannotated names can have type `Any`, though the
checker can infer some types, such as the type of a blueprint instance. The compiler checks
these annotations and removes them before emitting JavaScript. Built-in types include
`Any`, `String`, `Int`, `Float`, `Number`, `Boolean`, `Null`, `Undefined`, `Void` and `BigInt`.

**Demonstration.**
```mamba
grab MambaScript from 'mambascript'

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
// Generated by MambaScript 2.0.2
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
grab MambaScript from 'mambascript'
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

**Explanation.** `blueprint Dog implements Named` asks the checker whether the blueprint defines
each required member of the struct. Leaving one out produces MS2008 ("Dog implements Named but does not
define name"). The checker counts constructor `@` parameters, assignments like `@x = …` in any
method, methods themselves and inherited members. An assignment inside a method only runs when
the method is called, so initialise fields in the constructor if every instance needs them.

**Demonstration.**
```mamba
grab MambaScript from 'mambascript'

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
grab MambaScript from 'mambascript'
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
every list member) to fit. When branches disagree the checker calls the value `Mixed`, so
`n :: Int = if c then 1 otherwise ''` is MS2001. A mixed list is not given that internal name: the
message calls it a list of mixed values and names the member types, and the fix is to make the
values agree or annotate the list `Any[]`. A list of objects that differ only in optional members
still fits.

**Demonstration.**
```mamba
grab MambaScript from 'mambascript'
firstError = (source) ->
  attempt
    MambaScript.cs2js source, typeCheck: 'error', filename: 'menu.mamba'
    'compiles'
  onFail e
    e.message.split('\n')[0]

present firstError "qty :: Int = if yes then 1 otherwise 'one'"
present firstError "prices :: Int[] = [1, 'two']"
present firstError 'labels :: Int[] = ("#" + n forEvery n in [1, 2, 3])'
loose :: Any[] = [1, 'two', nothing]
present loose
```
```text
menu.mamba:1:1  TypeError  qty is declared as Int, but this value is Mixed
menu.mamba:1:1  TypeError  prices is declared as Int[], but this value is a list of mixed values (Int, String)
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
grab MambaScript from 'mambascript'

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
parameters are `Any` for that call. The compiler erases the type arguments. Both parsers in
2.0.2 accept the one-line form `identity<T> :: T -> T = (x) -> x`. The example below separates
the type declaration from the function body so you can read each on its own.
Fancy tier (generics at call sites); the plain form leaves the type argument out (`identity 3`).

**Demonstration.**
```mamba
grab MambaScript from 'mambascript'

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
grab MambaScript from 'mambascript'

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

**Explanation.** A diagnostic like the one below starts with
`file:line:column  Kind  headline`. The code frame underlines the problem. The next lines
explain it, suggest a `Fix:` and link to a diagnostic code. The default parser recognises
JavaScript spellings such as `===`. The PEG parser can give a more general message instead.
`mamba --json` prints the same fields as JSON for editors. With the default `warn` mode a type
problem goes to the `warn` callback and the compile continues.

**Demonstration.**
```mamba
grab MambaScript from 'mambascript'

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

## Control flow

### 19. Everything is an expression

**Explanation.** `if`, `consider`, `attempt` and loops all produce values, so they can sit on the
right of `=`, be passed as arguments, or end a function (whose last expression is returned). An
`if` without an `otherwise` gives `missing` when the test fails, and a loop used as a value
collects its body into a list. The compiler turns statements into expressions only where a value
is actually used, so a plain `if` statement still compiles to a plain `if`.

**Demonstration.**
```mamba
order = {total: 42, paid: yes}

status = if order.paid then 'ready to cook' otherwise 'awaiting payment'
size = consider
  when order.total > 100 then 'large'
  when order.total > 20 then 'medium'
  otherwise 'small'
parsed = attempt JSON.parse '{"table": 4}' onFail then {table: 0}
doubled = forEvery n in [1, 2, 3]
  n * 2
present status, size, parsed.table, doubled
present (if no then 'never')
```
```text
ready to cook medium 4 [ 2, 4, 6 ]
undefined
```

### 20. `if`, `unless`, `otherwise` and postfix conditions

**Explanation.** `if c then a otherwise b` fits on one line; the block form indents the branches
and `otherwise` (or `else`) introduces the last one. `unless c` is `if not c`. Any statement can
take its condition after it (`present x if ready`), which reads well for guards. Quirk: a postfix
loop written after a one-line `if … then a otherwise b` attaches to the `otherwise` branch only, so
parenthesise the `if` or write a block loop.

**Demonstration.**
```mamba
stock = {ramen: 3, udon: 0}

forEvery dish in ['ramen', 'udon', 'soba']
  if stock[dish] > 0
    present "#{dish}: #{stock[dish]} left"
  otherwise if stock[dish] is 0
    present "#{dish}: sold out"
  otherwise
    present "#{dish}: not on the menu"

present 'restock udon' unless stock.udon > 0
present 'ramen is popular' if stock.ramen < 5
labels = ((if n > 1 then 'many' otherwise 'one') forEvery n in [1, 2])
present labels
```
```text
ramen: 3 left
udon: sold out
soba: not on the menu
restock udon
ramen is popular
[ 'one', 'many' ]
```

### 21. `consider`: a switch without fallthrough

**Explanation.** `consider value` with `when a, b then …` branches and an `otherwise` compiles to a
`switch` in which every branch ends on its own: there is no fallthrough and no `break` to forget.
One `when` may list several values. `consider` with no subject tests each `when` as a boolean,
which replaces an `if`/`otherwise if` ladder. Comparison is strict (`===`).
Fancy tier (`consider` without a subject, `when a, b then`); the plain form is an `if` / `otherwise if` / `otherwise` ladder.

**Demonstration.**
```mamba
describeRank = (rank) ->
  consider rank
    when 'S', 'A' then 'elite'
    when 'B' then 'veteran'
    otherwise 'recruit'

describeLevel = (level) ->
  consider
    when level >= 50 then 'guild master'
    when level >= 10 then 'adventurer'
    otherwise 'novice'

present describeRank('A'), describeRank('B'), describeRank('Z')
present describeLevel(60), describeLevel(12), describeLevel(1)
present describeRank 'a'                # strict and case-sensitive
```
```text
elite veteran recruit
guild master adventurer novice
recruit
```

### 22. `bail` inside `consider` leaves the `consider`

**Explanation.** Because `consider` compiles to a JavaScript `switch`, a `bail` (break) inside a
`when` leaves the `consider`. The surrounding loop continues with the next statement after
the `consider`. To stop that loop from inside a branch, label the loop and write
`bail label` (see the next feature), or set a flag and test it after the `consider`.

**Demonstration.**
```mamba
commands = ['move', 'quit', 'move', 'move']

steps = 0
forEvery command in commands
  consider command
    when 'move' then steps += 1
    when 'quit' then bail          # leaves only the consider
present 'without a label:', steps

steps = 0
reading: forEvery command in commands
  consider command
    when 'move' then steps += 1
    when 'quit' then bail reading  # leaves the loop
present 'with a label:', steps
```
```text
without a label: 3
with a label: 1
```

### 23. Labeled loops: `bail name` and `keepGoing name`

**Explanation.** Writing `name:` before a `forEvery`, `while`, `until` or `loop` on its own line
labels it, and `bail name` (break) or `keepGoing name` (continue) acts on that loop from inside a
nested one. Inside a loop the default parser reports MS1131 for an unknown label. A labeled loop
at the end of a function can be read as an object whose only member contains the loop.
Write the result you want on a separate line after the labeled loop.
Fancy tier; the plain form sets a `found` flag and tests it after the inner loop.

**Demonstration.**
```mamba
grid = [
  ['.', '.', '.']
  ['.', 'T', '.']
  ['.', '.', 'T']
]
findTreasure = (grid) ->
  found = nothing
  rows: forEvery row, r in grid
    forEvery cell, c in row
      keepGoing rows if r is 0         # skip the whole first row
      if cell is 'T'
        found = [r, c]
        bail rows
  found
present findTreasure grid
```
```text
[ 1, 1 ]
```

### 24. Ranges, `by`, and the `[1...n]` quirk

**Explanation.** `[a..b]` includes `b`, `[a...b]` stops before it, and `by step` sets the stride;
in a loop a range compiles to a counted `for`, not an array. Without `by`, a range whose bounds are
variables picks its direction at run time, so `[1...n]` with `n = 0` counts down and visits `1`
once. Writing `by 1` pins the direction, so the loop runs zero times. A nonzero step in the
wrong direction gives no iterations. Avoid `by 0` because the counter cannot advance.

**Demonstration.**
```mamba
present (n forEvery n in [1..5])
present (n forEvery n in [1...5])
present (n forEvery n in [0..10] by 5)
present (n forEvery n in [3..1])

n = 0
present 'no by:', (i forEvery i in [1...n])
present 'by 1:', (i forEvery i in [1...n] by 1)
present 'wrong sign:', (i forEvery i in [1..5] by -1)
present 'from the end:', (dish forEvery dish in ['ramen', 'udon', 'soba'] by -1)
```
```text
[ 1, 2, 3, 4, 5 ]
[ 1, 2, 3, 4 ]
[ 0, 5, 10 ]
[ 3, 2, 1 ]
no by: [ 1 ]
by 1: []
wrong sign: []
from the end: [ 'soba', 'udon', 'ramen' ]
```

### 25. `forEvery` over lists and objects

**Explanation.** `forEvery x in list` walks an array (`forEvery x, i in list` adds the index),
`forEvery key, value of object` walks keys like `for … in`, and `forEvery own key of object` skips
inherited keys. A `when` clause filters the iterations. `for` is a synonym of `forEvery`. Use `in`
for arrays and `of` for objects; walking any other iterable is `from` (feature 61).

**Demonstration.**
```mamba
guild = ['Ana', 'Ben', 'Cy', 'Dee']
forEvery member, i in guild when i % 2 is 0
  present "#{i}: #{member}"

base = {gold: 10}
loot = Object.create base
loot.gems = 3
loot.herbs = 7
forEvery key, amount of loot
  present 'of:', key, amount
forEvery own key, amount of loot
  present 'own:', key, amount
```
```text
0: Ana
2: Cy
of: gems 3
of: herbs 7
of: gold 10
own: gems 3
own: herbs 7
```

### 26. `while`, `until`, `loop` and `keepGoing`

**Explanation.** `while c` repeats while the test holds, `until c` while it does not, and `loop`
forever (it compiles to `while (true)`), leaving with `bail`. `keepGoing` (continue) skips to the
next iteration. Both `while` and `until` work after a statement (`x *= 2 until x > 100`). `break` and
`continue` remain available, but the words say what happens.

**Demonstration.**
```mamba
energy = 3
while energy > 0
  energy -= 1
present 'energy left:', energy

gold = 1
gold *= 2 until gold > 100
present 'gold:', gold

turn = 0
loop
  turn += 1
  keepGoing if turn % 2 is 0
  bail if turn > 5
  present 'odd turn', turn
```
```text
energy left: 0
gold: 128
odd turn 1
odd turn 3
odd turn 5
```

### 27. `attempt`, `onFail`, `regardless` and `panic 'x'`

**Explanation.** `attempt` / `onFail e` / `regardless` are `try` / `catch` / `finally`; `onFail`
may omit the name. A string literal after `panic`, including an interpolated one, becomes
`new Error(...)`. For example, `panic 'out of stock'` throws an `Error` with a stack. A variable
is thrown as is, even if it contains a string. `regardless` runs on both success and failure.
Its last line does not determine the value of the `attempt`.

**Demonstration.**
```mamba
placeOrder = (dish, stock) ->
  panic "#{dish} is out of stock" if stock[dish] is 0
  panic {code: 404} unless stock[dish]?
  "#{dish} ordered"

forEvery dish in ['ramen', 'udon', 'soba']
  attempt
    present placeOrder dish, {ramen: 2, udon: 0}
  onFail problem
    if problem areYouA Error
      present 'Error:', problem.message
    otherwise
      present 'code:', problem.code
  regardless
    present 'closing ticket for', dish
```
```text
ramen ordered
closing ticket for ramen
Error: udon is out of stock
closing ticket for udon
code: 404
closing ticket for soba
```

### 28. Word operators and chained comparisons

**Explanation.** `is`, `isnt` (or `aint`), `and` (or `also`), `or` and `not` are the comparison and
logic words; `is` is always strict (`===`) and there is no loose equality. `a < b < c` chains, and
compiles to `a < b and b < c` with `b` evaluated once. `x in list` tests array membership and
`object has 'key'` (or `'key' of object`) tests for a key. Compound assignment works with the words
too: `ready also= checked`.
Fancy tier (chained comparisons); the plain form is `10 <= level and level < 20`.

**Demonstration.**
```mamba
level = 12
present 10 <= level < 20
present level is 12, level isnt 12, level aint '12'
present not (level > 50) and (level > 1 or no)

role = 'healer'
present role in ['tank', 'healer', 'mage']
player = {name: 'Mia', guild: nothing}
present player has 'guild', 'title' of player
ready = yes
ready also= level > 20
present ready
```
```text
true
true false true
true
true
true false
false
```

## Arrays

### 29. Comprehensions

**Explanation.** A loop in parentheses used as a value collects its body into a new list:
`(dish.name forEvery dish in menu when dish.vegan)` is a map and a filter in one sentence. It also works over
ranges and iterables with `from`. For object key/value pairs, use an explicit `forEvery own`
block; the postfix key/value form is not supported with the native spelling.
Two `forEvery` loops nest: `([r, c] forEvery c in cols forEvery r in rows)` gives a list of lists. Use a comprehension
when it reads as one sentence; when the body grows past a line, write a block loop.
Fancy tier beyond the simple form (nested and object comprehensions); the plain form is a `forEvery` loop that pushes onto a list.

**Demonstration.**
```mamba
menu = [
  {name: 'ramen', price: 9, vegan: no}
  {name: 'tofu bowl', price: 7, vegan: yes}
  {name: 'salad', price: 5, vegan: yes}
]
present (dish.name forEvery dish in menu when dish.vegan)
present (dish.price * 2 forEvery dish in menu)
stock = {ramen: 0, tofu: 4, salad: 2}
available = []
forEvery own name, count of stock when count > 0
  available.push name
present available
present ("#{row}#{seat}" forEvery seat in [1..2] forEvery row in ['A', 'B'])
```
```text
[ 'tofu bowl', 'salad' ]
[ 18, 14, 10 ]
[ 'tofu', 'salad' ]
[ [ 'A1', 'A2' ], [ 'B1', 'B2' ] ]
```

### 30. Slices: `list[1..3]`, `list[-2..]`, `text[0...4]`

**Explanation.** Ranges inside brackets slice: `[a..b]` includes `b`, `[a...b]` excludes it,
`[a..]` runs to the end and negative numbers count from the end. Strings slice the same way. A
slice is always a copy (`list[..]` clones), so the original is never touched. Quirk: assigning to
a slice (`list[1..2] = x`) is not supported (MS1105); replace a stretch with
`list.splice 1, 2, x...`.
Fancy tier (ranges as slices); the plain form is `queue.slice 1, 4`.

**Demonstration.**
```mamba
queue = ['Ana', 'Ben', 'Cy', 'Dee', 'Eve']
present queue[1..3]
present queue[1...3]
present queue[3..]
present queue[-2..]
copy = queue[..]
copy.push 'Fay'
present queue.length, copy.length
present 'MambaScript'[0...5]
queue.splice 1, 2, 'Bo', 'Cass'
present queue
```
```text
[ 'Ben', 'Cy', 'Dee' ]
[ 'Ben', 'Cy' ]
[ 'Dee', 'Eve' ]
[ 'Dee', 'Eve' ]
5 6
Mamba
[ 'Ana', 'Bo', 'Cass', 'Dee', 'Eve' ]
```

### 31. Spread with dots after: `f args...`, `[a..., b...]`

**Explanation.** Spreading is written with the dots after the value: `f args...` in a call,
`[first..., second...]` in a list. A spread value may be any iterable or array-like (an array, a
string, a `Set`, a `Map`'s `values()`, a generator, `arguments`), because it compiles to
`Array.from(value)`. That makes spreading a `Set` (`[dishes...]`) the shortest way to remove duplicates.

**Demonstration.**
```mamba
starters = ['edamame', 'gyoza']
mains = ['ramen', 'udon']
present [starters..., mains..., 'mochi']

scores = [12, 40, 7]
present Math.max scores...
dishes = make Set ['ramen', 'udon', 'ramen']
present [dishes...]
present ['taco'...]

prices = make Map [['ramen', 9], ['udon', 8]]
present [prices.values()...]
countdown = -> yield n forEvery n in [3..1]; return
present [countdown()...]
```
```text
[ 'edamame', 'gyoza', 'ramen', 'udon', 'mochi' ]
40
[ 'ramen', 'udon' ]
[ 't', 'a', 'c', 'o' ]
[ 9, 8 ]
[ 3, 2, 1 ]
```

### 32. Array destructuring with rest, swaps and skipped places

**Explanation.** `[a, b] = list` takes a list apart, `[first, rest...] = list` collects the rest,
and the rest may sit in the middle: `[head, middle..., last]`. `[a, b] = [b, a]` swaps two
variables. There are no holes (`[a, , b]` is an error): name the place you skip, for example
`unusedItem`. Reserve `_` for the standard library in every program. Binding it in a pattern,
parameter or loop can suppress automatic library loading elsewhere in the file.

**Demonstration.**
```mamba
podium = ['Ana', 'Ben', 'Cy', 'Dee', 'Eve']
[gold, silver, others...] = podium
present gold, silver, others
[first, middle..., last] = podium
present first, middle.length, last
[winner, skip, third] = podium
present winner, third

left = 'sword'
right = 'shield'
[left, right] = [right, left]
present left, right
```
```text
Ana Ben [ 'Cy', 'Dee', 'Eve' ]
Ana 3 Eve
Ana Cy
shield sword
```

### 33. Defaults in array patterns and loop variables

**Explanation.** A pattern member may carry a default: `[name, qty = 1] = order`. The default
applies when the value is `nothing` or `missing` (the same rule as parameter defaults), so a `null`
in the data is replaced too, unlike JavaScript, where only `undefined` triggers a default.
Defaults work in loop variables as well, which makes uneven rows easy to walk.

**Demonstration.**
```mamba
orders = [
  ['ramen', 2, 'no egg']
  ['udon']
  ['soba', nothing, nothing]
]
forEvery [dish, qty = 1, note = 'none'] in orders
  present "#{qty} x #{dish} (#{note})"

[size = 'regular', spice = 'mild'] = [nothing]
present size, spice
```
```text
2 x ramen (no egg)
1 x udon (none)
1 x soba (none)
regular mild
```

### 34. Leading-dot chains

**Explanation.** A line that starts with `.` continues the expression above, so a pipeline can be
laid out one step per line. In 2.0.0 and 2.0.1, wrap the callback in parentheses
as in `.map((x) -> x * 2)`. In the 2.0.2 release, the next indented dot
continues the chain even after a bare callback.

These native array methods demonstrate continuation syntax; ordinary collection transformations
prefer the bundled helpers shown in feature 78.

**Demonstration.**
```mamba
orders = [
  {dish: 'ramen', qty: 2, price: 9}
  {dish: 'udon', qty: 1, price: 8}
  {dish: 'mochi', qty: 3, price: 2}
]
receipt = orders
  .filter((order) -> order.price > 5)
  .map((order) -> "#{order.qty} x #{order.dish}")
  .join(', ')
present receipt

total = orders
  .map((order) -> order.qty * order.price)
  .reduce(((sum, cost) -> sum + cost), 0)
present total
```
```text
2 x ramen, 1 x udon
32
```

### 35. A function that ends in a loop returns a list

**Explanation.** The last expression of a function is its value, and a loop is an expression, so a
function whose last statement is a loop returns the list of the loop body's values. That is handy
(`squares` below needs no accumulator) and occasionally surprising: a function meant
only for its effects quietly builds a list. End such a function with a bare `return` (or a result
line) when the collected list is not wanted; it also saves the work of building it.

**Demonstration.**
```mamba
squares = (n) ->
  forEvery i in [1..n]
    i * i

announce = (names) ->
  forEvery name in names
    present "welcome, #{name}"

announceQuietly = (names) ->
  forEvery name in names
    present "hello, #{name}"
  return

present squares 4
present announce ['Ana', 'Ben']
present announceQuietly ['Cy']
```
```text
[ 1, 4, 9, 16 ]
welcome, Ana
welcome, Ben
[ undefined, undefined ]
hello, Cy
undefined
```

### 36. Grids: lists of lists

**Explanation.** Nested lists are written one row per line with no commas between the rows, and
nested comprehensions build or transform them: the inner loop of `(f(cell) forEvery cell in row)` sits
inside the outer `forEvery row in grid`. Indexing is ordinary (`grid[r][c]`), and `forEvery row, r in
grid` gives both the row and its number. This is the shape of every board, map and seating chart in
the course.
Fancy tier (nested comprehensions); the plain form is two nested `forEvery` loops pushing rows.

**Demonstration.**
```mamba
seating = [
  ['Ana', 'Ben', nothing]
  [nothing, 'Cy', 'Dee']
]
taken = ((if seat? then 'X' otherwise '.') forEvery seat in row forEvery row in seating)
forEvery row in taken
  present row.join ' '

transpose = (grid) -> ((row[c] forEvery row in grid) forEvery c in [0...grid[0].length])
present transpose [[1, 2, 3], [4, 5, 6]]
present seating[1][2]
```
```text
X X .
. X X
[ [ 1, 4 ], [ 2, 5 ], [ 3, 6 ] ]
Dee
```

## Objects

### 37. Implicit objects, shorthand and braceless calls

**Explanation.** An object can be written without braces, one `key: value` per indented line, like
YAML; nested objects simply indent further. `{name, level}` is shorthand for
`{name: name, level: level}`. A call whose last argument is an object can drop both the
parentheses and the braces (`register name: 'Mia', level: 3`), and an implicit object may continue
on the indented lines below a call. Quirk: an implicit object runs to the end of its line, so when
the object is not the last argument, give it braces (`f {a: 1}, next`).

**Demonstration.**
```mamba
register = (player) -> "#{player.name} joins at level #{player.level}"
present register name: 'Mia', level: 3

name = 'Ben'
level = 7
present register {name, level}

guild =
  name: 'Night Owls'
  leader:
    name: 'Cy'
    class: 'mage'
  members: 12
present guild.leader.class, guild.members
```
```text
Mia joins at level 3
Ben joins at level 7
mage 12
```

### 38. Object spread: `{defaults..., options..., key: value}`

**Explanation.** `expression...` inside an object literal copies that object's own enumerable keys
in place, in source order, shallowly, with later keys winning; it compiles to `Object.assign({}, …)`.
Spreading `nothing` or `missing` adds nothing, so optional overrides need no guard. Objects written
in place and parenthesised expressions spread too (`{{a: 1}..., b: 2}`). The dots go after the
expression; `{...a}` is MS1128 with a hint.

**Demonstration.**
```mamba
defaults = {spice: 'mild', size: 'regular', drink: 'tea'}
order = {size: 'large'}
noOverrides = nothing

ticket = {defaults..., order..., noOverrides..., table: 4}
present ticket
present defaults.size
present {{extraEgg: yes}..., ticket...}
```
```text
{ spice: 'mild', size: 'large', drink: 'tea', table: 4 }
regular
{
  extraEgg: true,
  spice: 'mild',
  size: 'large',
  drink: 'tea',
  table: 4
}
```

### 39. Object rest: `{id, password, safe...} = user`

**Explanation.** A `rest...` member in an object pattern copies the remaining own enumerable
string keys and their values into a new object. Here the program takes the password field out
of the copy and leaves the original intact. A pattern can have only one rest member (MS1302).
Object rest works in parameter lists too.

**Demonstration.**
```mamba
account =
  id: 42
  name: 'Mia'
  password: '[redacted]'
  gold: 120

{password, publicView...} = account
present publicView
present account.password?

describe = ({name, details...}) -> "#{name}: #{Object.keys(details).join ', '}"
present describe account
```
```text
{ id: 42, name: 'Mia', gold: 120 }
true
Mia: id, password, gold
```

### 40. Nested destructuring with renames and defaults

**Explanation.** Object patterns nest (`{address: {city}} = person`), rename (`{name: who}`), and
take defaults (`{level = 1}`), which apply when the value is `nothing` or `missing` and may use
names bound earlier in the same pattern. Patterns work everywhere a name is bound: assignments,
parameters, loop variables and the `onFail` of an `attempt`. Quirk: a default only belongs where a
value is taken apart; `x = {a = 1}` is MS1301.

**Demonstration.**
```mamba
player =
  name: 'Mia'
  stats: {hp: 30, mp: nothing}
  home: {city: 'Riverton'}

{name: hero, stats: {hp, mp = 0}, home: {city, region = city}} = player
present hero, hp, mp, city, region

greet = ({name, greeting = 'Welcome'}) -> "#{greeting}, #{name}"
present greet player

attempt
  panic {code: 403}
onFail {code, reason = 'unknown'}
  present code, reason
```
```text
Mia 30 0 Riverton Riverton
Welcome, Mia
403 unknown
```

### 41. Computed keys: `{[expr]: value}`

**Explanation.** A key in square brackets is computed: `{[key]: 10, ["#{key}Max"]: 100}`. Members
keep their source order and each key expression runs once. In a pattern, `{[key]: current} = stats`
reads `stats[key]`. Braces are required around an object with a computed key (MS1129 otherwise),
because a bare `[key]: value` would read as a list.
Fancy tier; the plain form is `player = {name: 'Mia'}` followed by `player[stat] = 12`.

**Demonstration.**
```mamba
stat = 'strength'
bonus = 5
player = {name: 'Mia', [stat]: 12, ["#{stat}Max"]: 20}
present player

{[stat]: current} = player
present current + bonus

tally = (votes) ->
  result = {}
  result = {result..., [vote]: (result[vote] ? 0) + 1} forEvery vote in votes
  result
present tally ['ramen', 'udon', 'ramen']
```
```text
{ name: 'Mia', strength: 12, strengthMax: 20 }
17
{ ramen: 2, udon: 1 }
```

### 42. Soaks: `a?.b`, `a?[i]`, `f?()`

**Explanation.** A `?` before an access soaks: if the value on its left is `nothing` or `missing`,
the whole chain gives `missing` instead of throwing. It works on property access (`a?.b`), index
access (`a?[i]`) and calls (`f?()` calls `f` only if it is a function). On an undeclared name
it adds a `typeof` guard. Use it at the edges of a program where data may be partial; inside your
own code a missing value is usually a bug worth seeing.
Fancy tier (soak chains); the plain form is `if player.guild? then player.guild.name`.

**Demonstration.**
```mamba
players = [
  {name: 'Mia', guild: {name: 'Night Owls', banner: ['owl', 'moon']}}
  {name: 'Ben', guild: nothing, onLogin: -> 'Ben logs in'}
]
forEvery player in players
  present player.name, player.guild?.name, player.guild?.banner?[1]
  present player.onLogin?() ? 'no login hook'
present settings?.theme
```
```text
Mia Night Owls moon
no login hook
Ben undefined undefined
Ben logs in
undefined
```

### 43. `has`, `of`, `thanos` and own keys

**Explanation.** `object has 'key'` (or `'key' of object`) is JavaScript's `'key' in object`: it
sees inherited keys too. `thanos object.key` deletes a member (it compiles to `delete`) and gives
`yes` on success. For a guard that ignores the prototype chain, use `Object.hasOwn object, 'key'`
or walk with `forEvery own`. Quirk: `in` is not the key test; `x in list` is array membership.

**Demonstration.**
```mamba
base = {currency: 'gold'}
wallet = Object.create base
wallet.coins = 10
wallet.gems = 2

present wallet has 'coins', wallet has 'currency', 'gems' of wallet
present Object.hasOwn wallet, 'currency'
present thanos wallet.gems
present wallet has 'gems', Object.keys wallet
present 'coins' in Object.keys(wallet)
```
```text
true true true
false
true
false [ 'coins' ]
true
```

### 44. Grouping with `?=` on members

**Explanation.** `target[key] ?= value` assigns only when the member is absent, which turns the
"create the bucket if needed, then add" step of grouping and counting into one line. Because it
tests for `nothing`/`missing` rather than truthiness, a count of `0` or an empty list is kept.
`or=` would also work for lists, but it would wipe a stored `0`.

**Demonstration.**
```mamba
orders = [
  {table: 4, dish: 'ramen'}
  {table: 2, dish: 'udon'}
  {table: 4, dish: 'mochi'}
]
byTable = {}
forEvery order in orders
  byTable[order.table] ?= []
  byTable[order.table].push order.dish
present byTable

counts = {ramen: 0}
counts.ramen ?= 99
counts.udon ?= 0
present counts
```
```text
{ '2': [ 'udon' ], '4': [ 'ramen', 'mochi' ] }
{ ramen: 0, udon: 0 }
```

## Blueprints

### 45. `blueprint` with `@` parameters

**Explanation.** `blueprint Name` declares a class (`class` is a synonym). Inside it, `@x` means
`this.x`, and a constructor parameter written `@name` assigns itself to `this.name`, so most
constructors have an empty body. Methods are `name: (args) -> body` lines, and their last
expression is returned. A blueprint compiles to an ES5 constructor function with prototype methods,
which is why some ES2015 class features are missing (features 52 and 53).

**Demonstration.**
```mamba
blueprint Player
  constructor: (@name, @level = 1) ->
    @inventory = []

  pickUp: (item) ->
    @inventory.push item
    @

  describe: -> "#{@name} (level #{@level}) carries #{@inventory.join(', ') or 'nothing'}"

mia = make Player 'Mia', 5
mia.pickUp('sword').pickUp('potion')
present mia.describe()
present (make Player 'Ben').describe()
```
```text
Mia (level 5) carries sword, potion
Ben (level 1) carries nothing
```

### 46. `inheritsFrom` and `super`

**Explanation.** `blueprint Hero inheritsFrom Player` extends another blueprint. In the
constructor, `super args` calls the parent constructor; in a method, `super()` calls the parent's
method of the same name (a bare `super` passes the current arguments along). A child that does not
define a constructor gets the parent's. Inherited methods can be overridden and extended, and
`@` refers to the instance when you call a method on it.

**Demonstration.**
```mamba
blueprint Player
  constructor: (@name) ->
  greet: -> "I am #{@name}"
  power: -> 10

blueprint Mage inheritsFrom Player
  constructor: (name, @element) ->
    super name
  greet: -> "#{super()}, master of #{@element}"
  power: -> super * 3

blueprint Squire inheritsFrom Player

present (make Mage 'Cy', 'fire').greet()
present (make Mage 'Cy', 'fire').power()
present (make Squire 'Dee').greet()
```
```text
I am Cy, master of fire
30
I am Dee
```

### 47. Static members: `@name:` and `@count = 0`

**Explanation.** Inside a blueprint body, a member written with `@` belongs to the blueprint
itself, not to instances: `@create: ->` is a static method and `@count = 0` a static property.
Inside a static method `@` is the blueprint, so `make this args` builds an instance of whichever
blueprint the method was called on, which subclasses inherit. Quirk: `inheritsFrom` copies the
parent's static properties onto the child when it is declared, so each keeps its own count from
then on. Use static methods for named constructors and registries.
Fancy tier (executable blueprint bodies and `@` statics); the plain form is `Ticket.issued = 0` after the blueprint.

**Demonstration.**
```mamba
blueprint Ticket
  @issued = 0
  @forTable: (table) ->
    @issued += 1
    make @ "T#{@issued}", table
  constructor: (@id, @table) ->

blueprint RushTicket inheritsFrom Ticket

first = Ticket.forTable 4
second = RushTicket.forTable 2
present first.id, first.table
present second.id, second areYouA RushTicket
present Ticket.issued, RushTicket.issued
```
```text
T1 4
T1 true
1 1
```

### 48. Bound methods with `=>`

**Explanation.** A method written with `=>` instead of `->` is bound to its instance when the
instance is made, so it keeps `@` when passed around as a callback (an event handler, a
`setTimeout`, `list.map`). A detached `->` method loses its receiver. In this CommonJS example,
`loose()` uses the global object and returns `NaN`. In an ES module the same call throws because
`this` is undefined. Each instance gets its own copy of every bound method.

**Demonstration.**
```mamba
blueprint Counter
  constructor: (@label) -> @clicks = 0
  bound: => @clicks += 1
  plain: -> @clicks += 1

counter = make Counter 'orders'
handlers = [counter.bound, counter.bound]
handler() forEvery handler in handlers
present counter.clicks

loose = counter.plain
present 'a detached plain method sees no instance:', loose(), counter.clicks
```
```text
2
a detached plain method sees no instance: NaN 2
```

### 49. `make` and `areYouA`

**Explanation.** `make Blueprint args` is `new Blueprint(args)`, with the same implicit-call rules
as any call, and `value areYouA Blueprint` is `instanceof`. Write `(make Store).snapshot()` to call
a method on a fresh instance. Both parsers in 2.0.2 also accept `make(Store).snapshot()` and
emit `new Store().snapshot()`. The placement of the parentheses matters because
`make Store.load()` treats `Store.load` as the constructor. You can also use `new`.

**Demonstration.**
```mamba
blueprint Menu
  constructor: (@dishes = ['ramen']) ->
  count: -> @dishes.length

blueprint KidsMenu inheritsFrom Menu

present (make Menu).count()
present (make Menu ['udon', 'soba']).count()
kids = make KidsMenu
present kids areYouA KidsMenu, kids areYouA Menu, kids areYouA Array
present not (kids areYouA Array)
present (make Menu).count()
```
```text
1
2
true true false
true
1
```

### 50. Custom errors: `inheritsFrom Error`

**Explanation.** A blueprint can extend `Error`, and `panic make OrderError …` throws an instance
that `onFail` can test with `areYouA`. Quirk: because a blueprint compiles to an ES5 constructor,
`super message` calls `Error` without letting it fill in `this`, so the message is empty: assign
`@message` (and `@name`) yourself. The checker treats a blueprint extending something it cannot see,
such as `Error`, as open, so extra members are never flagged.

**Demonstration.**
```mamba
blueprint OrderError inheritsFrom Error
  constructor: (message, @table) ->
    super message
    @message = message
    @name = 'OrderError'

serve = (table) ->
  panic make OrderError 'the soup is cold', table if table is 4
  "served table #{table}"

forEvery table in [2, 4]
  attempt
    present serve table
  onFail problem
    present problem areYouA OrderError, problem areYouA Error
    present "#{problem.name}: #{problem.message} (table #{problem.table})"
```
```text
served table 2
true true
OrderError: the soup is cold (table 4)
```

### 51. Typed `@` parameters and `implements`

**Explanation.** Constructor parameters that assign themselves can carry types and defaults at the
same time: `constructor: (@name :: String, @level :: Int = 1) ->`. Typed constructor parameters
give `make` its argument types, an instance carries the constructor's `@` members for the checker
(so `{name, level} = player` type-checks), and `implements` ties the blueprint to a struct. As
with all annotations, nothing of this reaches the JavaScript.

**Demonstration.**
```mamba
struct Member
  name :: String
  level :: Int

blueprint Recruit implements Member
  constructor: (@name :: String, @level :: Int = 1) ->
  promote: :: Int -> @level += 1

roster :: Member[] = [(make Recruit 'Ana'), (make Recruit 'Ben', 4)]
roster[0].promote()
forEvery member in roster
  {name, level} = member
  present "#{name} is level #{level}"
```
```text
Ana is level 2
Ben is level 4
```

### 52. `{@state..., key: value}`: spreading `this`

**Explanation.** Object spread accepts `@` members, so `{@state..., done: yes}` copies the
instance's `state` into a new object with one change. That is the immutable-update idiom of React
reducers and stores, written in a blueprint method. The copy is shallow: nested objects are shared
until they are spread too.

**Demonstration.**
```mamba
blueprint OrderStore
  constructor: ->
    @state = {items: [], paid: no, table: 4}
    @history = []

  update: (changes) ->
    @history.push @state
    @state = {@state..., changes...}

store = make OrderStore
store.update items: ['ramen']
store.update paid: yes
present store.state
present store.history.length, store.history[0].paid
```
```text
{ items: [ 'ramen' ], paid: true, table: 4 }
2 false
```

### 53. Prototype patching with `::`, and no getters or private fields

**Explanation.** `Blueprint::name` is `Blueprint.prototype.name`, so `Menu::discount = ->` adds a
method after the blueprint is declared (the checker counts it as a member), and `String::shout`
extends a built-in. Blueprints have no `get x()` accessors, no `#private` fields and no
`static x = 1` class fields: use `_private` properties by convention, a method, `@x = 1` in the
body, or `Object.defineProperty` on `Blueprint.prototype` when a getter is truly needed.
Fancy tier (`::` prototype patching); the plain form is a method inside the blueprint body.

**Demonstration.**
```mamba
blueprint Menu
  constructor: (@_prices = {ramen: 9, udon: 8}) ->

Menu::cheapest = -> Math.min Object.values(@_prices)...
Object.defineProperty Menu.prototype, 'size', get: -> Object.keys(@_prices).length

menu = make Menu
present menu.cheapest(), menu.size

String::shout = -> "#{@toUpperCase()}!"
present 'order up'.shout()
thanos String::shout
present typeof 'x'.shout
```
```text
8 2
ORDER UP!
undefined
```

## Functions

### 54. `->`, implicit returns and calls without parentheses

**Explanation.** `(a, b) -> body` is a function and `-> body` one with no parameters; the last
expression is returned, so `return` is only needed to leave early. Calls may drop their
parentheses (`present 'hi', 42`), and an implicit call runs to the end of the line, so
`present double 4` is `present(double(4))`. `present` and `complain` are ordinary values
(`console.log` and `console.warn`), so they can be passed as callbacks; remember that `forEach`
passes the index and the list as well, and `present` prints them all.

**Demonstration.**
```mamba
double = (n) -> n * 2
greet = -> 'order up!'
priceWithTip = (price, rate) ->
  return 0 if price <= 0
  price + price * rate

present double 4
present greet()
present priceWithTip(20, 0.15), priceWithTip -5, 0.1
['ramen', 'udon'].forEach (dish) -> present "one #{dish}"
['mochi'].forEach present
```
```text
8
order up!
23 0
one ramen
one udon
mochi 0 [ 'mochi' ]
```

### 55. Default parameters and rest parameters

**Explanation.** `(qty = 1) ->` gives a default that applies when the argument is `nothing` or
`missing`, so callers can pass `nothing` to mean "use the default" (in JavaScript only `undefined`
does). `(first, rest...) ->` collects the remaining arguments into a list, and the rest may sit in
the middle: `(first, middle..., last) ->`. Defaults can use earlier parameters.

**Demonstration.**
```mamba
order = (dish, qty = 1, note = "#{qty} x #{dish}") -> note
present order 'ramen'
present order 'udon', nothing
present order 'soba', 3
present order 'mochi', 2, 'for the table'

podium = (gold, others..., last) -> "#{gold} won, #{last} came last, #{others.length} between"
present podium 'Ana', 'Ben', 'Cy', 'Dee'
total = (prices...) -> prices.reduce ((sum, p) -> sum + p), 0
present total(), total 4, 5, 6
```
```text
1 x ramen
1 x udon
3 x soba
for the table
Ana won, Dee came last, 2 between
0 15
```

### 56. `=>` keeps `this`, and `arguments` inside it

**Explanation.** `=>` makes a function that keeps the `@` of the place it was written, which is
what callbacks inside methods need. Quirk: it compiles to an ordinary function with `this`
captured, not to a JavaScript arrow, so `arguments` inside `=>` is the bound function's own
arguments, not the enclosing function's. When you want "all the arguments", say so with a rest
parameter: `(args...) ->`.

**Demonstration.**
```mamba
blueprint Kitchen
  constructor: (@chef) ->
  cookAll: (dishes) ->
    dishes.map (dish) => "#{@chef} cooks #{dish}"
  countArguments: ->
    inner = => arguments.length
    inner 'a', 'b'

kitchen = make Kitchen 'Mia'
present kitchen.cookAll ['ramen', 'udon']
present kitchen.countArguments()       # 2: inner's own arguments
countAll = (args...) -> args.length
present countAll 'a', 'b', 'c'
```
```text
[ 'Mia cooks ramen', 'Mia cooks udon' ]
2
3
```

### 57. `do (x) ->`: one variable per iteration

**Explanation.** Variables are function scoped, so every closure created in a loop shares the one
loop variable and sees its last value. `do (x) -> …` calls a function immediately with `x` as its
argument, giving each iteration its own copy. Reach for `do` whenever a loop creates callbacks
that run later (timers, event handlers, promises); `forEvery … in list` with `.forEach` or `.map`
avoids the problem too.
Fancy tier (`do` and IIFE idioms); the plain form is
`[1, 2, 3].forEach (table) -> captured.push -> "table #{table}"`.

**Demonstration.**
```mamba
shared = []
forEvery table in [1, 2, 3]
  shared.push -> "table #{table}"
present (callback() forEvery callback in shared)

captured = []
forEvery table in [1, 2, 3]
  do (table) ->
    captured.push -> "table #{table}"
present (callback() forEvery callback in captured)

total = do (base = 10, tip = 2) -> base + tip
present total
```
```text
[ 'table 3', 'table 3', 'table 3' ]
[ 'table 1', 'table 2', 'table 3' ]
12
```

### 58. Tagged templates: `tag"text #{value}"`

**Explanation.** A string written directly after a value, with no space, is a tagged template: the
value is called with the list of string pieces followed by the interpolated values, and `#{…}`
becomes `${…}` in the output. Heredocs work too (`sql"""…"""`). With a space, `tag "…"` is an
ordinary call with one string. Backticks are embedded JavaScript, so
`` tag`…` `` is MS1132. Use tags for escaping, translation and query builders.
Fancy tier; the plain form is an ordinary call, `shout ['', ' bowls of ', ', please'], qty, dish`.

**Demonstration.**
```mamba
shout = (pieces, values...) ->
  out = pieces[0]
  forEvery value, i in values
    out += String(value).toUpperCase() + pieces[i + 1]
  out

dish = 'ramen'
qty = 2
present shout"#{qty} bowls of #{dish}, please"

escape = (pieces, values...) ->
  safe = (String(v).replace(/</g, '&lt;') forEvery v in values)
  pieces.reduce (html, piece, i) -> html + safe[i - 1] + piece
present escape"<p>#{'<b>chef</b>'} says hi to #{dish}</p>"
```
```text
2 bowls of RAMEN, please
<p>&lt;b>chef&lt;/b> says hi to ramen</p>
```

### 59. `waitForIt`: async without the keyword

**Explanation.** `waitForIt promise` is `await`, and any function whose own body contains
`waitForIt` (or `waitForAll`) is emitted as `async` automatically; nested functions are judged on
their own. It has the precedence of a unary operator, so `(waitForIt fetchUser()).name` reads the
name of the result. A `waitForIt` at the top level wraps the program in an async function (or is a
top-level `await` in an ES module). `waitForIt` in a blueprint constructor is an error.

**Demonstration.**
```mamba
delay = (ms, value) -> make Promise (resolve) -> setTimeout (-> resolve value), ms

cook = (dish) ->
  present "start #{dish}"
  plate = waitForIt delay 10, "#{dish} plated"
  present plate
  plate.length

present cook('ramen') areYouA Promise
size = waitForIt cook 'udon'
present 'plate name length:', size
present (waitForIt delay(5, {table: 4})).table
```
```text
start ramen
true
start udon
ramen plated
udon plated
plate name length: 11
4
```

### 60. `waitForAll` and async errors

**Explanation.** `waitForAll list` is `await Promise.all(list)`: start every task first, then wait
for all of them, so they run concurrently. A rejected promise throws at the `waitForIt` or
`waitForAll` that waits for it, so ordinary `attempt` / `onFail` handles async failures, and a
`panic` inside an async function becomes a rejection.

**Demonstration.**
```mamba
delay = (ms, value) -> make Promise (resolve) -> setTimeout (-> resolve value), ms
started = []
cook = (dish, ms) ->
  panic "no #{dish} today" if dish is 'eel'
  started.push dish
  waitForIt delay ms, "#{dish} ready"

pending = [cook('ramen', 30), cook('udon', 30), cook('soba', 30)]
present 'started:', started.join ', '
present waitForAll pending

attempt
  waitForAll [cook('ramen', 5), cook('eel', 5)]
onFail problem
  present 'failed:', problem.message
```
```text
started: ramen, udon, soba
[ 'ramen ready', 'udon ready', 'soba ready' ]
failed: no eel today
```

### 61. Generators: `yield`, `yield from` and `forEvery … from`

**Explanation.** A function that contains `yield` is a generator: calling it returns an iterator
that pauses at each `yield`. `yield from other` delegates to another iterable, `received = yield x`
takes the value passed to `next`, and `forEvery x from iterable` walks any iterable (generators,
strings, `Map`, `Set`). Quirk: a loop at the end of a generator still collects its values, so end
the generator with a bare `return` when it should not have a final value.
Fancy tier (`yield` as an expression); the plain form keeps the running total in a blueprint with an `add` method.

**Demonstration.**
```mamba
courses = ->
  yield 'soup'
  yield from ['ramen', 'tempura']
  yield 'mochi'
  return

forEvery course from courses()
  present 'serve', course
present [courses()...].length

tally = ->
  total = 0
  loop
    total += yield total
counter = tally()
counter.next()
counter.next 5
present counter.next(10).value
```
```text
serve soup
serve ramen
serve tempura
serve mochi
4
15
```

### 62. Async generators and `forEvery waitForIt … from`

**Explanation.** A function that uses both `waitForIt` and `yield` is an async generator, and
`forEvery waitForIt x from source` is JavaScript's `for await`: it waits for each value of an async
iterable (a stream, a paginated API, an async generator) in turn. The loop itself makes its
function async, so the consumer needs no extra marking.

**Demonstration.**
```mamba
delay = (ms, value) -> make Promise (resolve) -> setTimeout (-> resolve value), ms

ticketsFromKitchen = (count) ->
  forEvery n in [1..count]
    yield waitForIt delay 5, "ticket #{n}"
  return

serveAll = ->
  served = []
  forEvery waitForIt ticket from ticketsFromKitchen 3
    present 'serving', ticket
    served.push ticket
  served.length

present 'served', waitForIt serveAll()
```
```text
serving ticket 1
serving ticket 2
serving ticket 3
served 3
```

## OOP

### 63. Polymorphism: one message, many blueprints

**Explanation.** Different blueprints can answer the same method name in their own way, and code
that calls the method does not need to know which blueprint it holds. With `inheritsFrom` the
shared behaviour lives in the parent and each child overrides only what differs, calling `super()`
to extend rather than replace. Prefer this over a `consider` on a `type` field whenever new kinds
are likely to be added.

**Demonstration.**
```mamba
blueprint Dish
  constructor: (@name, @base) ->
  price: -> @base
  label: -> "#{@name}: $#{@price().toFixed 2}"

blueprint Special inheritsFrom Dish
  price: -> super() * 0.8

blueprint Combo inheritsFrom Dish
  constructor: (name, parts...) ->
    super name, 0
    @parts = parts
  price: -> @parts.reduce ((sum, part) -> sum + part.price()), 1

ramen = make Dish 'ramen', 9
order = [ramen, (make Special 'udon', 10), (make Combo 'lunch set', ramen, make Dish 'tea', 2)]
present dish.label() forEvery dish in order
```
```text
ramen: $9.00
udon: $8.00
lunch set: $12.00
```

### 64. Abstract methods with `panic`

**Explanation.** MambaScript has no `abstract` keyword; a parent blueprint declares the methods its
children must supply by giving them a body that panics. `panic 'text'` throws a real `Error`, and
an interpolated message can name the blueprint that forgot (`@constructor.name`). The template
method pattern follows naturally: the parent's method calls the abstract step, and each child
fills it in. For a compile-time guarantee instead, use a `struct` with `implements` (feature 12).

**Demonstration.**
```mamba
blueprint Shape
  area: -> panic "#{@constructor.name} must define area"
  describe: -> "#{@constructor.name} with area #{@area().toFixed 1}"

blueprint Circle inheritsFrom Shape
  constructor: (@r) ->
  area: -> Math.PI * @r * @r

blueprint Blob inheritsFrom Shape

present (make Circle 2).describe()
attempt
  present (make Blob).describe()
onFail problem
  present problem.message
```
```text
Circle with area 12.6
Blob must define area
```

### 65. Mixins as blueprint factories

**Explanation.** A blueprint inherits from one parent, but a function that takes a parent and
returns a new blueprint inheriting from it is a mixin: `blueprint Player inheritsFrom Serializable
Greets Character` stacks two of them on a base, and `super` still reaches through the chain. This
works because the parent of `inheritsFrom` is any expression. It also suits the type checker: a
blueprint whose parent the checker cannot see stays open, whereas methods copied in with
`_.extend Player.prototype, Greets` are invisible to it, so `--strict` reports each use as
MS2009.

**Demonstration.**
```mamba
Serializable = (Base) ->
  blueprint Serialized inheritsFrom Base
    toJSONString: -> JSON.stringify @

Greets = (Base) ->
  blueprint Greeting inheritsFrom Base
    hello: -> "#{@name} waves"

blueprint Character
  constructor: (@name) ->

blueprint Player inheritsFrom Serializable Greets Character
  constructor: (name, @level) ->
    super name

blueprint Shopkeeper inheritsFrom Greets Character

mia = make Player 'Mia', 3
present mia.toJSONString(), mia.hello()
present (make Shopkeeper 'Odo').hello()
present (make Shopkeeper 'Odo').toJSONString?() ? 'not serializable'
```
```text
{"level":3,"name":"Mia"} Mia waves
Odo waves
not serializable
```

### 66. Composition and delegation

**Explanation.** Instead of inheriting, a blueprint can hold other objects and forward calls to
them. Constructor `@` parameters make the parts explicit, defaults supply standard parts, and a
caller can pass a different part to change behaviour without a new subclass. A forwarding method
is a one-liner, and `@part?.method()` tolerates an optional part.

**Demonstration.**
```mamba
blueprint Wallet
  constructor: (@gold = 0) ->
  pay: (amount) ->
    panic "short by #{amount - @gold} gold" if amount > @gold
    @gold -= amount

blueprint Player
  constructor: (@name, @wallet = (make Wallet), @pet = nothing) ->
  buy: (item, cost) ->
    @wallet.pay cost
    "#{@name} bought #{item}, #{@wallet.gold} gold left"
  petSound: -> @pet?.speak() ? 'silence'

rich = make Player 'Mia', (make Wallet 50), {speak: -> 'meow'}
present rich.buy('sword', 30), rich.petSound()
attempt (make Player 'Ben').buy 'shield', 5
onFail problem then present problem.message
```
```text
Mia bought sword, 20 gold left meow
short by 5 gold
```

### 67. Iterable blueprints with `Symbol.iterator`

**Explanation.** Giving a blueprint a `Symbol.iterator` method written as a generator makes every
instance iterable, so `forEvery x from guild`, `[guild...]` and `Array.from guild` all work. Add it
with `Guild::[Symbol.iterator] = -> yield from @members`. The 2.0.2 checker also recognises
`constructor: (@members...) ->` as a way to define `@members` directly.

**Demonstration.**
```mamba
blueprint Guild
  constructor: (@name, members...) ->
    @members = members
  add: (member) -> @members.push member

Guild::[Symbol.iterator] = ->
  forEvery member in @members
    yield "#{member} of #{@name}"
  return

owls = make Guild 'Night Owls', 'Ana', 'Ben'
owls.add 'Cy'
forEvery line from owls
  present line
present [owls...].length
```
```text
Ana of Night Owls
Ben of Night Owls
Cy of Night Owls
3
```

### 68. Encapsulation with closures

**Explanation.** Blueprints have no `#private` fields, and `_name` properties are private only by
convention. When state must be truly hidden, keep it in a local variable of a factory function and
return an object of methods that close over it; nothing outside can reach the variable. Each call
to the factory makes a fresh, independent copy of the state.

**Demonstration.**
```mamba
makeVault = (pin) ->
  gold = 0
  attempts = 0
  check = (entered) ->
    attempts += 1
    panic 'vault locked' if attempts > 3
    panic 'wrong pin' unless entered is pin
  deposit: (amount) -> gold += amount
  withdraw: (entered, amount) ->
    check entered
    gold -= amount

vault = makeVault 1234
vault.deposit 100
present vault.withdraw 1234, 30
present vault.gold, Object.keys vault
attempt vault.withdraw 1111, 10
onFail problem then present problem.message
```
```text
70
undefined [ 'deposit', 'withdraw' ]
wrong pin
```

### 69. `toString`, `valueOf` and `Symbol.toPrimitive`

**Explanation.** A blueprint controls how its instances print and compare by defining `toString`
(used by `String(x)` and `join`) and `valueOf` (used by `<`, `>` and
arithmetic). Quirk: string interpolation compiles to `+` concatenation, not a JavaScript template
literal, so when `valueOf` exists `"#{x}"` uses it; write `"#{String x}"` to get `toString`. Note that `is` compares identity, not
value, so two equal-looking instances are never `is` each other; compare `+a is +b` or define an
`equals` method.

**Demonstration.**
```mamba
blueprint Gold
  constructor: (@amount) ->
  toString: -> "#{@amount}g"
  valueOf: -> @amount
  equals: (other) -> +@ is +other

purse = make Gold 120
price = make Gold 75
present "the purse holds #{purse}, or #{String purse}"
present purse > price, purse - price
present [(make Gold 5), (make Gold 50), (make Gold 1)].sort((a, b) -> a - b).join ' < '
present (make Gold 7) is (make Gold 7), (make Gold 7).equals(make Gold 7)
```
```text
the purse holds 120, or 120g
true 45
1g < 5g < 50g
false true
```

## Complex data structures

### 70. Linked list

**Explanation.** A node blueprint with `(@val = 0, @next = nothing) ->` is the whole definition,
and `reduceRight` builds a list from an array in one line. Reversal is the classic pointer dance,
and destructuring assignment does it without a temporary: `[node.next, prev, node] = [prev, node,
node.next]` evaluates the right side first. The generator function `walk` visits each node.
Iterate over `walk(orders)` with `forEvery … from` or collect the values with `[walk(orders)...]`.

**Demonstration.**
```mamba
blueprint ListNode
  constructor: (@val = 0, @next = nothing) ->

fromArray = (items) -> items.reduceRight ((next, val) -> make ListNode val, next), nothing
walk = (node) ->
  while node?
    yield node.val
    node = node.next
  return

reverse = (head) ->
  prev = nothing
  node = head
  [node.next, prev, node] = [prev, node, node.next] while node?
  prev

orders = fromArray ['ramen', 'udon', 'soba']
present [walk(orders)...]
present [walk(reverse orders)...]
present [walk(nothing)...]
```
```text
[ 'ramen', 'udon', 'soba' ]
[ 'soba', 'udon', 'ramen' ]
[]
```

### 71. Stack

**Explanation.** An array is a stack: `push` and `pop` work on the end in O(1). The classic stack
problem, matching brackets, reads cleanly with a lookup object and a `consider` with no subject
deciding what each character does. `stack.at(-1)` peeks at the top without removing it, and an
empty stack's `pop()` gives `missing`, which a soak or `?` handles.

**Demonstration.**
```mamba
pairs = {')': '(', ']': '[', '}': '{'}

balanced = (text) ->
  stack = []
  forEvery char in text
    consider
      when char in ['(', '[', '{'] then stack.push char
      when pairs[char]?
        return no unless stack.pop() is pairs[char]
  stack.length is 0

present balanced('{order: [1, (2)]}'), balanced('([)]'), balanced('((')
undo = ['add ramen', 'add udon']
present undo.at(-1), undo.pop(), undo.pop(), undo.pop()
```
```text
true false false
add udon add udon add ramen undefined
```

### 72. Queue

**Explanation.** Removing the first item with `shift()` can take O(n) time. This queue advances
a head index instead and occasionally copies the remaining items into a fresh array.
`enqueue` adds an item at the tail, `dequeue` removes the oldest item and `size` counts the
items still waiting. Enqueue and dequeue take O(1) amortised time.

**Demonstration.**
```mamba
blueprint Queue
  constructor: ->
    @items = []
    @head = 0
  enqueue: (item) -> @items.push item
  size: -> @items.length - @head
  dequeue: ->
    return nothing if @size() is 0
    item = @items[@head]
    @head += 1
    if @head > 32 and @head * 2 > @items.length
      @items = @items[@head..]
      @head = 0
    item

kitchen = make Queue
kitchen.enqueue "ticket #{n}" forEvery n in [1..3]
present kitchen.dequeue(), kitchen.size()
kitchen.enqueue 'ticket 4'
present (kitchen.dequeue() while kitchen.size() > 0)
present kitchen.dequeue()
```
```text
ticket 1 2
[ 'ticket 2', 'ticket 3', 'ticket 4' ]
null
```

### 73. Hash map with separate chaining

**Explanation.** This hash map uses separate chaining for string keys. A hash function picks
a bucket, each bucket is a list of `[key, value]` pairs, and lookups scan only one bucket.
Destructuring in the loop variable (`forEvery [k, v], i in bucket`) names the pair. In real code use
`make Map`, which keeps insertion order and accepts any key.

**Demonstration.**
```mamba
blueprint HashMap
  constructor: (@size = 8) ->
    @buckets = ([] forEvery i in [0...@size])
  hash: (key) ->
    h = 0
    h = (h * 31 + key.charCodeAt(i)) % @size forEvery i in [0...key.length]
    h
  set: (key, value) ->
    bucket = @buckets[@hash key]
    forEvery [k], i in bucket when k is key
      return bucket[i][1] = value
    bucket.push [key, value]
  get: (key) ->
    forEvery [k, v] in @buckets[@hash key] when k is key
      return v
    missing

prices = make HashMap
prices.set dish, dish.length forEvery dish in ['ramen', 'udon', 'soba']
prices.set 'udon', 8
present prices.get('ramen'), prices.get('udon'), prices.get('eel')
```
```text
5 8 undefined
```

### 74. Binary search tree with generator traversals

**Explanation.** Each traversal of a tree is a recursive generator: `yield from` delegates to the
left and right subtrees, so in-order, pre-order and post-order differ only in where the node's own
`yield` sits. A guard, `return unless node?`, ends the recursion. In-order traversal of a
BST visits the values sorted, which is the quickest correctness check.

**Demonstration.**
```mamba
blueprint TreeNode
  constructor: (@val, @left = nothing, @right = nothing) ->

insert = (node, val) ->
  return make TreeNode val unless node?
  if val < node.val then node.left = insert node.left, val
  otherwise node.right = insert node.right, val
  node

inOrder = (node) ->
  return unless node?
  yield from inOrder node.left
  yield node.val
  yield from inOrder node.right

preOrder = (node) ->
  return unless node?
  yield node.val
  yield from preOrder node.left
  yield from preOrder node.right

root = [50, 30, 70, 20, 40, 60].reduce ((tree, score) -> insert tree, score), nothing
present [inOrder(root)...]
present [preOrder(root)...]
```
```text
[ 20, 30, 40, 50, 60, 70 ]
[ 50, 30, 20, 40, 70, 60 ]
```

### 75. Graph: BFS and DFS

**Explanation.** An adjacency list is a `Map` from a node to its neighbours, built from an edge
list in one loop. Breadth-first search uses a queue and finds the fewest hops; depth-first search
recurses with a `Set` of visited nodes passed as a default parameter. `forEvery [a, b] in edges`
destructures each edge, and `?` in `graph.get(a) ? []` treats a missing node as having no
neighbours.

**Demonstration.**
```mamba
edges = [['inn', 'market'], ['inn', 'gate'], ['market', 'castle'], ['gate', 'castle'], ['castle', 'tower']]
graph = make Map
forEvery [a, b] in edges
  graph.set a, [(graph.get(a) ? [])..., b]
  graph.set b, [(graph.get(b) ? [])..., a]

bfs = (start, goal) ->
  queue = [[start]]
  seen = make Set [start]
  while queue.length
    path = queue.shift()
    return path if path.at(-1) is goal
    forEvery next in graph.get(path.at(-1)) when not seen.has next
      seen.add next
      queue.push [path..., next]
  nothing

dfs = (node, seen = make Set) ->
  seen.add node
  dfs next, seen forEvery next in graph.get(node) when not seen.has next
  [seen...]

present bfs('inn', 'tower').join ' -> '
present dfs('inn').join ', '
```
```text
inn -> market -> castle -> tower
inn, market, castle, gate, tower
```

### 76. Binary heap (priority queue)

**Explanation.** JavaScript has no built-in heap, so the course writes one: a complete binary tree
stored in an array, with the parent of `i` at `(i - 1) >> 1`. Swapping two elements is one
destructuring line, `bail` ends the sift as soon as order is restored, and a comparator parameter
with a default turns the same blueprint into a min-heap or a max-heap.

**Demonstration.**
```mamba
blueprint Heap
  constructor: (@cmp = ((a, b) -> a - b)) -> @a = []
  size: -> @a.length
  push: (x) ->
    i = @a.push(x) - 1
    while i > 0
      p = (i - 1) >> 1
      bail if @cmp(@a[i], @a[p]) >= 0
      [@a[i], @a[p]] = [@a[p], @a[i]]
      i = p
  pop: ->
    [top, last] = [@a[0], @a.pop()]
    return top unless @a.length
    [@a[0], i] = [last, 0]
    loop
      [l, r, m] = [2 * i + 1, 2 * i + 2, i]
      m = l if l < @a.length and @cmp(@a[l], @a[m]) < 0
      m = r if r < @a.length and @cmp(@a[r], @a[m]) < 0
      bail if m is i
      [@a[i], @a[m]] = [@a[m], @a[i]]
      i = m
    top
urgent = make Heap (a, b) -> b.priority - a.priority
urgent.push {dish: d, priority: p} forEvery [d, p] in [['tea', 1], ['ramen', 5], ['mochi', 3]]
present (urgent.pop().dish while urgent.size())
```
```text
[ 'ramen', 'mochi', 'tea' ]
```

### 77. Trie

**Explanation.** A trie stores words one character per level, so every word sharing a prefix
shares a path. Each node is a plain object of children plus an `end` flag; `node.children[char] ?=
{children: {}, end: no}` creates a branch only when needed. Prefix search walks down once and then
collects the words below with a recursive generator.

**Demonstration.**
```mamba
blueprint Trie
  constructor: -> @root = {children: {}, end: no}
  insert: (word) ->
    node = @root
    forEvery char in word
      node = node.children[char] ?= {children: {}, end: no}
    node.end = yes
  words: (node, prefix) ->
    yield prefix if node.end
    forEvery own char, child of node.children
      yield from @words child, prefix + char
    return
  startsWith: (prefix) ->
    node = @root
    forEvery char in prefix
      node = node.children[char]
      return [] unless node exists
    [@words(node, prefix)...]

menu = make Trie
insertDish = (dish :: String) -> menu.insert dish
insertDish dish forEvery dish in ['ramen', 'rice', 'risotto', 'udon']
present menu.startsWith 'ri'
present menu.startsWith 'r'
present menu.startsWith 'x'
```
```text
[ 'rice', 'risotto' ]
[ 'ramen', 'rice', 'risotto' ]
[]
```

## Functional programming

### 78. map, filter, reduce, or a comprehension

**Explanation.** Prefer the bundled collection helpers for data transformations. `_.filter`
selects orders, `_.pluck` extracts a field, and `_.reduce values, callback, seed` folds them into
one value. A comprehension is also useful when teaching loop expressions:
`(o.price forEvery o in orders when o.table is 4)` combines filtering and mapping. Here both
forms produce the same prices; `_.every` and `_.some` answer collection-wide questions.

**Demonstration.**
```mamba
orders = [
  {dish: 'ramen', table: 4, price: 9}
  {dish: 'udon', table: 2, price: 8}
  {dish: 'mochi', table: 4, price: 3}
]
tableOrders = _.filter orders, (order) -> order.table is 4
viaLibrary = _.pluck tableOrders, 'price'
viaComprehension = (order.price forEvery order in orders when order.table is 4)
present viaLibrary, viaComprehension

bill = _.reduce viaComprehension, ((sum, price) -> sum + price), 0
present "table 4 owes #{bill}"
present _.every(orders, (order) -> order.price > 2), _.some(orders, (order) -> order.price > 8)
```
```text
[ 9, 3 ] [ 9, 3 ]
table 4 owes 12
true true
```

### 79. Compose and pipe

**Explanation.** `compose` applies functions right to left and `pipe` left to right; both are one
line with a rest parameter and `reduce`. Small single-purpose functions (`trim`, `lower`,
`slugify`) then combine into a pipeline without temporary variables. The standard library also has
`_.compose`.

**Demonstration.**
```mamba
compose = (fns...) -> (x) -> fns.reduceRight ((value, fn) -> fn value), x
pipe = (fns...) -> (x) -> fns.reduce ((value, fn) -> fn value), x

trim = (text) -> text.trim()
lower = (text) -> text.toLowerCase()
dashes = (text) -> text.replace /\s+/g, '-'
slugify = pipe trim, lower, dashes
present slugify '  Spicy Miso Ramen '

addTax = (price) -> price * 1.5
round = (price) -> Math.round price
present compose(round, addTax)(9)
present _.compose(round, addTax)(9)
```
```text
spicy-miso-ramen
14
14
```

### 80. Currying and partial application

**Explanation.** Chained arrows make curried functions directly: `(rate) -> (price) -> …` takes
one argument at a time, and supplying the first gives a specialised function. A general `curry`
helper collects arguments until it has `fn.length` of them, using rest and spread. Partial
application is the same idea with `bind` or a closure: fix some arguments now, pass the rest later.

**Demonstration.**
```mamba
discount = (rate) -> (price) -> price - price * rate
happyHour = discount 0.5
present [10, 8, 4].map happyHour

curry = (fn) ->
  collect = (args...) ->
    if args.length >= fn.length then fn args... otherwise (more...) -> collect args..., more...

ticket = curry (table, dish, qty) -> "table #{table}: #{qty} x #{dish}"
present ticket(4)('ramen')(2)
present ticket(4, 'udon')(1)
forTable2 = ticket.bind nothing, 2
present forTable2 'mochi', 3
```
```text
[ 5, 4, 2 ]
table 4: 2 x ramen
table 4: 1 x udon
table 2: 3 x mochi
```

### 81. Memoization

**Explanation.** A memoizing wrapper keeps a `Map` from arguments to results in a closure, so a
repeated call returns the stored answer. `cache.get(key) ? compute()` is not enough when a result
may be `nothing`, so test `cache.has key`. Here `JSON.stringify` makes a key for numeric arguments.
Use a different key for values it cannot distinguish, such as `nothing` and `missing` in arrays.
For recursion to reuse cached answers, call the memoized name, as `fib` does below.

**Demonstration.**
```mamba
memoize = (fn) ->
  cache = make Map
  (args...) ->
    key = JSON.stringify args
    cache.set key, fn(args...) unless cache.has key
    cache.get key

calls = 0
fib = memoize (n) ->
  calls += 1
  if n < 2 then n otherwise fib(n - 1) + fib(n - 2)
present fib(40), "after #{calls} calls"

square = _.memoize (n) ->
  present "computing #{n}"
  n * n
present square(9), square(9)
```
```text
102334155 after 41 calls
computing 9
81 81
```

### 82. Immutable updates with spread

**Explanation.** Instead of changing an object, build a new one: `{order..., status: 'paid'}`
copies the order and overrides one key, and `[list..., item]` appends without `push`. Nested data
needs a spread at each level that changes. The originals stay intact, so earlier versions can be
compared, undone or rendered side by side; `Object.freeze` turns an accidental write into a
silent no-op (or an error in strict-mode code).

**Demonstration.**
```mamba
order = Object.freeze
  table: 4
  items: ['ramen']
  status: 'open'
  tip: {rate: 0.1}

paid = {order..., status: 'paid'}
more = {order..., items: [order.items..., 'mochi']}
generous = {order..., tip: {order.tip..., rate: 0.2}}
order.status = 'hacked'

present order.status, order.items, order.tip.rate
present paid.status, more.items, generous.tip.rate
present paid.items is order.items
```
```text
open [ 'ramen' ] 0.1
paid [ 'ramen', 'mochi' ] 0.2
true
```

### 83. The standard library `_`

**Explanation.** `_` is Underscore ported to MambaScript and shipped inside the compiler, so there
is nothing to install: using `_` in a program inserts `var _ = require('mambascript/stdlib')`, and
no global is created. It covers collections (`pluck`, `groupBy`, `sortBy`, `max`), arrays (`uniq`,
`flatten`, `zip`), functions (`memoize`, `once`, `compose`) and objects (`cloneDeep`, `isEqual`).
Chain with `_(list).chain()…value()`; there is no `_.chain`. Keep `_` free for this library,
including in parameters and destructuring. In the interactive REPL, `_` instead holds the last
result and `stdlib` names the library. `groupBy`, `indexBy` and `countBy` accept field names;
`sortBy`, `min` and `max` require functions when selecting by a field. `extend` mutates its
target, so pass a fresh `{}` when you want a shallow copy.

**Demonstration.**
```mamba
orders = [
  {dish: 'ramen', table: 4, price: 9}
  {dish: 'udon', table: 2, price: 8}
  {dish: 'mochi', table: 4, price: 3}
]
present _.pluck orders, 'dish'
present _.keys _.groupBy orders, (order) -> order.table
ranked = _.sortBy orders, (order) -> order.price
present _.pluck ranked, 'dish'
present _.uniq([4, 2, 4]), _.flatten([[1, [2]], 3]), _.zip(['a', 'b'], [1, 2])
present _(orders).chain().pluck('price').max().value()
present _.isEqual {a: [1, 2]}, {a: [1, 2]}
setup = _.once -> present 'kitchen opened'
setup()
setup()
```
```text
[ 'ramen', 'udon', 'mochi' ]
[ '2', '4' ]
[ 'mochi', 'udon', 'ramen' ]
[ 4, 2 ] [ 1, 2, 3 ] [ [ 'a', 1 ], [ 'b', 2 ] ]
9
true
kitchen opened
```

### 84. Lazy pipelines with generators

**Explanation.** Generator helpers (`mapLazy`, `filterLazy`, `take`) pass values along one at a
time, so a pipeline over an endless source does only the work its consumer asks for. Each helper is a
`forEvery … from` loop that yields, and a `return` so the generator does not collect its loop.
The `take` helper accepts a nonnegative integer count. It stops immediately at zero and
uses `bail` once it has yielded the requested number of values.

**Demonstration.**
```mamba
naturals = ->
  n = 1
  loop
    yield n++
  return
mapLazy = (source, fn) -> yield fn value forEvery value from source; return
filterLazy = (source, test) -> yield value forEvery value from source when test value; return
take = (source, count) ->
  return if count <= 0
  forEvery value from source
    yield value
    bail if --count is 0
  return

checked = 0
squares = mapLazy naturals(), (n) -> checked += 1; n * n
evenSquares = filterLazy squares, (n) -> n % 2 is 0
present [take(evenSquares, 4)...]
present "checked only #{checked} numbers"
```
```text
[ 4, 16, 36, 64 ]
checked only 8 numbers
```

### 85. MambaView: HTML templates as functions

**Explanation.** MambaView renders HTML from a MambaScript function in which every tag is a
function: `div '#menu.card', -> li dish forEvery dish in @dishes`. The data object is `@` inside the
template, a leading `'#id.class'` string sets the id and classes, an attribute object comes next,
and the content is a string, number or a function body. `MambaView.render template, data` returns
the HTML string. `MambaView.compile` returns a reusable function. Enable `autoescape` for untrusted text.

**Demonstration.**
```mamba
grab {MambaView} from 'mambascript'

menuPage = ->
  div '#menu.card', ->
    h1 @title
    ul ->
      forEvery dish in @dishes
        li {class: (if dish.vegan then 'vegan' otherwise nothing)}, "#{dish.name} $#{dish.price}"
    p 'sold out today' if @dishes.length is 0

data =
  title: 'Lunch'
  dishes: [{name: 'ramen', price: 9, vegan: no}, {name: 'tofu', price: 7, vegan: yes}]
present MambaView.render menuPage, data

render = MambaView.compile menuPage
present render title: 'Dinner', dishes: []
```
```text
<div id="menu" class="card"><h1>Lunch</h1><ul><li>ramen $9</li><li class="vegan">tofu $7</li></ul></div>
<div id="menu" class="card"><h1>Dinner</h1><ul></ul><p>sold out today</p></div>
```

## Design patterns

### 86. Singleton

**Explanation.** A module-level value is already a singleton, but when the instance must be made
lazily, a static method with `?=` does it in one line: `@instance ?= make this`. `?=` assigns only
when the static member is absent, so every later call returns the same object. Keep singletons
for things there must be exactly one of (a configuration, a connection pool), not as global
variables in disguise.

**Demonstration.**
```mamba
blueprint Config
  @get: -> @instance ?= make Config
  constructor: ->
    present 'loading config once'
    @settings = {currency: 'gold', taxRate: 0.1}

first = Config.get()
second = Config.get()
first.settings.taxRate = 0.2
present second.settings.taxRate
present first is second
```
```text
loading config once
0.2
true
```

### 87. Factory

**Explanation.** A factory decides which blueprint to build from data, so callers never name the
concrete blueprint. A lookup object from a kind to a blueprint replaces a growing `if` ladder, and
`make registry[kind] args...` builds whatever was registered. An unknown kind is a clear `panic`
rather than an `undefined is not a constructor` error later.

**Demonstration.**
```mamba
blueprint Warrior
  constructor: (@name) -> @hp = 120
blueprint Mage
  constructor: (@name) -> @hp = 70
blueprint Rogue
  constructor: (@name) -> @hp = 90

classes = {warrior: Warrior, mage: Mage, rogue: Rogue}
createHero = (kind, name) ->
  panic "no hero class called #{kind}" unless Object.hasOwn classes, kind
  Hero = classes[kind]
  make Hero name

party = (createHero kind, name forEvery [kind, name] in [['mage', 'Cy'], ['warrior', 'Ana']])
present ("#{hero.name} the #{hero.constructor.name} (#{hero.hp} hp)" forEvery hero in party)
attempt createHero 'bard', 'Lu'
onFail problem then present problem.message
```
```text
[ 'Cy the Mage (70 hp)', 'Ana the Warrior (120 hp)' ]
no hero class called bard
```

### 88. Observer

**Explanation.** An emitter keeps a list of listeners per event name and calls them when the event
fires. `@listeners[event] ?= []` creates each list on first use, `on` returns an unsubscribe
function (a closure over the listener), and the soak in `@listeners[event]?.slice()` makes an
event nobody listens to a no-op. Node's `EventEmitter` is the same idea; this is the whole pattern.

**Demonstration.**
```mamba
blueprint Emitter
  constructor: -> @listeners = Object.create nothing
  on: (event, listener) ->
    (@listeners[event] ?= []).push listener
    => @listeners[event] = (l forEvery l in @listeners[event] when l isnt listener)
  emit: (event, data...) ->
    listener data... forEvery listener in @listeners[event]?.slice() ? []
    return

kitchen = make Emitter
stopWaiter = kitchen.on 'ready', (dish, table) -> present "waiter: #{dish} to table #{table}"
kitchen.on 'ready', (dish) -> present "board: #{dish} is up"
kitchen.emit 'ready', 'ramen', 4
stopWaiter()
kitchen.emit 'ready', 'udon', 2
kitchen.emit 'closed'
```
```text
waiter: ramen to table 4
board: ramen is up
board: udon is up
```

### 89. Strategy

**Explanation.** A strategy is a function chosen at run time, so in MambaScript it is just a value
in an object: `pricing[customer.tier] ? pricing.standard` picks one, with `?` supplying the
default. Swapping behaviour then needs no subclass and no `consider`. Pass strategies as
parameters with defaults so the common case needs no argument.

**Demonstration.**
```mamba
pricing =
  standard: (total) -> total
  member: (total) -> total * 0.9
  happyHour: (total) -> Math.max total - 5, 0

checkout = (items, strategy = pricing.standard) ->
  total = items.reduce ((sum, item) -> sum + item.price), 0
  strategy(total).toFixed 2

cart = [{price: 9}, {price: 8}]
present checkout cart
present checkout cart, pricing.member
forEvery tier in ['happyHour', 'vip']
  present tier, checkout cart, pricing[tier] ? pricing.standard
```
```text
17.00
15.30
happyHour 12.00
vip 17.00
```

### 90. Decorator

**Explanation.** A decorator wraps a function in another with the same signature, adding behaviour
before or after: logging, timing, retries, caching. Rest parameters and spread pass the arguments
through untouched (`(args...) -> fn args...`), and decorators stack because each returns an
ordinary function. Inside a blueprint, wrap methods with `Blueprint::name = decorate Blueprint::name`.

**Demonstration.**
```mamba
logged = (name, fn) -> (args...) ->
  result = fn args...
  present "#{name}(#{args.join ', '}) -> #{result}"
  result

retried = (times, fn) -> (args...) ->
  forEvery round in [1..times]
    attempt
      return fn args...
    onFail problem
      present "attempt #{round} failed: #{problem.message}"
  panic "gave up after #{times} attempts"

flaky = 0
fetchPrice = (dish) ->
  flaky += 1
  panic 'kitchen busy' if flaky < 3
  dish.length * 2
safeFetch = logged 'fetchPrice', retried(3, fetchPrice)
safeFetch 'ramen'
```
```text
attempt 1 failed: kitchen busy
attempt 2 failed: kitchen busy
fetchPrice(ramen) -> 10
```

### 91. Command (with undo)

**Explanation.** Each command is an object with `run` and `undo`, built by a small factory that
closes over its arguments. An invoker keeps a history stack, so undo is `history.pop()?.undo()`:
the soak makes undo on an empty history a no-op. Commands can be queued, logged and replayed,
which is how editors and game turn systems work.

**Demonstration.**
```mamba
order = []
addDish = (dish) ->
  run: -> order.push dish
  undo: -> order.splice order.lastIndexOf(dish), 1

blueprint Waiter
  constructor: -> @history = []
  execute: (command) ->
    command.run()
    @history.push command
  undo: -> @history.pop()?.undo()

waiter = make Waiter
waiter.execute addDish dish forEvery dish in ['ramen', 'gyoza', 'mochi']
present order
waiter.undo()
present order
waiter.undo() forEvery i in [1..5]
present order
```
```text
[ 'ramen', 'gyoza', 'mochi' ]
[ 'ramen', 'gyoza' ]
[]
```

### 92. Builder with Decision

**Explanation.** A builder assembles a complex object step by step. Decision, shipped with the
compiler (`grab Decision from 'mambascript/decision'`), is a builder for UI trees: `Decision(Pragma)` returns
tag functions (`div`, `li`, `$`) that call `Pragma.createElement`, so it drives React, Preact or any
object with `createElement` and `isValidElement`. A `'#id.class'` selector sets the id and class
name, and a function argument's body collects the children. Here the pragma is a few lines that
print escaped text and attribute values for these fixed tags and attribute names. It is a teaching
renderer, not a replacement for React or MambaView: it does not implement event handlers, void
elements, arbitrary attribute validation or a complete HTML serialization contract.
Fancy tier (Decision); the plain form is calling `Html.createElement 'div', {id: 'lunch'}, …` directly.

**Demonstration.**
```mamba
grab Decision from 'mambascript/decision'
escapeHtml = (value) -> String(value).replace /[&<>"]/g, (char) ->
  {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[char]
attrsOf = (props) :: String ->
  attrs = []
  forEvery own key, value of props
    name = if key is 'className' then 'class' otherwise key
    attrs.push "#{name}=\"#{escapeHtml value}\""
  attrs.join ' '
Html =
  createElement: (type, props, children...) -> {type, props: props orElse {}, children}
  isValidElement: (node) -> node?.type?
render = (node) ->
  return escapeHtml(node) unless Html.isValidElement node
  open = _.compact([node.type, attrsOf node.props]).join ' '
  children = _.map node.children, render
  "<#{open}>#{children.join ''}</#{node.type}>"

{div, h2, ul, li} = Decision Html
menu = div '#lunch.card', ->
  h2 'Lunch'
  ul ->
    li {data: {price: 9}}, 'ramen'
    li 'udon'
present render menu
```
```text
<div id="lunch" class="card"><h2>Lunch</h2><ul><li data-price="9">ramen</li><li>udon</li></ul></div>
```

### 93. Module: `grab`, `share` and ES modules

**Explanation.** `grab x from 'm'` and `share {a, b}` are the module syntax. They compile to
`require` and `module.exports` by default, and to `import` and `export` with `mamba -c --esm`,
`modules: 'esm'` in the API, or `"type": "module"` in `package.json`; in ES-module output a
top-level `waitForIt` is a top-level `await`. `grab` and `share` sit at the top level (MS3002),
`grab` destructures one level (MS3001), and a file has one default `share` (MS3003).

**Demonstration.**
```mamba
grab MambaScript from 'mambascript'
grab {join, basename: nameOf} from 'path'

present join('menus', 'lunch.json'), nameOf '/menus/dinner.json'
share {tax: 0.1, menuFile: join 'menus', 'lunch.json'}
present module.exports

present MambaScript.cs2js """
  grab {readFile} from 'fs/promises'
  grab * as path from 'path'
  loadMenu = (file) -> JSON.parse waitForIt readFile path.join('menus', file), 'utf8'
  share {loadMenu}
  """, modules: 'esm', bare: yes
```
```text
menus/lunch.json dinner.json
{ tax: 0.1, menuFile: 'menus/lunch.json' }
// Generated by MambaScript 2.0.2
import { readFile } from 'fs/promises';
import * as path from 'path';
var loadMenu;
loadMenu = async function (file) {
  return JSON.parse(await readFile(path.join('menus', file), 'utf8'));
};
export { loadMenu };
```

## Algorithms

### 94. Binary search

**Explanation.** Binary search halves a sorted range until it finds the target or the range is
empty, taking O(log n) steps. `Math.floor` rounds the midpoint down. The first loop includes
both endpoints and returns any matching index. The second excludes the upper endpoint and
moves it left on a match, so it finds the first position where the target could be inserted.

**Demonstration.**
```mamba
search = (items, target) ->
  [lo, hi] = [0, items.length - 1]
  while lo <= hi
    mid = Math.floor((lo + hi) / 2)
    consider
      when items[mid] is target then return mid
      when items[mid] < target then lo = mid + 1
      otherwise hi = mid - 1
  -1

insertionPoint = (items, target) ->
  [lo, hi] = [0, items.length]
  while lo < hi
    mid = Math.floor((lo + hi) / 2)
    if items[mid] < target then lo = mid + 1 otherwise hi = mid
  lo

levels = [1, 4, 9, 16, 25, 36]
present search(levels, 16), search(levels, 5), search([], 1)
present insertionPoint levels, 10
```
```text
3 -1 -1
3
```

### 95. Sorting: merge sort and comparators

**Explanation.** Merge sort splits the list with slices (`items[...mid]`, `items[mid..]`), sorts
each half recursively and merges them: O(n log n) and stable. The built-in `sort` takes a
comparator, and a quirk from JavaScript: without one it compares as strings, so
`[10, 9, 1].sort()` puts 10 before 9. Chain comparators with `or` to sort by several keys, since `0` (a tie) is falsy.

**Demonstration.**
```mamba
mergeSort = (items) ->
  return items if items.length <= 1
  mid = Math.floor(items.length / 2)
  [left, right] = [mergeSort(items[...mid]), mergeSort(items[mid..])]
  [merged, i, j] = [[], 0, 0]
  while i < left.length and j < right.length
    merged.push (if left[i] <= right[j] then left[i++] otherwise right[j++])
  [merged..., left[i..]..., right[j..]...]

present mergeSort([38, 27, 43, 3, 9, 82, 10]).join ' '
present [10, 9, 1].sort(), [10, 9, 1].sort (a, b) -> a - b

players = [{name: 'Cy', level: 5}, {name: 'Ana', level: 9}, {name: 'Ben', level: 5}]
byLevelThenName = (a, b) -> (b.level - a.level) or a.name.localeCompare b.name
present (p.name forEvery p in players.sort byLevelThenName)
```
```text
3 9 10 27 38 43 82
[ 1, 10, 9 ] [ 1, 9, 10 ]
[ 'Ana', 'Ben', 'Cy' ]
```

### 96. Two pointers

**Explanation.** Two indices walking toward each other over a sorted list find a pair with a given
sum in O(n) and O(1) space: move the left one up when the sum is too small and the right one down
when it is too large. Destructuring assignment keeps both pointers on one line, and the same shape
checks palindromes and reverses in place.

**Demonstration.**
```mamba
pairWithSum = (prices, budget) ->
  [i, j] = [0, prices.length - 1]
  while i < j
    sum = prices[i] + prices[j]
    return [prices[i], prices[j]] if sum is budget
    if sum < budget then i += 1 otherwise j -= 1
  nothing

isPalindrome = (text) ->
  letters = text.toLowerCase().replace /[^a-z]/g, ''
  [i, j] = [0, letters.length - 1]
  while i < j
    return no if letters[i] isnt letters[j]
    [i, j] = [i + 1, j - 1]
  yes

present pairWithSum [2, 3, 5, 8, 13], 16
present pairWithSum [2, 3], 100
present isPalindrome('Taco cat'), isPalindrome('ramen')
```
```text
[ 3, 13 ]
null
true false
```

### 97. Sliding window

**Explanation.** A window over a list or string grows on the right and shrinks on the left, each
index moving at most n times, so problems like "longest stretch without repeats" run in O(n).
A `Map` remembers where each item was last seen, and `Math.max` jumps the left edge past a
repeat. Fixed-size windows update a running sum by adding the new item and subtracting the old.

**Demonstration.**
```mamba
longestUnique = (text) ->
  lastSeen = make Map
  [left, start, size] = [0, 0, 0]
  forEvery char, right in text
    left = Math.max left, lastSeen.get(char) + 1 if lastSeen.has char
    lastSeen.set char, right
    [start, size] = [left, right - left + 1] if right - left + 1 > size
  text.slice start, start + size

bestStreak = (scores, size) ->
  sum = _.reduce scores[...size], ((a, b) -> a + b), 0
  best = sum
  forEvery i in [size...scores.length] by 1
    sum += scores[i] - scores[i - size]
    best = Math.max best, sum
  best

present longestUnique 'abcabcbb'
present longestUnique 'ramenmenu'
present bestStreak [3, 1, 4, 1, 5, 9, 2, 6], 3
```
```text
abc
ramen
17
```

### 98. Recursion and backtracking

**Explanation.** Backtracking builds a candidate one choice at a time, recurses, then undoes the
choice: `path.push`, recurse, `path.pop()`. A nested helper closes over the result list and the
input, so only the changing state travels as arguments. Spreading `[path...]` snapshots the path
when it is complete; pushing `path` itself would store the same list over and over.

**Demonstration.**
```mamba
combos = (menu, budget) ->
  results = []
  pick = (start, path, left) ->
    results.push [path...] if left is 0
    forEvery i in [start...menu.length] by 1 when menu[i].price <= left
      path.push menu[i].name
      pick i + 1, path, left - menu[i].price
      path.pop()
    return
  pick 0, [], budget
  results

menu = [
  {name: 'ramen', price: 9}
  {name: 'gyoza', price: 4}
  {name: 'tea', price: 2}
  {name: 'mochi', price: 3}
]
present _.map combos(menu, 9), (combo) -> combo.join ' + '
```
```text
[ 'ramen', 'gyoza + tea + mochi' ]
```

### 99. Dynamic programming

**Explanation.** Dynamic programming stores the answers to smaller problems so each is solved once.
For the fewest coins, `best[total]` is one more than the smallest reachable `best[total - coin]`.
The table starts at `Infinity` except for `best[0] = 0`. A step of `by 1` keeps the range from
counting backwards. The second function builds a separate table, `ways`, starting with one way
to make zero. It considers one denomination at a time so different orders count only once.

**Demonstration.**
```mamba
fewestCoins = (coins, amount) ->
  best = Array(amount + 1).fill Infinity
  best[0] = 0
  forEvery total in [1..amount] by 1
    forEvery coin in coins when coin <= total
      best[total] = Math.min best[total], best[total - coin] + 1
  if best[amount] is Infinity then -1 otherwise best[amount]

countWays = (coins, amount) ->
  ways = Array(amount + 1).fill 0
  ways[0] = 1
  forEvery coin in coins
    ways[total] += ways[total - coin] forEvery total in [coin..amount] by 1
  ways[amount]

present fewestCoins([1, 5, 10, 25], 63), fewestCoins([5], 3)
present countWays [1, 2, 5], 5
present countWays [2], 0
```
```text
6 -1
4
1
```

### 100. Union-find

**Explanation.** Union-find (a disjoint-set forest) tracks which items are connected: `find` walks
to a root and compresses the path on the way back, `union` hangs the smaller tree under the larger,
and both run in nearly constant time. It answers "are these two in the same group" and counts
groups (here, guild alliances) faster than a graph search per query. Comprehensions build the
`parent` and `size` tables in one line each.

**Demonstration.**
```mamba
blueprint UnionFind
  constructor: (n) ->
    @parent = (i forEvery i in [0...n] by 1)
    @size = (1 forEvery i in [0...n] by 1)
    @groups = n
  find: (x) ->
    @parent[x] = @find @parent[x] unless @parent[x] is x
    @parent[x]
  union: (a, b) ->
    [ra, rb] = [@find(a), @find(b)]
    return no if ra is rb
    [ra, rb] = [rb, ra] if @size[ra] < @size[rb]
    @parent[rb] = ra
    @size[ra] += @size[rb]
    @groups -= 1
    yes

guilds = ['Owls', 'Wolves', 'Hawks', 'Bears', 'Foxes']
alliances = make UnionFind guilds.length
alliances.union a, b forEvery [a, b] in [[0, 1], [2, 3], [1, 0], [3, 4]]
present alliances.groups
present alliances.find(4) is alliances.find(2), alliances.find(0) is alliances.find(2)
```
```text
2
true false
```
