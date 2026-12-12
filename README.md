# NewsHub — Journal & Editorial Studio

A complete Indonesian reading and writing experience: a warm editorial journal, saved reading list, and an accessible article studio. Built with React, Vite, and an optional Supabase backend.

**The maintained application is [`web/`](web/README.md).** The PHP/MySQL files at the repository root are preserved coursework history, not the Vercel entry point.

## Run the current app

Requires Node.js 22 or newer.

```bash
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite. No account, database, or environment file is needed to explore the demo.

## What works

- Responsive journal with original editorial cover artwork, featured article, and readable full article dialogs.
- Search across title, author, summary, and body; chronological/alphabetical sorting; saved reading list.
- A local demo studio: create, edit, preview, save drafts, publish, and delete articles. Changes survive page reloads in the same browser.
- Drafts remain outside the public journal. The studio shows publication counts from actual current data.
- Field validation, reading time, word count, publication timestamps, discard confirmation, delete confirmation, and a deliberate reset action.
- Keyboard accessible dialogs, restored focus, reduced motion support, loading/error/empty states, and retry actions.
- Supabase email/password login and `NEWSHUB` membership checks when public configuration is provided. Owner/admin/editor can write; owner/admin can delete. The server's RLS policies enforce authorization.
- Production build, deterministic dependency lockfile, focused domain tests, source formatting, and GitHub Actions checks.

## Demo and live data

The clearly labelled demo opens automatically when Supabase is not configured. It contains original sample articles, never imported user articles. Demo content and bookmarks live in the current browser; this is not account-based cloud synchronization. Clearing browser storage removes local changes.

To use the existing Supabase integration, copy `web/.env.example` to `web/.env` and supply a public project URL and public publishable key. Configure the database and memberships described in [the application guide](web/README.md). **Never put a service-role key in a frontend variable.**

On a configured build, append `?demo=1` to open the isolated local demo. It does not read or write the live article table. There is no silent fallback from a failed live request to sample data.

## Verify

```bash
cd web
npm test
npm run format:check
npm run build
npm run preview
```

The Node tests cover draft visibility, full text search, sorting, saved filtering, validation, publication dates, corrupt local data recovery, and article utility behavior. Browser review should also cover creating a draft, publishing, reloading, bookmarking, deleting, and mobile keyboard navigation. Supabase end-to-end checks require configured infrastructure and an authorized test account.

## Deploy

For Vercel, set **Root Directory** to `web`. The included `web/vercel.json` specifies `npm run build` and `dist`. Supply the two public Supabase environment variables for live mode; omit them for the demo. The build uses hash-based reader links and needs no server-side route rewrite.

Existing project URL: [newshub-torray.vercel.app](https://newshub-torray.vercel.app). Repository changes appear there only after the relevant deployment runs.

## Repository structure

```text
web/                    Maintained React application
  src/components/       Accessible reader/editor UI pieces
  src/data/demo.js      Clearly labelled sample writing
  src/lib/articles.js   Search, validation, dates, local-data checks
  tests/                Node domain regression tests
  public/               Local branding assets
process/                Historical PHP/MySQL implementation
setup/create_database.sql  Historical MySQL schema
```

## Historical PHP coursework

The root `index.html`, `add-article.html`, `edit-article.html`, `script.js`, `styles.css`, and `process/` belong to the original separate application. They are not bundled into the React build. To run that reference, use PHP 8.1+ with `mysqli` and `mbstring`, MySQL 8+, import `setup/create_database.sql`, and configure:

```text
DB_HOST=127.0.0.1
DB_NAME=artikel_db
DB_USER=newshub_user
DB_PASSWORD=<private password>
NEWSHUB_ADMIN_PASSWORD_HASH=<password_hash output>
```

Generate the password hash privately with PHP's `password_hash`, then run `php -S localhost:8000` from the repository root and open `process/login.php`. This historical implementation is not supported by static hosting. No historical MySQL article data is bundled or automatically migrated.

## Author

Tri Puji Antoro · 221011402646
