# Privacy review — 2026-12-06

The public example pages now use curated project descriptions. Repository inventories, internal operational documentation and private project provenance are excluded. A publication privacy gate checks the entire generated text output, including search and compiled examples. Compiler diagnostics and filename macros use display filenames rather than machine paths.

Confirmed private text and selected media were removed from the current trees and Git history. Local demo signing keys are random; production requires explicit keys. Generator templates retain active keys only in ignored environment files. Intentional public branding and third-party attribution remain intact.

## Verification

| Repository | Reachable text objects scanned | Remaining identified private-data matches |
|---|---:|---:|
| mambascript | 6856 | 0 |
| mambascript.org | 570 | 0 |
| create-mamba-app | 194 | 0 |
| mamba-sites | 81 | 0 |
| mamba-goat-cafe | 115 | 0 |
| mamba-cookout | 60 | 0 |
| mambascript-vscode-extension | 39 | 0 |
| mamba-playground | 32 | 0 |

Gitleaks 8.30.1 returned zero credential findings across all eight rewritten histories. These automated checks cover known patterns and reviewed findings; they are not proof that arbitrary unknown sensitive content cannot exist.

- Site: all 13 gates pass, including privacy and 216 Chromium UI checks.
- Compiler: bootstrap fixpoint, parser parity, strict compatibility and unchanged-output checks pass. The compiler implementation did not change.
- Cafe: security tests pass; the generated full-stack copy also passed its browser and application tests.
- Cookout: 66 tests pass, including secret-handling regressions.
- Generator: all 34 tests pass, including generated applications and synchronization.
- Static examples: 75 tests passed; the final media-only substitutions were followed by a build and 54 behavior tests. Metadata review covered 352 images.

## History cleanup

All eight local repositories were rewritten. The five already-published branches across the compiler, site and editor-extension repositories were updated using exact force-with-lease checks and verified against GitHub. Unpublished release work was not pushed. Local reflogs and superseded objects were pruned, and original-history backup bundles removed after integrity checks.

GitHub cached commit views, forks and other clones are outside this local cleanup. A private support-request draft is available separately; no personal values are included in it. Existing clones must be replaced or carefully rebased so old history is not merged back.

## Course status

Course writing was paused for this remediation. Unfinished lesson drafts are preserved outside the published session directory; they are not release-ready and remain excluded from the built site.
