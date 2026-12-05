# Smooth MambaScript

A free book about MambaScript and programming. No previous programming
knowledge is required. The chapters are programs: every code sample in the
text runs, and the prose that explains it travels along in the comments.

Smooth MambaScript is a MambaScript 2.0 port of **Smooth CoffeeScript** by
E. Hoigaard, which is itself based on **[Eloquent JavaScript](http://eloquentjavascript.net/)**
by Marijn Haverbeke. Both are licensed under the
[Creative Commons Attribution 3.0 Unported License](http://creativecommons.org/licenses/by/3.0/)
and so is this port: you may share and adapt it as long as you give credit
to the authors (see `img/License.text` for the pictures). The cover art is
in `cover/`.

## What is here

| Path | Contents |
|---|---|
| `src/00-Foreword.mamba` … `src/10-*.mamba` | the chapters, in MambaScript 2.0 |
| `src/A1-*.mamba` … `src/A4-*.mamba` | the appendices: language extras, a binary heap and its tests, micro benchmarks, the eight queens, and the script that strips the exercise solutions |
| `src/prelude/` | the learning environment the chapters load: `prelude.mamba` (`show`, `prompt`, `confirm`, `viewURL`, `viewServer`, …), the underscore library, the CoffeeKup HTML template engine, a WebSocket server and the QuickCheck test library (each with its own licence file) |
| `src/04-emails.mamba`, `src/06-Quote.html`, `src/06-RecluseFile.text` | data the chapters read |
| `src/A3-Microtest.py`, `src/A3-Queens.py`, `src/A3-Microrun.cpp` | the same micro benchmarks in Python and C++ |
| `expected/<chapter>.txt` | what each chapter prints |
| `img/`, `cover/` | the book's pictures and covers |

## Running a chapter

From the root of the compiler repository:

    bin/mamba book/src/03-Functions.mamba

Every chapter prints what the book shows at that point. A chapter that
asks a question (`prompt`, `confirm`) answers it with the default when
nobody is at the keyboard; chapters that draw web pages or talk over
WebSockets build the page and say what they would serve. Set
`SMOOTH_LIVE=1` to get the real thing: real randomness, questions you
answer yourself, and servers that listen on their ports:

    SMOOTH_LIVE=1 bin/mamba book/src/00-Foreword.mamba

Without `SMOOTH_LIVE` the prelude seeds `Math.random`, so dice rolls,
random walks and QuickCheck draw the same numbers on every run, and the
chapters use fixed dates. That is what makes the book a test.

## The book as a test suite

`tdd/book/chapters.spec.mamba` runs each chapter in a child process (with
`TZ=UTC` and colours off) through both parsers of the compiler and compares
its output with `expected/<chapter>.txt`:

    npx jest tdd/book

To refresh an expected file after changing a chapter on purpose:

    TZ=UTC NODE_DISABLE_COLORS=1 node bin/mamba book/src/<chapter>.mamba </dev/null > book/expected/<chapter>.txt

then read the new output against what the chapter's prose says it prints.
The chapters are also clean under the strict type checker:

    MAMBA_TYPECHECK=error bin/mamba --strict book/src/<chapter>.mamba

## From CoffeeScript to MambaScript 2.0

The code was moved to the sentence keywords of MambaScript 2.0: `class` is
`blueprint`, `extends` is `inheritsFrom`, `new` is `make`, `instanceof` is
`areYouA`, `switch/when/else` is `consider/when/otherwise`,
`try/catch/finally` is `attempt/onFail/regardless`, `throw` is `panic`,
`for` is `forEvery`, `break/continue` are `bail/keepGoing`, `delete` is
`thanos`, `true/false/null/undefined` are `yes/no/nothing/missing`,
`require/exports` are `grab/share`, and output goes through `present`
(the built-in `console.log`); the prelude's `show` remains for printing
nested objects to a chosen depth. Questions and QuickCheck runs hand back
promises and the chapters wait for them with `waitForIt`, so the callback
chains of the original became straight-line code. Where MambaScript
differs from JavaScript on purpose (there is no loose `==`; `panic 'text'`
throws an Error) the chapter says so in a comment that starts with
`# differs from JavaScript:`.
