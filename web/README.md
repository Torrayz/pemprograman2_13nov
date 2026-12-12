# NewsHub application guide

## Local development

Use Node.js 22+ and run `npm ci`, then `npm run dev` from this directory. `npm test` runs regression tests; `npm run build` creates the deployable `dist/` directory. `npm run format` formats maintained source files.

The app needs no credentials to demonstrate the full editorial workflow. Local demo mode shows a persistent banner and keeps articles under `newshub:demo:articles:v2`. Bookmarks use separate demo/live keys. Sample writing is original demonstration content, not live NewsHub data. Edits are local to one browser profile.

## Optional Supabase connection

Create `.env` from `.env.example`:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-public-publishable-key
```

Restart Vite after changing configuration. Build-time `VITE_` values are public and bundled into the browser. A service-role key must never be used here. Missing, template, or invalid configuration opens the labelled local demo. A configured service that cannot be reached shows an error and a retry action; it does not mix in demonstration articles.

The integration preserves the repository's existing schema contract. No cloud migrations, member provisioning, or live data writes are performed by installing or building this frontend.

### Required table contract

`public.newshub_articles` must expose:

| Column | Expected role |
| --- | --- |
| `id` | Database-generated unique article identifier, normally UUID |
| `slug` | Unique text slug |
| `title` | Required text, application maximum 180 characters |
| `author` | Required display name, application maximum 100 characters |
| `excerpt` | Required summary, application maximum 500 characters |
| `content` | Required plain text body, application maximum 30,000 characters |
| `status` | `draft` or `published` |
| `author_id` | Authenticated creator's user ID |
| `created_at` | Database-generated creation timestamp |
| `published_at` | Nullable timestamp; assigned on publication |

`public.app_memberships` must support a unique lookup by `(app_key, user_id)` and expose `role`. NewsHub uses the exact `app_key = 'NEWSHUB'`.

### Required access rules

Enable row level security in the backend. Public/anonymous users may select published articles only. A logged-in owner, admin, or editor assigned to `NEWSHUB` may read drafts and create/update articles. Owner/admin may delete; an editor may not. Users should be able to read their own membership record but must not be able to assign or upgrade their role from the browser.

The frontend honors these rules in its controls, but database policies are the enforcement boundary. Mutations request the affected row back so a zero-row update/delete cannot be reported as success. Database defaults, uniqueness, status constraints, and field length validation should be enforced in the backend as well.

For a new Supabase project, provision this contract and RLS through a trusted database administrator. The original repository referenced an existing shared `torray-workspace` schema; this release intentionally does not apply replacement policies to that shared project.

### Account setup

Use Supabase Auth to provision a writer, then assign the user a NEWSHUB owner/admin/editor membership through a trusted operator. No registration or role-escalation endpoint is exposed. Credentials, database keys, and memberships are not included in this repo.

## Routes and links

- `/`: journal and studio entry.
- `?demo=1`: isolated local demo even when the deployment has Supabase configured.
- `#articles`: journal anchor.
- `#artikel/<id>`: opens a published article reader after articles load. Editors can also open accessible drafts.

Demo links for user-created articles only work in the browser where those articles exist; the share action explains that limitation. Bookmarks are browser-local in both modes and do not claim cloud synchronization.

## Deployment

For Vercel choose this `web` directory as the project root. `vercel.json` defines the build and output directory and basic response headers. Set the two public environment values for live mode and deploy after verification. The historical PHP files at the parent directory do not participate in the deployment.

For other static hosts, serve `dist/`. Hash reader URLs need no route rewrite. The current public asset paths assume the app is served at the host root; set a Vite base and adjust root-relative favicon paths before deploying under a subdirectory.

## Operational limits

- Live authentication, RLS, mail delivery, member roles, database availability, and backups require the configured Supabase service. A local build cannot establish those guarantees.
- The journal currently loads the backend's returned article list and paginates client-side in groups of six. For larger catalogues, add server pagination/search and total counts before exceeding the backend's configured row limit.
- Content is rendered as plain text paragraphs. HTML is never injected from articles. Image uploads and rich text are not presented as available features.
- DM Sans and DM Serif Display are bundled locally through Fontsource packages under their SIL Open Font Licenses, with system/Georgia fallbacks. No Google Fonts request is needed. Cover artwork, icons, and favicon do not depend on external image URLs.
- Drafts are saved when the user explicitly chooses save. Unsaved changes have a discard/unload guard; they are not silently autosaved or synchronized.
