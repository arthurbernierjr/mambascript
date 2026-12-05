# Brief: writing the mambascript.org docs pages (Language Basics / The Hard Parts / Fancy Stuff / Reference)

Site repo: <workspace>/mambascript.org (commit as you go, there only; another agent
ports the generator under build/ at the same time: never touch build/, package.json or legacy/). The
registry SITEMAP-AND-USER-STORIES.md lists every page with its ID, URL, template and SOURCE: read the
whole registry first, then write the pages assigned to you as content/docs/<tier>/<slug>.md where <slug>
is the last URL segment (e.g. /docs/basics/forevery/ -> content/docs/basics/forevery.md).

Sources of truth (compiler repo <workspace>/mambascript, read-only):
docs/reference.md (every construct next to its JavaScript), README.md (keyword table), docs/coverage.md,
docs/vs-typescript.md, the specs under tdd/lang (each `it` is a verified fact: use them for "Where it
breaks"), tdd/course and tdd/ydkjs (their `# differs from JavaScript:` comment lines are the raw material
for the Hard Parts), book/src (Smooth MambaScript, CC-BY: adapt with attribution), the skill
skills/mambascript/SKILL.md + reference.md (idioms, pitfalls, fancy slugs), tdd/AUTHORING.md (the
JavaScript -> MambaScript table and pitfalls). coffeescript.org's reference may be adapted with
attribution (MIT); You Don't Know JS may only be cited and linked (CC BY-NC-ND): never reproduce its
text or code; write original explanations.

## The page template (T-DOC), in this order, every section present
```
---
title: <Title>
section: docs
tier: basics | hard-parts | fancy
description: <one sentence, no JavaScript assumed>
sessions: [<course session ids this page teaches into, e.g. 3.2, 3.7>]
go-deeper: [<"YDKJS: <book> ch<N> — <url>">, <"MDN: ..." >, <"Book: <chapter>">]
---
# <Title>

<Plain-English summary: two to four sentences a learner with no programming background can follow.>

> **If you already know JavaScript:** <the JavaScript equivalent in one or two sentences.>

## Syntax
<the forms, as a short list or table>

## Examples
```mamba
<a complete, runnable program (the site build compiles it with --strict under both parsers and shows
the compiled JavaScript beside it, so do not paste JavaScript yourself)>
```
<one sentence saying what it prints or does>
<two to five examples, from the simplest to a realistic one; the realistic one uses a Super Coder
course theme where natural (orders, guilds, players, menus)>

## Where it breaks
<the quirks and traps, each as a bold lead-in and a runnable example of the trap and the fix; draw on
the `it` names of the relevant tdd/lang spec and the `# differs from JavaScript` lines>

## In the course
<which sessions use this (ids and titles from content/learn/PLAN.md); one line each>

## Go deeper
<YDKJS chapter link with the line "You Don't Know JS by Kyle Simpson, CC BY-NC-ND 4.0" when cited;
MDN page; Smooth MambaScript chapter; the reference heading in /docs/reference/>
```
Fancy-tier pages add, right after Syntax:
```
## Readable alternative
<the plain form side by side, and the exact comment the agent skill writes above the fancy form:
`# fancy: <slug>: <sentence> (https://mambascript.org/docs/fancy/<slug>)`>
```

## Rules
- Every ```mamba block must compile: check each with `cd <workspace>/mambascript && bin/mamba -c -p --strict /tmp/x.mamba` and `bin/mambascript --js --bare --strict --parser peg -i /tmp/x.mamba`; run the ones that print (`bin/mamba /tmp/x.mamba`) and put the real output in the sentence under them. Use `present` for output. Mark a non-runnable fragment with ```mamba fragment.
- MambaScript words over symbols everywhere (`==`/`!=` compile to strict comparisons; `===` is an error); the style guide (content/docs/reference/style-guide.md) applies to every example.
- No prose about JavaScript inside the main text except the aside; the reader may never have seen JavaScript. Define each term the first time.
- Length: Basics pages 600–1200 words plus examples; Hard Parts 1200–2500 words plus examples (the deep pages: YDKJS depth, in your own words); Fancy pages 500–900 words plus examples. Never pad; never summarise where the source has more.
- Cross-links: /docs/<tier>/<slug>/ URLs from the registry only; /learn/<n-m-slug>/ for sessions (slugs as in content/learn/PLAN.md, lowercase with hyphens, e.g. /learn/3-1-mana-basics/; the Unit 3 additions are 3.7–3.19 in the table's order); /book/<nn-slug>/ for chapters (lowercase kebab of the chapter title, e.g. /book/03-functions/).
- When a fact about the language surprises you, verify it with the compiler before writing it. If the compiler disagrees with docs/reference.md, trust the compiler, write what it does, and note the discrepancy in your final report.
- Commit after each page (`git add <the file> && git commit -m "docs: <tier>/<slug>"`): add only your own file.

Final report: pages written (slug, word count, number of examples), facts verified against the compiler that surprised you, discrepancies found with docs/reference.md, pages you could not complete and why.
