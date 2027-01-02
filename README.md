# Stonehill Seventh-day Adventist Church Website

Full-stack Next.js App Router rebuild for the Stonehill SDA public website, custom admin console, and Firebase-backed CMS.

## Stack

- Next.js App Router
- React and TypeScript
- Tailwind CSS v3.4.x with the Stonehill color theme
- Firebase Authentication
- Firestore
- Firebase Storage
- Firebase Admin SDK for server-only operations
- Vercel deployment

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create your local environment file:

```bash
cp .env.local.example .env.local
```

3. Fill in `.env.local` with values from your Firebase project and integration providers. Keep Firebase Admin, YouTube, Resend, and seed credentials server-only. Do not commit `.env.local`.

4. Start the dev server:

```bash
npm run dev
```

The `predev` and `prebuild` scripts move `.next` aside before continuing so Next starts from a fresh cache without recursively deleting folders that Windows may have locked. Moved folders are named `.next-stale-*` and are ignored by Git. After stopping Node processes, you can delete stale folders manually or set `CLEAN_NEXT_DEV_CACHE=1` for a one-time forced cleanup.

## Environment Variables

`.env.local.example` documents every expected variable with placeholder values only.

Public Firebase Web App values:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN`
- `NEXT_PUBLIC_SITE_URL`

Server-only deployment routing:

- `ADMIN_APP_URL` — optional base URL for admin invite links when the active
  admin deployment differs from the public canonical domain. On Vercel, invite
  links otherwise use `VERCEL_PROJECT_PRODUCTION_URL` automatically.

Server-only Firebase Admin values:

- `FIREBASE_ADMIN_PROJECT_ID`
- `FIREBASE_ADMIN_CLIENT_EMAIL`
- `FIREBASE_ADMIN_PRIVATE_KEY`

Integration values:

- `YOUTUBE_API_KEY`
- `YOUTUBE_CHANNEL_ID`
- `RESEND_API_KEY`

Scheduled jobs:

- `CRON_SECRET` — protects the daily end-actions job (see "Event and Announcement End Actions"). At least 16 random characters.

Translation:

- `TRANSLATION_DISABLED` — optional; `1` stops calls to Google Cloud Translation (see "Translated content").

Seed values:

- `ADMIN_SEED_EMAIL`
- `ADMIN_SEED_PASSWORD`
- `ADMIN_SEED_NAME`

Local emulator values:

- `FIRESTORE_EMULATOR_HOST`
- `FIREBASE_AUTH_EMULATOR_HOST`
- `FIREBASE_STORAGE_EMULATOR_HOST`

Never prefix server-only secrets with `NEXT_PUBLIC_`. Store Firebase Admin private keys as escaped newline strings, for example with `\n` between key lines.

## Firebase Project Setup

1. Create or select a Firebase project.
2. Register a Web App and copy its config into the `NEXT_PUBLIC_FIREBASE_*` values.
3. Enable Firebase Authentication. Email/Password is required for the seed admin path.
4. Create a Firestore database.
5. Create or confirm the default Firebase Storage bucket.
6. Create a Firebase Admin SDK service account for local server scripts and Vercel server runtime.
7. Register the Web App in Firebase App Check with reCAPTCHA and set `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`.
8. Review Firestore and Storage rules from `firestore.rules` and `storage.rules` before deploying rules.

Firebase Admin credentials must only be used in `.env.local`, Vercel environment variables, or other trusted server environments. Do not commit service account JSON files.

### Firebase Rules Deployment

This repository includes `firebase.json`, which points Firebase CLI deploys at `firestore.rules` and `storage.rules`.

Authenticate and select a project before deploying rules:

```bash
firebase login
firebase use --add
```

If you do not have a `.firebaserc` alias configured, pass the project explicitly:

```bash
firebase deploy --only firestore --project your_project_id
firebase deploy --only storage --project your_project_id
```

With a selected alias, the shorter commands also work:

```bash
firebase deploy --only firestore
firebase deploy --only storage
```

Do not deploy rules to production until public write paths, including form submissions, have been reviewed with App Check and abuse protection in mind.

### Rate Limiting

Public forms (`POST /api/forms`, 5 per 10 minutes) and the invite endpoints (`/api/admin/users/invites/lookup`, 30 per 15 minutes; `/accept`, 10 per 15 minutes) are rate limited per client IP by `lib/rateLimit.ts`. Counters are stored server-side in the `rateLimits` Firestore collection (clients are denied by the catch-all rule) so limits hold across Vercel instances and cold starts. Keys are SHA-256 hashes; raw IPs are not stored. If Firestore is unavailable the limiter fails open and logs a warning.

One-time setup: enable a TTL policy so expired windows are deleted automatically. In the Google Cloud console go to **Firestore → Time-to-live**, create a policy for collection group `rateLimits` on field `expiresAt`, or run:

```bash
gcloud firestore fields ttls update expiresAt --collection-group=rateLimits --enable-ttl --project your_project_id
```

Without the policy the limiter still works correctly; old counter documents simply accumulate.

### App Check Local Development

App Check is initialized in the browser when `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY` is set. For localhost testing, use Firebase's debug token flow rather than adding `localhost` to reCAPTCHA allowed domains.

1. Set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN="true"` in `.env.local`.
2. Start the dev server and open the app in a browser.
3. Open DevTools Console and copy the printed App Check debug token.
4. Firebase Console → App Check → Apps → StonehillChurch Web App → Manage debug tokens.
5. Register the token, then refresh localhost.

