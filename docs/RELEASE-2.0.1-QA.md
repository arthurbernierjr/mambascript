# MambaScript 2.0.1 release review

This is a documentation, branding and package-metadata patch. Compiler source is unchanged.
Generated compiler files and golden fixtures are refreshed only for the version header.
The version assertion now compares the compiler's version with package.json.

## Existing parser limitations discovered by the expanded local corpus

The release gate also visits the docs site's generated course downloads. Three files
expose parser metadata differences that were reproduced with the npm-published 2.0.0
artifact, not just a local checkout:

- `actor-blueprints.mamba`: a typed constructor property with a default has different
  MemberAccessOp raw text and source maps between the parsers.
- `breaks.mamba` and `unpack.mamba`: aliased object defaults have different DefaultParam
  columns between the parsers; their generated source maps agree.

For all three files, strict compilation succeeds, emitted JavaScript and observed runtime
output agree between parsers, and each parser's JavaScript, source maps, warnings and
runtime output are unchanged from published 2.0.0, apart from the version header.

These are recorded as three exact-file metadata exceptions in the existing parser
parity exception list. They are not fixed by this release and must not be described as
full AST/source-map parity. Focused semantic regressions cover the two affected forms.
No broader parser exception or skipped release gate was introduced.

This internal review is excluded from the npm package by its public-file allowlist.

## Completed checks

- Full self-hosting build, smoke tests, source parser parity and compatibility gates pass.
  The corpus gate has no unexplained mismatches; the metadata exceptions above remain known.
- Compiler: 117 suites passed; 2,543 tests passed and 42 pre-existing tests skipped.
- Coverage: all 56 features have reference, test and example coverage.
- Linked projects: playground 14 tests, resource API 66 tests under each parser,
  full-stack example 49 tests, and generator 25 tests passed.
- Seven README MambaScript fences compile strictly with identical JavaScript under both parsers.
  The introduction executes with its documented output from an installation of the exact tarball.
- The 77-file tarball includes the logo and excludes internal reviews, handoffs and the historical PDF.
  A focused scan found no private home paths or credential patterns.
- All 68 changed generated compiler/golden files differ only in the version header.
