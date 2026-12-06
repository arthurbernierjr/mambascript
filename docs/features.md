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