Do not set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` in production. Production builds ignore it.

The reCAPTCHA v3 key must list every domain the site is served from, including `stonehill-church.vercel.app` while the site runs there. Otherwise visitors get no token and enforce mode would reject every submission.

### App Check on Public Forms

`POST /api/forms` writes through the Admin SDK, which bypasses Firestore rules, so it verifies App Check itself. Public forms send the token in the `X-Firebase-AppCheck` header, and `lib/appCheck.ts` verifies it. `APPCHECK_FORMS_MODE` controls the rollout:

| Mode | Behavior |
| --- | --- |
| `monitor` (default) | Verify; log `[appCheck] forms: missing/invalid token` warnings; never block. |
| `enforce` | Reject submissions without a valid token with HTTP 401. |
| `off` | Skip verification. |

Rollout: deploy with the default and watch Vercel function logs for `[appCheck] forms:`. Verified submissions log `valid token.` and others log a warning, so an empty result means no submissions, not success. Then set `APPCHECK_FORMS_MODE=enforce` in Vercel production once real visitors' submissions are consistently verified. A few warnings from bots are expected and are the point.

### Event and Announcement End Actions

Events and announcements have a "When it ends" setting: *Keep as is* (default), *Set as draft*, *Archive* or *Move to Trash*.

- **When an item ends:** a single event at its end time, or at the end of its day (Central) when it has none; a recurring event after its last occurrence (a series with no end date never ends); an announcement when its End Date is over.
- **Website:** an ended item with an end action leaves the website at once (lists, its own page, the sitemap), before its status changes.
- **Status:** `GET /api/cron/end-actions` changes the stored status. Vercel runs it daily at 06:05 UTC (shortly after midnight Central) from `vercel.json`, with `Authorization: Bearer $CRON_SECRET`; without `CRON_SECRET` it returns 401 and changes nothing. Opening the Events or Announcements list in the admin also applies anything overdue.
- **Once only:** each end action runs once and is logged (Dashboard → Recent Activity, by "Automatic"). Restoring or republishing an item keeps it as the editor left it; changing its dates, repeat rule or end action lets the action run again at the new end.
- **Trash:** trashed items are hidden everywhere and listed under the Trash filter of the admin list, with Restore (back to draft) and Delete permanently. Nothing is deleted automatically.

To run the job by hand: `curl -H "Authorization: Bearer $CRON_SECRET" https://<site>/api/cron/end-actions`.

### Page Builder workspace

The Pages and Ministries editors (`components/admin/page-builder/PageBuilderShell.tsx`) and the built-in page content editor share one workspace.

