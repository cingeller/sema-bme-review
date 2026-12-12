# SEMA collaboration and release

- Gemini submits navigation, styles and frontend assets to `ui-redesign`. Shared course HTML can contain both presentation and teaching content, so keep visual edits limited to presentation tags and links.
- ChatGPT submits public-ready teaching changes to the course review branch, currently `review/bme5110-visual-audit`. Material that needs private review stays in the private source repository on `content-review`. Follow the existing publication allowlist in CONTENT_HANDOFF.md when promoting private content.
- Codex fetches both branches, integrates the reviewed changes on `preview/integration`, and checks the same routes used from the homepage. Resolve any shared HTML edits by preserving the reviewed teaching text and verified design changes. Keep learning URLs and section anchors stable.
- The Windows desktop preview serves the integration checkout. Its existing archive links to the exam sheet viewer. A local-only server supplies the private PDFs and page images. No private file belongs in the public checkout.
- Once a release is approved, merge the approved integration changes into `main`. GitHub Pages deploys on changes to `main`. Verify the website directly from the normal homepage after deployment. A push to a review or design branch alone does not deploy the production site.
