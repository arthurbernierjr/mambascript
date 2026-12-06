# The legacy type and REPL suites (`tdd/legacy/{type-walker,type-checker,repl}.spec.mamba`)

Three files of the resurrected 0.x suite (commit `7109876d`; the harness and the language half are
described in [legacy-language.md](legacy-language.md)): the type walker's acceptance/rejection
catalogue (281 tests), one unit test of the acceptability relation (1 test) and the REPL (16 tests).
Jest runs 298 of them; 14 are skipped under the default parser (12 type-walker, 2 REPL), 15 under `MAMBA_PARSER=peg`.

## What these suites can and cannot prove (read first)

`tdd/legacy/type-walker.spec.mamba` has two kinds of test:

- **Negative tests** call `shouldBeTypeError """..."""` (or `shouldBeError`). They parse the quoted
  program through `typedParse`, which is `global.parse coffee, typeCheck: 'error'` after
  `reporter.clean()`, and expect an exception whose text matches `/TypeError/`. These run the checker
  in error mode whatever the environment says, so they are the half of the suite that proves a
  rejection, under both parsers, in every `npm test` run.
- **Positive tests** write the typed program inline in the test body (`test 'int', -> x :: Int = 3`).
  The body is compiled by the jest transform (`tdd/testprocessor.js`) with `typeCheck:
  process.env.MAMBA_TYPECHECK || 'off'`. Under a plain `npm test` they therefore prove that the
  annotations *parse* and the program *runs*; they prove the checker *accepts* the program only when
  the suite runs as `MAMBA_TYPECHECK=error npx jest tdd/legacy/type-walker.spec.mamba`. That run passes
  today (270 passed, 12 skipped, checked while writing this), which is the actual evidence for the
  acceptance half of the catalogue.

`.github/workflows/ci.yml` runs `npm test` and `MAMBA_PARSER=peg npm test`; it does **not** run
`MAMBA_TYPECHECK=error npm test`. So in CI the roughly 150 positive type tests here are run as untyped
programs. `tdd/AUTHORING.md` tells corpus authors to verify with `MAMBA_TYPECHECK=error` locally, and
`scripts/smoke/typeerror.mamba` checks that error mode throws at all, but a regression that made the
checker reject a valid typed program would pass CI as long as the program still runs. Adding the third
jest invocation to the workflow would close that gap.