- **Layout:** a toolbar that stays visible, tabs (Page Builder, Content Details, SEO & Metadata, Page Settings; field-to-tab mapping in `lib/pageBuilderWorkspace.ts`), and in the Page Builder tab three panels: `StructureNavigator.tsx`, `BuilderCanvas.tsx` and `BuilderInspector.tsx` (groups from `InspectorGroup.tsx`). Below 1024px the side panels are drawers. All tabs edit the same state, so switching never loses input.
- **State and undo:** `PageBuilderContext.tsx` keeps an edit history (up to 100 steps). Field and settings edits within 800 ms merge into one step; structural changes (add, delete, move, duplicate, hide) are always their own step. "Unsaved changes" compares the current state with the last saved one, so undoing back to it reads as saved. Undo covers everything in the editor (builder, details, SEO, settings) but not what is already saved on the server.
- **Sections:** optional `name` (editor-only label) and `hidden` (left out by `PageBuilderRenderer`, and its podcast feeds are not fetched) on `PageBuilderSection`; accepted by the schema and kept by `normalizePageBuilderDocument`. Older documents need no migration.
- **Saving:** one save at a time; a failed save keeps all changes. Existing documents stay in the editor after saving; a new document goes back to the list (it has no edit address until it is created). Live custom pages keep using page drafts for Save Draft.
- **Autosave:** `autosavePlan` in `lib/pageBuilderWorkspace.ts` decides where it is safe. Built-in pages and live custom pages autosave to their page draft (visitors see nothing until publish); custom pages and ministries that are not published autosave in place, always keeping their saved status, so choosing "Published" is never applied by autosave. Published ministries and new documents do not autosave (a save would change the live page or create a record). Autosave runs a minute after editing stops, and at least every 5 minutes while editing continues; the toolbar says when it last ran or why it paused (for example a field that needs fixing). Each autosave is an ordinary save, so it also writes an audit-log entry. The editor also keeps a copy of unsaved work in the browser's localStorage (`stonehill:pb-recovery:…`, removed after a successful save) and offers it back when the page is opened again.
- **Canvas:** blocks are drawn by the public renderer (`PublicBlockRenderer` in `PageBuilderRenderer.tsx`), so the canvas matches the site; editor warnings (`blockWarnings.ts`) show as chips under the block. Image and video blocks render with `editorFill`, so the editor's resizable frame sets their size and alignment (alignment comes from the block style, as on the site). Spacers get a dashed outline and label (they are invisible on the site). Podcast blocks load their episodes with `previewPodcastFeedAction` (`app/admin/cms/podcastActions.ts`, content:update), which returns the same cached feed visitors get. Empty blocks keep an editor placeholder, and Columns blocks keep an editor frame because each column is a drop zone; the blocks inside are drawn the same way.
- **Block settings:** the Content group, then Typography, Spacing and Background groups (`BlockStyleGroups.tsx`) where they apply, offering only the values `lib/pageBuilderSafety.ts` allows (a stored value outside the list shows as "Custom" and is kept until changed), then **Borders & Effects** (`BlockEffectsGroup` in `BuilderInspector.tsx`): corner radius and shadow for images, corner radius for videos, corner radius, shadow and border for image-style icon boxes, rounded corners for galleries, rounded corners and shadow for carousels.
- **Spacers:** heights are stored as CSS lengths (1, 2, 4 or 8rem). `spacerHeight` also reads the class names older spacers stored (`h-4`/`h-8`/`h-16`/`h-32`, in `height` or `heightDesktop`), which the site used to ignore (always 2rem).
- **Leaving:** closing or reloading the tab, clicking an admin link, the toolbar Back button and the browser Back/Forward buttons all ask first when there are unsaved changes. Back/Forward works by adding one history entry while the form is dirty; leaving inside the admin replaces that entry (`leaveTo`), so one Back from the next screen returns to the editor.
- **Preview:** renders the current state with the public renderer inside an iframe at the chosen width, so the site's responsive styles apply; links inside the preview don't navigate.

### Podcast block

Add Block → **Podcast** lists the newest episodes of a podcast from its RSS feed (`types/pageBuilder.ts` `PodcastContent`).

- **Feed address:** `lib/podcast/feedUrl.ts` accepts only http(s) addresses on named public hosts (no IP addresses, local names, ports or logins). The check runs in the editor, when saving (`getUnsafeUrlsInDocument`) and on every redirect, because the server fetches the address.
- **Reading:** `lib/podcast/server.ts` downloads the feed (8 s timeout, 8 MB limit, redirects followed by hand) and `lib/podcast/feed.ts` parses it with fast-xml-parser. The parsed result (up to 20 episodes) is cached for an hour under the `podcast-feeds` tag; failures are not cached and the block says the episodes can't be shown right now.
- **Rendering:** public pages render page-builder content through `ServerPageBuilder`, which loads the feeds on the server and hands them to the client renderer. The admin canvas shows a placeholder; "Check feed" (`app/admin/cms/podcastActions.ts`, content:update) reads the feed fresh.
- **CSP:** `media-src 'self' https:` lets episodes play from any podcast host. Feed artwork is not shown (images stay limited to the hosts in `img-src`).

### Pages: built-in site pages, drafts and preview links

