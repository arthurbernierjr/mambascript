# Public-content privacy

Public pages describe the project, the experience and useful learning material. Do not publish personal workspace paths, private project provenance, deployment hosts or port mappings, personal contact details, or real travel and booking information.

- Write dedicated public content. Never automatically publish internal READMEs, handoffs, deployment manifests or operational notes.
- Use fictional examples and reserved example domains. Keep intentional public branding and required third-party attribution intact.
- Inspect screenshots, PDFs, social cards, video frames and metadata as well as text before adding public assets.
- Keep credentials in ignored runtime configuration. Never ship predictable production signing keys or put an active generated key in an example environment file.
- Review staged files and generated output for disclosures. If a disclosure entered Git, include its historical versions and temporary refs in the remediation; do not preserve sensitive values in tracked audit reports.
- Use the repository's configured public no-reply author email for new commits. Never replace third-party contributor identities or license notices.
