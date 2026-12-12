# Verification and interface previews

Reviewed on 12 December 2026. The maintained application is `web/`.

## Screenshots

Screenshots show the explicitly labelled demo with fictional editorial content.

- [Desktop, 1440 × 1000](previews/desktop.jpg)
- [Mobile, 390 × 844](previews/mobile.jpg)

## Automated project checks

Run from `web/` with Node.js 22 or later:

```sh
npm ci
npm test
npm run build
npm run format:check
npm audit
```

At review time: all 7 domain tests passed, production build and formatting
passed, and npm audit reported zero known vulnerabilities. The result describes
the committed dependency lockfile, rather than a guarantee about future advisories.

## Independent browser review

The following flows were exercised through the rendered application with
Playwright and Chromium, using an isolated browser context and `?demo=1`:

1. Bookmark an article, filter saved reading, combine with search, show an empty
   result, and reload to verify persistence.
2. Type an entire title continuously and verify editor focus remains stable;
   preview and save a draft with validated content.
3. Exit the studio and confirm draft content does not appear in the public journal.
4. Edit and publish the draft, open the reader, follow its deep link after reload,
   and close the reader with Escape.
5. Render HTML-like text as plain article content, without executing it.
6. Exercise the unsaved-change dialog: continue writing and discard changes.
7. Cancel article deletion, then explicitly confirm deletion and verify the
   journal updates.

No uncaught JavaScript exceptions occurred. Desktop and mobile homepage scans
with axe-core WCAG A/AA rules reported no automatic violations; neither viewport
had horizontal page overflow, broken images, unlabeled controls, or failed
resource requests. This is automated and scenario-based coverage, not a claim
of a complete accessibility certification.

## Scope and release checks

The browser flows exercised demo persistence, not authenticated production
mutations. No real articles, credentials, memberships, or database configuration
were changed. The configured cloud path preserves the existing table and role
contract. Before deploying a different backend, follow `web/README.md` and verify
public versus editor permissions with that backend's own test accounts.

The historical PHP/MySQL coursework was preserved and was not rerun locally;
it is separate from this maintained React release.