Every public page has a record in **Pages**. Built-in pages (records with a `systemKey`) are defined in `lib/sitePages/registry.ts`: route, record slug, and default content copied from the original page. Their layout stays in code; the record holds the wording, images, links, search fields and section order (`siteSections`, field lists in `lib/sitePages/sectionTypes.ts`).

- **No record yet:** the page shows its registry defaults, which are identical to the original page. Opening Pages as someone who can publish creates the missing records (Home, About and Our Beliefs adopt their existing records; their old values are kept as a revision).
- **Drafts and revisions:** a draft lives in `pages/{id}/drafts/current`, never on the page record (published records are publicly readable through the client SDK; no rule opens the subcollection). Publishing copies the draft onto the record and keeps the replaced values in `pages/{id}/revisions`.
- **Preview links:** `/api/page-preview?page=<id>&token=<token>` checks the token against a SHA-256 hash stored with the draft (7-day expiry; making a new link or turning it off revokes the old one), turns on Next.js Draft Mode and sets a cookie bound to that page. `/api/page-preview/exit` turns it off. Draft Mode skips the cache for that visitor only.
- **Lists stay dynamic:** events, announcements, ministries, leaders, sermons, resources, slides and popups come from their own collections; the record controls only the wording around them.
- **Managed elsewhere:** church name, logo, address, phone, email, service times, social links and the giving link are under Settings (`lib/siteInfo.ts` holds the fallbacks); header and footer menus are under Menus.

### Translated content (Spanish and Swahili)

Fixed site wording lives in `lib/i18n/messages`. Everything editors write (events, announcements, sermons, ministries, leaders, resources, slides, popups, Pages, menus and the site tagline) is translated with Google Cloud Translation (v3, project from the Firebase Admin credential; the service account needs the "Cloud Translation API User" role).

- **When:** the first time a Spanish or Swahili page needs a piece of text, or when **Translations → Translate everything now** is pressed. Only text whose English changed is sent again; the result is stored in the `translations` collection (one document per item, server-only: no Firestore rule opens it).
- **Editing:** **Translations** in the admin lists every item; an editor (content:update) can correct any field. Corrected wording is kept when the English changes and is marked "Check: English changed" until someone keeps or replaces it. "Translate again automatically" discards a correction.
- **Failures:** if Google cannot be reached the page shows English for that text and tries again on a later render. Set `TRANSLATION_DISABLED=1` to stop all calls to Google (stored translations are still shown).
- **Cost:** the first 500,000 characters a month are free, then $20 per million. Normal editing stays well inside the free tier.
- Translated pages show a note that the page was translated automatically, with a link to the English page.
- **Languages offered:** `PUBLISHED` in `lib/i18n/config.ts` (English, Spanish, Swahili). Every page's metadata comes from `createMetadata`/`localeSeo` in `lib/seo.ts`: canonical in the page's language, hreflang links for all languages plus `x-default` (English), and `og:locale`. `NEXT_PUBLIC_PREVIEW_LOCALES` adds a language to a local or preview build only.

## Firebase Emulator Setup

Install the Firebase CLI if you do not already have it:

```bash
npm install -g firebase-tools
```

Start local emulators from the project root:

```bash
firebase emulators:start --only auth,firestore,storage
```

When using emulators, set these in `.env.local`:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
```

For emulator seeding, `FIREBASE_ADMIN_PROJECT_ID`, `ADMIN_SEED_EMAIL`, and `ADMIN_SEED_PASSWORD` are still required. Firebase Admin private key credentials are only required when seeding a hosted Firebase project.

## Vercel Setup

1. Import this repository as a Vercel Next.js project.
2. Add every value from `.env.local.example` to Vercel Project Settings as needed.
3. Do not add emulator host variables in production.
4. Keep `FIREBASE_ADMIN_*`, `YOUTUBE_API_KEY`, `RESEND_API_KEY`, and seed credentials server-only.
5. Set `NEXT_PUBLIC_SITE_URL` to the deployed public site URL so canonical URLs and the sitemap use the correct domain.
6. While the admin console is hosted at a different address, set `ADMIN_APP_URL` to that deployment (for example, `https://stonehill-church.vercel.app`).
7. Set `CRON_SECRET` (Production) so the daily end-actions job can run.

Vercel automatically provides `VERCEL_URL`, but the project prefers `NEXT_PUBLIC_SITE_URL` when it is set.

## Package Scripts