Two more harness details: the `shouldBeTypeError` helper throws a plain string ("must be type error but
parsed:\n…") when the program is accepted, which jest reports as a failure with the program text;
`shouldBeError` accepts *any* exception, so the four tests that use it ("assign to implicit any",
"throw double assignment", `struct S` / `class A` with `bar: String`, and the generics case `obj1 ::
Id<Int, String> = {id: '', content: ''}`) would also pass on a syntax error, which is weaker than the
name suggests.

## What the resurrection changed (`git show 7109876d`, and `a92345c`, `bb09ac4` after it)

- **Every parse asks for `typeCheck: 'error'`.** The 0.x compiler type-checked while parsing and
  threw; 2.0 warns by default (`typeCheck: 'warn'`, reference "Modes"). The old `parse` wrapper and the
  two helpers called `CoffeeScript.parse` directly; they now call `typedParse`. Without this every
  `shouldBeTypeError` would fail with "must be type error but parsed".
- **`shouldBeTypeError` reports what it got.** `ok /TypeError/.test e` became `ok /TypeError/.test(e),
  "expected a TypeError, got: #{e}"`, and the "must be ... but parsed" strings now include the program.
  A failing test used to say only `false == true`.
- **The scope is a fresh `Scope`.** `setup` used to clear four arrays on a `global._root_` the old
  harness created; it now does `global._root_ = new Scope` and `initializeGlobalTypes global._root_`.
  Each test starts with the built-in types only.
- **One test changed its meaning**: `test 'assign function', -> shouldBeTypeError """ f :: Int -> Int
  = (@n) -> n """` became `test 'assign function with an untyped (Any) body is accepted: 2.0 types are
  gradual', -> typedParse """..."""`. The body `n` is a free, untyped variable (the parameter is `@n`,
  which assigns `this.n`; `n` itself is `Any`). 0.x rejected an `Any` value where an `Int` was
  declared; 2.0 lets `Any` flow into typed slots on purpose (`todos.md`: "The tenth case ... is accepted
  on purpose: 2.0 types are gradual"; `tdd/typecheck/test.spec.mamba` "lets untyped (Any) values flow
  into typed slots - gradual typing"). The 2.0 behaviour is the better one for a language whose programs
  are mostly unannotated: without it every call into untyped code would need a cast. The cost is real
  and should be said plainly: a typo like this one, where the author meant `n` and wrote `@n`, is not
  caught by the checker.
- **Ten tests became `test.skip` with the comment `# TODO(type-checker): rejected by 0.x, accepted by
  2.0; see todos.md 'Type checker regressions'`.** The commit message and `todos.md` say "nine"; the
  file has ten such markers (`grep -c 'TODO(type-checker)'`). They are listed under "Skipped" below with
  what each does today.
- **The generics crash under the PEG fallback** (commits `a92345c`, `bb09ac4`): one `'generics'` test
  is wrapped as `(if process.env.MAMBA_PARSER is 'peg' then test.skip else test)`. The first commit
  wrapped the wrong one of the two look-alike tests; the second moved the wrapper to the case that
  actually crashes: `struct Entity.Id<A, B>` declared with a dotted name and then used unqualified as
  `Id<Int>`. The fast parser reports the type error; the PEG walker dies with "Cannot read properties of
  null (reading 'nodeType')" (`todos.md`, PEG fallback list). The skip disappears with the PEG parser.

The `type-checker.spec.mamba` and `repl.spec.mamba` changes are under their own headings.

## type-walker.spec.mamba (281 tests, 12 skipped)

**Covers**: the type grammar and the checker (reference "Types": "Grammar", "Modes"; coverage rows
"Type annotations, structs, generics", "`struct`, `implements`", "`module` namespaces"). Everything is
written in the 0.x spelling (`class`, `extends`, `new`); the 2.0 spellings are covered by
`tdd/lang/types.spec.mamba` and `tdd/typecheck/test.spec.mamba`.

The file opens with the same two `module` tests as `module.spec.mamba` (and the same `_module_`
helper), then `suite 'TypeChecker'` with the sub-suites below. Many tests share a name ("destructive
assignment" fourteen times, "generics" thirty-nine times, "typed function" and "assign function" many
times, four tests called "boolean" of which two declare `Null` and `Undefined`); they are told apart
below by what they do. Several names carry Redux-era typos ("struct definition without blace",
"if expr without altenative", "funciton with type argumnets", "type propagationw"); they are harmless
but worth cleaning when the file is next touched.

### Primitive (8)

`x :: Int = 3`, `= 3 + 3`, `x :: String = ''`, `= '' + ''`, `x :: Boolean = true`, `= 1 is 2`, `x ::
Null = null`, `x :: Undefined = undefined`: the literal and operator types of the built-ins, all
positive. A regression (say `+` on two strings inferred as `Number`) shows up here first.

### Assignment (16)

- Positive: `x :: Int = 3` then `eq x, 3` (the annotation does not change the value), `x :: Number =
  3` (an `Int` fits `Number`), the pre-declared form `a :: Number` then `a = 3`, a pre-declared
  function type `a :: Number -> Number` then `a = (n) -> n`, "assign to implicit any" (`a = global`
  then `a :: {toString :: Any}`: an untyped variable may be given a type later), "primitive extended
  assign" twice (`y :: Number = x` and `y :: Float = x` for an `Int` `x`), reassignment (`x :: Int =
  3` then `x = 5`), "any type thorough everything" (`a :: Any = 3` then `a = false`).
- Negative: "throw pre-defined" twice (`bbb :: Number` then `bbb = "str"`; `i :: Int` then `i ::
  Float`, the double declaration that `tdd/errors/double-bind` renders), "assign to implicit any"
  (giving `a` a second, different type is an error), "apply float to int" (`x :: Int = 3.5`), "apply
  string to int", "throw type mismatch" (`x :: Number = "3"`), "throw primitive extended assign" (`y ::
  Int = x` for a `Float` `x`: the subtyping goes one way).

What a user would see if these regressed: `Int`/`Float`/`Number` collapsing into one type, or a
re-declaration passing silently.

### destructive assignment (14) ("destructuring")

Patterns against annotated names: `a :: Int` then `{a, b, c} = {a: 3, b: 5, c: 6}` (accepted) and the
same with `a :: String` (rejected); three annotated names against an object with the matching types
and against one with `b: 1` where `String` was declared; `[a, b, c] = [1, 2, 3]` with `a :: Int`
(accepted), with `a :: String` (rejected), with `a :: Int` and `b :: String` (rejected), and the mixed
case `{a, b, c} = [1, 2, 3]` (an object pattern against an array is rejected); a struct value
destructured into `x :: Int, y :: Int` (accepted) and into `y :: String` (rejected); `list :: Int[]`
destructured by `[a, b] = list` with `a :: Int` (accepted) and with `b :: String` (rejected). Two of
them are the `implements` cases: `struct B implements A` then `b :: B = {a: 1, b: 2}` assigned to `obj
:: {a :: Int, b :: Int}` (accepted), and the reverse, `a :: A = {a: 1, b: 2}` assigned to a type that
needs `b` (rejected: `A` has no `b`).

### Struct (17)

Struct declarations in both layouts (`struct Point {` ... `}` and the indented form), nested structs
(`x :: A`, `y :: B`), a struct used as a type, "struct with namespace" (`struct A.B.Point` and `p ::
A.B.Point`), an inline nested member type (`y ::` followed by an indented `a :: A`, `b :: String`),
and the rejections: a member of the wrong type (`y :: String` given `3`, `x :: Int` given `""`), a
member assigned after the fact (`p.x = "hoge"`), function argument mismatches ("throw when function
args mismatch": `f :: Number * String -> String = (n, s) -> a :: Number = s`; "throw pre-defined args
mismatch": `a :: Number -> Number` then a body with `n2 :: String = n`), an object literal with the
wrong member type, a missing member ("throw at lacking of object member": `{x :: Number, y :: Number}`
given `{x: 3}`), and "throw member access error" (`obj.x = ""`). The `* ` syntax for several parameters
(`Number * String -> String`) is the 0.x form; the reference lists it beside `(Number, String) ->
String`.

### Nullable (11)

`a :: Int? = 1`, `= null`, `= undefined` accepted, `= ''` rejected; a struct member `a :: Int?` may be
absent, `null`, `undefined` or `1`, not `''`; `n :: Int? = nn` where `nn :: Int?` accepted; `n :: Int =
nn` rejected (a nullable does not fit a non-nullable). These are the tests for the `?` suffix in the
type grammar.

### Explicit Rules (4)

"type propagation": `a :: Int = 3` then `b = a` gives `b` the type `Int`, so a later `b = "Hoge"` is
rejected ("throw type propagation"). The same through a member: `b :: Int = a.x` for a struct-typed `a`
accepted; `b = a.x` then `b = "hoge"` rejected. This is inference from an annotated value into an
unannotated variable; it is the rule that makes a typo two lines later a type error, and it is also
what gradual typing weakens when the source is `Any`.

### Function (27)

Function types written before the arrow and in annotations: `f :: Int -> Int = (n) -> n`; a struct
parameter destructured in the parameter list (`getX :: A -> Int` with `({x, y}) -> x`, accepted; with
`-> String`, rejected); an array parameter destructured (`getX :: Int[] -> Int` with `([x, y]) -> x`,
and the two rejections `-> String` and `String[] -> Int`); `f :: Int -> Int = (@n) ->` with a typed
body `n :: Int = 1` then `n`; the gradual case described above; "typed function" with parameter and
return annotations (`(n :: Number) :: Number -> n * n`) with and without a declared type on the name;
assigning a typed function to another typed name; return-type mismatches (declared `-> String`, body
`n * n`; the test is present twice, verbatim, "typed function return type error" at two places: a
duplicate to delete); two- and three-parameter types in both spellings (`Number * Number -> Number`,
`(Number, Number) -> Number`), with annotated and unannotated parameters; "typed function mismatching
application" (`f :: Number -> Number = 3` and `= {}`); "throw function return type mismatch" (`f0 :: ()
-> Number = () :: Number -> ''`); inference from a call (`f = (n :: Int) -> n * n` then `n :: Int =
f(3)`); and four "splats" tests: `f :: Int... -> Int[]` accepts `f 1, 2, 3` and rejects `f 1, '', 3`; `f
:: String * Int... -> Int[]` accepts `f '', 1, 2, 3` and rejects `f '', '', 3`. A commented-out test
(`f = (n :: Number) :: String -> n * n` without a declared name type) sits here as a reminder that the
return annotation alone was not checked in 0.x.

### FunctionApplication (13)

Call sites: `n :: Int = f 4` for `f :: Int -> Int`; `(f "hello")` rejected; `x :: Int = (f 3)`
accepted, `y :: String = (f 3)` rejected; curried types `f :: Int -> Int -> Int = (n) -> (m) -> n * m`
with `f2 :: Int -> Int = f(2)` and `n :: Int = f(2)(3)` accepted, `f("")(3)`, `f(2)("")` and `n ::
String = f(2)(3)` rejected; a curried type whose inner function takes two parameters (`Int -> Int *
String -> Int`), declared on one line and on two, and called `f(1)(2, 'hey!')`.

### BinOps (6), Void (2)

`(3 + 3 * 6) / 2` is a `Number`, `3 + 5` an `Int`, `3 + 5.5` a `Float` (and not an `Int`: "throw BinOps
Int * Int -> Int"), `"hello" + "world"` a `String`, `"" + 3` is not a `Number` ("miscast BinOp": string
concatenation wins, as in JavaScript). `nf :: () -> () = -> setTimeout (->), 100` and the `Void`
spelling: a function declared to return nothing may return anything (`setTimeout` returns a handle).

### Array (10), Range (8)

`arr :: Int[] = [1, 2, 3]` accepted, `[1, 2.1, 3]` rejected for `Int[]` and accepted for `Float[]`; an
array of struct literals including a variable of the struct type; an array of objects that have *more*
members than the struct (`S[]` with `{x: 1, y: 2}` accepted: extra members are fine) and one with
*fewer* (rejected); `Int?[]` accepts a nullable element and `null`, `Int[]` rejects both. Ranges: `[1..10]`
is a `Number[]` and an `Int[]`, fits `Int[]?` and `Int?[]?` (and those accept `null`); `list :: Number[]
= 1` and `list :: String[] = [1..10]` rejected (the latter is misnamed "throw function return type
mismatch").

### For (10, 2 skipped)

Comprehensions as typed values: `list :: Number[] = for i :: Number, n in [1..3] then i` (an annotated
loop variable), `for key, val of {...}` producing `1`s, a struct-typed list built in a loop, `Int?[]` from
a loop whose body is an `if` without `else` (the missing branch is `undefined`, which fits `Int?`), `Int[]`
from an `if`/`else` with two numbers; rejections when the body is `i` but `Point[]` was declared, when
`String[]` was declared for numbers, and the accepted `for key :: String, val :: Number of` form.

### if (14, 5 skipped), Return (6, 1 skipped), Switch (5, 1 skipped)

`if`/`else if`/`else` as a typed value with every branch an `Int` (accepted) or a mix of `Int` and
`Float` under `Number`; object-literal branches with growing member sets under `{x :: Number}`
(accepted: each branch has at least `x`) and under `{x :: Number, y :: Number}` (rejected: the first
branch lacks `y`) and under `{x :: String}` (rejected); "if expr without altenative": `n :: Int? = if
true then 1` accepted in block and one-line form, `n :: Int = if true then 1` rejected (the missing
`else` is `undefined`), `n :: Int = if true then 1 else 1` accepted. Returns: a function declared `Int
-> Int` with three `return` statements of `Int` (accepted), `Int -> Int?` with `return null` (accepted),
`Int -> Int` with `return null` (rejected), `f2 :: () -> Int = -> return 3` (accepted), `() -> Number`
returning `""` (rejected). Switch: `String?` from a `switch` without `else` (accepted), `Number` from
mixed `Int`/`Float` branches, `{x :: Int}` from object branches, `String` from three string branches.

### Class (9), constructor (6, 1 skipped), classProtoAssign (6, 1 skipped), MemberAccess in class (6), Extends (8, 1 skipped)

Member declarations in a class body (`name :: String`), nested classes `class A.B.C` whose instance
members are read with the declared type (`n :: Int = abc.name` accepted; `n :: Int` for a `String`
member rejected), "throw double assignment" (`name :: String` then `name :: Int` in one class; uses
`shouldBeError`), static members `@name :: String` read as `A.name` (accepted) and as `Int` (rejected),
inherited statics `B.foo` after `class B extends A` (accepted and rejected forms). Constructors: a
`constructor :: String -> ()` annotation with a matching `(name :: String) ->` (accepted), `() -> ()`
with `() ->`, a mismatching `(name :: Int)` (rejected), "this member access" (`@name = name` where both
are `String`), "throw member assignment" (`@name = 3` for a `String` member). Prototype assignment:
`f :: Int -> Int` with `f: (n :: Int) -> n` accepted, with `(n :: String)` rejected; "throw pre-defined
args mismatch in class" (`@text = n` where `text :: String` and `n` is `Number`); "bound function"
(`setTimeout =>` with `@name = ''` accepted, `@name = 1` rejected: `@` inside `=>` is the instance).
Member access: `@foo = 3` in the constructor and in a method for `foo :: Number`, `@foo = ''` rejected;
"receive this" (`f: (@x) -> 3` with `x :: Int`, with the method type `Int -> Int`, and `x.f ""`
rejected). Extends: an instance of a subclass fits a structural type naming the parent's and the
child's members, three levels deep; it fits the parent's type (`c :: A = new C`); a mismatch in the
parent's member type is rejected; `b1 :: A = new B` and `b2 :: B = new B` both accepted; "down cast"
(`b :: A = new B` then `str :: String = b.a`: reading a parent member through the parent type) and
"extends properties" (`e :: {x :: Int, y :: Int} = new Entity` for `Entity extends Point`).

### Generics (39) and the first, empty "Generics" suite

The first `suite 'Generics'` (line 1347) contains only a commented-out test (`struct Hash<K, V>` with
method types and a mismatched `hash.get 1`); it is an empty describe. The real suite (line 1458):
`struct Id<A>` with `obj :: Id<Int> = {id: 1}`; a dotted generic struct `struct Entity.Id<A, B>` used
with its full name (accepted) and, in the PEG-skipped test, with the bare name (rejected); a wrong
member type for a type argument (uses `shouldBeError`); nested members typed by parameters (`nested ::`
then `a :: A`), a struct as a type argument (`Id<Point>`) with a wrong inner member rejected; a generic
struct whose member is another generic (`id :: Value<A, B>`) with `value :: T` and `value :: U`
variants, and `Id<Value<Int>>`; `list :: T[]` members with a range; generic classes `class C<A>` with
`a :: A`, `f :: A -> A`, a method returning `1` for `A -> A` (rejected), `@a` and `@b` through two
parameters, `new C<Int, String>` giving `c.a` the type `Int` (and `str :: String = c.a` rejected),
constructor annotations with type arguments (`new C<Int>(1)`, `new C<Int>()`, `new C<Int>` and the
rejected `new C<Int>('')`), a method whose return type is a class parameter (`f :: Int -> B` read as
`String` after `new C<Int, String>(1)`), and generic functions: `parseInt<T> :: String -> T` called as
`parseInt<Int> '3'`, `map<T, U> :: T[] * (T -> U) -> U[]` with a comprehension body (accepted), a body
returning `1 for i in list` (rejected: `U[]` promised), and the call `map<Int, String> [1..10], (i) ->
''` assigned to `String[]` (accepted), with a callback returning `i` (rejected) and assigned to `Int[]`
(rejected). `tdd/typecheck/test.spec.mamba` "keeps array types through generic substitution" repeats
the last three in the 2.0 spelling because `../mamba-cookout` tripped over exactly this.

### implements (9), Module (11)

`class Entity implements Size` makes an instance fit `{width :: Int, height :: Int}`; `class Entity
extends Object implements Point, Size`; `e :: {z :: Int} = new Entity` rejected; `struct S2 implements
A.B.C2` (a struct implementing a nested class), with and without a generic parameter (`struct S.T<U>
implements A.B`), each with an accepted and a rejected assignment. Modules: `module X` with `@a :: Int`;
"typecheck in module" (`nop :: Int = 'string'` inside a module is rejected); nested module members read
from outside (`a :: Int = M.N.a` accepted, `a :: String = X.Y.a` rejected), three levels deep; a struct
and a class declared inside a module and used as `X.Y.Z.A` from outside, as a struct type for a
literal, as a structural type for an instance, and as the class type.

### Skipped tests in type-walker.spec.mamba

Twelve under the fast parser. The ten `TODO(type-checker)` skips were added by the resurrection
because 2.0 accepted what 0.x rejected. `todos.md` ("Type checker regressions found by the resurrected
0.x suites") says most of the underlying gaps were fixed the same day ("branch values of `if`/
`consider`/comprehensions, nested `return`s, method return types, constructor annotations, mixed array
literals ...") and that the skips "are to be re-tried one by one against the new rules". Each case was
re-tried by hand with `bin/mamba -c -p --strict` while writing this page; the result is in the last
column.

| Sub-suite | Test | What 0.x asserted | Today (`--strict`) |
|---|---|---|---|
| For | `'for in'` (positive) | `list :: Int?[] = for i in [1..10] then if true then 1 else null` is accepted | **accepted**: un-skip. The skip comment ("rejected by 0.x, accepted by 2.0") does not fit this test: it is a positive test; it was presumably skipped because 2.0 rejected it at the time |
| For | `'for in'` (negative) | the same loop with `else ''` is a TypeError | **rejected** ("list is declared as Int?[], but this value is Mixed[]"): un-skip |
| if | `'if expr'` | `n :: Int = if true then 1 else if false then '' else 3` is a TypeError | **rejected** ("n is declared as Int, but this value is Mixed"): un-skip |
| if | `'throw if return type mismatch'` | `a :: Number = if true then 3 else ""` | **rejected**: un-skip |
| if | `'throw target mismatch'` | `arr :: Number[] = (i for i in [1,2,""])` | **rejected** ("Mixed[]"): un-skip |
| Return | `'return'` | `f :: Int -> Int = -> if true then return ''` ... `return 1` | **rejected** ("expected Int, but this value is Mixed"): un-skip |
| Switch | `'Switch'` | `x :: String = switch true` with a `'foo'` branch and a `1` branch | **rejected**: un-skip |
| Class / constructor | `'throw unmatched constructor arguments'` | `constructor :: String -> ()` with `constructor: (name :: String, foo :: Int) ->` (one parameter declared, two written) | **accepted**: still open. The arity of a constructor is not compared with its annotation |
| Class | `'throw return type in class'` | `f :: Number -> Number` with `f: (n) -> @text = n.toString()` (the body's value is the `String` assigned) | **accepted**: still open. The value of a method body ending in an assignment is not checked against the declared return type (the sibling "throw pre-defined args mismatch in class", whose body ends in `1` after a bad member assignment, is rejected for the member, not the return) |
| Class / Extends | `'throw down cast'` | `b :: A = new B` then `str :: String = b.b` (reading a child member through the parent type) | **rejected** ("A has no member b", MS2009): un-skip |

The two remaining skips predate the port (they were `test.skip` in 0.x, no comment):

| Test | What it asserts | Today |
|---|---|---|
| `'throw return type mismatch'` (negative) | `arr :: Number[] = ("" for i in [1,2,3])` is a TypeError | **rejected** ("arr is declared as Number[], but this value is String[]"): un-skip |
| `'throw return type mismatch'` (positive, misnamed) | `arr :: Number[] = (i for i in [1,2,3])` is accepted | **accepted**: un-skip (and rename) |

So nine of the twelve can be un-skipped now, which would turn the CHANGELOG's claim that "the value
of an `if`, `consider` or comprehension must agree with the annotation in every branch" into tests in
this file instead of only in `tdd/lang/types.spec.mamba`; two record real gaps (constructor arity,
return type of a method whose body ends in an assignment) that belong in `todos.md` by name; and
`todos.md`'s own count ("nine") and the commit message are off by one. The PEG-only generics skip is
the thirteenth under `MAMBA_PARSER=peg` and goes away with that parser.

### Discarded or changed tests

Only the gradual-typing case ("assign function with an untyped (Any) body is accepted"), described
under "What the resurrection changed". No test was deleted from the file; the commented-out tests
("typed function return type error" without a name type, "throw target mismatch" for a `for ... of`
with a `String` value, "throw destructive assignment" in a class, "throw generics object") were already
comments in 0.x.

## type-checker.spec.mamba — `suite 'TypeChecker'` / `'isAcceptable'` (1 test)

**Covers**: `isAcceptable(scope, left, right)` from `lib/type-checker`, the relation the walker asks
when a value of type `right` is assigned to a slot of type `left` (coverage row "Type annotations,
structs, generics" names this file).

"float accept int": with a fresh `Scope` initialised by `initializeGlobalTypes`, an identifier node
typed `Float` accepts one typed `Int`. The `setup` hook builds `@scope`, which is why the harness shares
`this`. One test is thin cover for the relation; the walker suite exercises it indirectly in every
rejection. The `acceptable = (l, r) -> isAcceptable @scope, l, r` helper at the top is defined and never
used.

**Changed by the port**: only the `require` paths (`../lib/...` to `../../lib/...`).

## repl.spec.mamba — `suite 'REPL'` (16 tests, 2 skipped)

**Covers**: `lib/repl` (`Repl.start`), the interactive `mamba` with no file argument (reference
"`mamba`"). Two mock streams stand in for the terminal: `MockInputStream.emitLine` pushes a line of
input, `MockOutputStream.lastWrite n` returns the n-th most recent write without its trailing newline.
The history file is `tdd/legacy/coffee_history_test` next to the spec, deleted on process exit.

**The tests**

- "starts with the mamba prompt": the first write is `'mambaScript🐐>> '` (`src/repl.mamba`:
  `opts.prompt or= 'mambaScript🐐>> '`).
- "writes eval to output" (`1+1` prints `2`), "comments are ignored" (`1 + 1 #foo`), "output in
  inspect mode" (`"1 + 1\n"` prints as `'1 + 1\n'`, i.e. `util.inspect`), "variables are saved" (`foo =
  "foo"` then `"#{foo}bar"`), "empty command evaluates to undefined" (an empty line prints a fresh
  prompt and nothing else: the two most recent writes are both the prompt).
- "ctrl-v toggles multiline prompt": a Ctrl-V keypress switches the prompt to `'------------->> '`
  and a second one back to the normal prompt. "multiline continuation changes prompt": in multiline
  mode an empty line shows `'..............> '`. "evaluates multiline": `do ->` and an indented `1 + 1`
  entered in multiline mode evaluate to `2` when the mode is left (`cursorTo`/`clearLine` are stubbed
  because the REPL redraws the line).
- "variables in scope are preserved" (`a = 1`, `do -> a = 2`, `a` prints `2`: the REPL compiles each
  line in a persistent scope, `persistScope: yes` in CHANGELOG "Changed"), "existential assignment of
  previously declared variable" (`a = null` then `a ?= 42`), "keeps running after runtime error" (`a =
  b` prints a `ReferenceError: b is not defined`, `a` is then also undefined, `0` still evaluates).
- "reads history from persistence file" (a plain `test`, not `testRepl`: writes `0\n1\n` to the
  history file, starts a REPL, expects `repl.history` to be `['1', '0']`, newest first), ".history
  shows history" (sets `repl.history`, enters `.history`, expects the entries printed oldest first).

**Skipped** (both pre-existing in 0.x, comment "# Fails in node <= 0.8.")

- "writes history to persistence file": after entering `2` and `3` the file contains `2\n3\n`.
- ".clear clears history": after `0`, `1` the file is `0\n1\n`, and after `.clear` it is `.clear\n`.
  The test also creates a second REPL inside `testRepl`, which the harness would not close.

The comment is a decade stale (Node 18 is the floor). Both depend on the history file being flushed
synchronously by the REPL's write stream, which the mock streams do not guarantee; they were not
re-tried for this page. They are the only tests of history persistence, so the write path is unproven.

**Changed by the port** (`7109876d`, then `4e1a362`)

- `testRepl` used to start the REPL *outside* the test (`repl = Repl.start ...` then `testFn desc, ->
  fn input, output, repl` then `repl.emit 'exit'`), which worked under mocha's synchronous registration
  but under jest ran the body after the REPL had already exited and the history file descriptor was
  closed. It now starts the REPL inside the test body and closes it in a `finally`.
- `'tcoffee> '` became `'mambaScript🐐>> '` in three places (the REPL prompt is the product's name;
  CHANGELOG: "the REPL prompt is `mambaScript🐐>> `"). The cost is cosmetic only.
- `repl.rli.history` became `repl.history` (three places): today's Node REPL exposes `history` on the
  server object, not on an `rli` sub-object.
- Commit `4e1a362` ("REPL: Ctrl-V multiline mode and .history work (the legacy tests had been masked
  by a return inside finally)") restored the two assertions that had been commented out with `# FIX
  LATER` (`'------> '` became `'------------->> '`, `'...... '` became `'..............> '`), renamed
  "starts with coffee prompt" to "starts with the mamba prompt", and corrected the write offsets
  (`lastWrite 1` became `lastWrite 0` for the first prompt; `lastWrite 2` became `lastWrite 1` after an
  empty line) because the fixed REPL no longer writes a stray empty line. Before that commit the two
  multiline tests passed vacuously, so "the REPL has a multiline mode" was untested from the
  resurrection until the fix.

**A small housekeeping note**: `tdd/legacy/coffee_history_test` is committed to git (added by
`7109876d`) although the suite writes and deletes it; its committed content (`1\n2\n3\n.history\n`) is
what ".history shows history" leaves behind. The tests pass with or without it, and the tree stays
clean after a run, but a fixture the tests generate should not be tracked.

## Summary of this area

| Suite | Tests | Skipped | Changed by the port |
|---|---|---|---|
| type-walker | 281 | 12 (13 under PEG) | every parse in error mode; fresh `Scope` per test; one test turned gradual; ten `TODO(type-checker)` skips; one PEG-only skip |
| type-checker | 1 | 0 | require paths |
| repl | 16 | 2 | REPL started inside the test; prompt; `repl.history`; multiline assertions restored |
| **total** | **298** | **14 (15 under PEG)** | |

Nine of the twelve type-walker skips pass by hand today and should be un-skipped; two name real gaps
(constructor arity against its annotation; a method body that ends in an assignment is not checked
against the declared return type); the acceptance half of the file is only verified by a
`MAMBA_TYPECHECK=error` run that CI does not perform.