```bash
npm run dev
npm run build
npm run typecheck
npm run lint
npm run migrate:announcement-channels
npm run seed:firestore
```

Script behavior:

- `dev`: starts Next.js development mode after `predev` moves `.next` aside.
- `build`: runs `next build` after `prebuild` moves `.next` aside.
- `typecheck`: runs `tsc --noEmit`.
- `lint`: runs `next lint`. This command is supported by the current package script, though Next.js reports that `next lint` is deprecated in newer Next versions. Follow-up migration should move to ESLint CLI with the flat config, for example `eslint .`.
- `migrate:announcement-channels`: previews the backwards-compatible announcement channel migration. Add `-- --apply` only after reviewing the dry-run output.
- `seed:firestore`: runs `scripts/seedFirestore.ts` with `tsx`.

### Announcement Channel Migration

Legacy announcements are normalized at read time and do not require an immediate database migration. To preview the optional idempotent backfill of missing channel, slug, summary, and category fields:

```bash
npm run migrate:announcement-channels
```

The command is dry-run by default. To write only fields that are currently missing:

```bash
npm run migrate:announcement-channels -- --apply
```

The migration never overwrites an explicitly configured value and reports scanned, changed, and skipped document counts.

## Firestore Seed

The seed script creates or updates:

- `users/{uid}` for the seed admin
- `siteSettings`
- `youtubeSettings`
- `homepageSlides`
- `sermons`
- `events`
- `ministries`
- `leaders`
- `announcements`
- `resources`
- `pages`

Seed a hosted Firebase project:

```bash
npm run seed:firestore
```

Required hosted seed variables:

- `FIREBASE_ADMIN_PROJECT_ID`
- `FIREBASE_ADMIN_CLIENT_EMAIL`
- `FIREBASE_ADMIN_PRIVATE_KEY`
- `ADMIN_SEED_EMAIL`
- `ADMIN_SEED_PASSWORD`

Required emulator seed variables:

- `FIREBASE_ADMIN_PROJECT_ID`
- `ADMIN_SEED_EMAIL`
- `ADMIN_SEED_PASSWORD`
- `FIRESTORE_EMULATOR_HOST`
- `FIREBASE_AUTH_EMULATOR_HOST`

The seed script is idempotent and uses deterministic document IDs where practical.

### Creating the First Admin User

Set `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` in `.env.local`, then run:

```bash
npm run seed:firestore
```

The seed creates or updates the Firebase Auth user, writes the matching `users/{uid}` document, and syncs custom claims with `role: SUPER_ADMIN`, `approved: true`, and `disabled: false`. After seeding, sign in at `/admin/login` with that email and password. Re-run the seed after changing the seed admin email, password, approval state, or role claims.

### Creating Additional Admin Users

Once the first SUPER_ADMIN exists, additional admins are managed in-app:

1. Sign in at `/admin/login` as the SUPER_ADMIN.
2. Open `/admin/users` (visible only to SUPER_ADMIN).
3. Use the role selector and approve/disable buttons to assign roles
   (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, `VIEWER`) and toggle approval/disabled
   status. Each change writes the Firestore `users/{uid}` doc and syncs
   Firebase custom claims via the existing helper.

New admin accounts must first be created in Firebase Auth (manually via the
Firebase console or programmatically) and have an `emailVerified` flag set
before they can sign in. Role/status assignment is then handled from
`/admin/users`.

## Project Structure

- `app/(public)`: public website routes and layout shell
- `app/admin`: custom CMS/admin routes
- `lib/sitePages`, `components/site-pages`: built-in page registry, section field lists, validation and renderers
- `app/api`: route handlers
- `components`: public, admin, layout, shared, home, SEO, and form components
- `lib`: Firebase, Firestore, Storage, Auth, permissions, data access, SEO, YouTube, utilities, and validators
- `types`: shared TypeScript models
- `scripts`: seed and local maintenance scripts
- `public`: static assets
- `firebase.json`: Firebase CLI configuration for Firestore and Storage rules
- `src`: legacy migration reference code from the previous app structure. It is excluded from `tsconfig.json` and is not part of the active Next.js App Router build.

## Security Notes

- `.env.local` is ignored by Git.
- Never commit Firebase Admin private keys or service account JSON.
- Do not expose Firebase Admin credentials to client-side code.
- Only `NEXT_PUBLIC_*` values are browser-visible.
- API routes and server helpers must verify Firebase ID tokens and permissions before privileged work.
- Firebase App Check must be configured before public form submission endpoints go live in production.
