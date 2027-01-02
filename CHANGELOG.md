- The spacer block's height setting had no effect on the site (every spacer was 2rem) and the larger sizes could not be saved. Heights are now stored as real lengths, and older spacers keep the height they showed.
# Changelog

All notable changes to the Stonehill Church website will be documented in this file.

## [Unreleased]

### Added
- **Page Builder canvas.** Images, videos, spacers and podcasts now also appear on the canvas as they do on the site: podcasts list their real episodes, and spacers show their height. Corner, shadow and border settings moved to a **Borders & Effects** group, and images can now have a drop shadow. Leaving the editor by a link no longer leaves an extra step in the browser's Back history.
- **Page Builder follow-ups.** The canvas now draws headings, text, buttons, cards, calls to action, galleries, maps and similar blocks exactly as the site does, with any problems shown as small notes under the block. Block settings have Typography (font, size, weight, color), Spacing and Background groups using the site's colors and sizes. Drafts save automatically a minute after you stop editing (or every 5 minutes while you keep going) wherever that can't change the live site: built-in pages and live pages save to their draft, unpublished pages and ministries save in place and stay unpublished; published ministries and new pages are not autosaved. The browser's Back and Forward buttons now ask before leaving unsaved changes.
- **Page Builder workspace.** The page and ministry editors open on a full-height workspace with a toolbar that stays in view (Back, title and status, save status, Undo/Redo, Desktop/Tablet/Mobile, zoom, Preview, Save Draft, Save & Publish) and four tabs: **Page Builder**, **Content Details**, **SEO & Metadata** (with a search-result preview) and **Page Settings**. Switching tabs keeps unsaved changes. The Page Builder tab has three panels: **Page structure** on the left (select, drag or use Move up/down to reorder, rename, hide/show, duplicate, add a section or template below, delete, expand to rows, columns and blocks), the canvas in the middle, and **Settings** on the right in collapsible groups (Content, Layout, Spacing, Typography, Background, Responsive, Advanced). Both side panels can be hidden; on smaller screens they open as drawers.
- **Undo and redo** (toolbar, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z or Ctrl+Y) for every change in the editor; quick typing counts as one step. Ctrl/Cmd+S saves a draft.
- Sections can be **named** (shown only in the editor) and **hidden** from visitors without deleting them. Deleting a section asks first and can be undone.
- Save status in the toolbar (Not saved yet / Unsaved changes / Saving… / All changes saved / Save failed). Saving an existing page or ministry keeps you in the editor. A failed save keeps every change, explains the problem and marks the tab with the field to fix. Leaving with unsaved changes (closing the tab, reloading, clicking another admin link or Back) asks first. Unsaved work is also kept in the browser and offered back the next time the page is opened.
- Preview shows the page at desktop, tablet (820px) or phone (390px) width, using the real site styles, and says whether it shows unsaved changes.
- Spacing controls offer None, XS, SM, MD, LG and XL presets, direction arrows, and say whether a tablet or phone value is inherited from desktop or overridden; each device's value can be reset. Sections, rows and columns get a Text color setting (the colors the site already allows).
- **Podcast block** in the page builder (Add Block → Podcast): paste the podcast's RSS feed address (.xml) and the page lists the newest episodes, each with its date, length, a short description and a player. Choose how many episodes to show and whether to show the podcast's description and the episode descriptions. "Check feed" in the block settings confirms the address works. The list refreshes about once an hour; if the podcast site is down, the page says the episodes can't be shown right now.
- Every public page is now in **Pages**: home, about, beliefs, leaders, ministries, sermons, live, events, calendar, announcements, give, I'm New, plan your visit, contact, the five request forms, bulletin, resources and the "page not found" page, plus templates for event, sermon, ministry and announcement pages and the header/footer wording. Each built-in page has a structured editor (banner, search title and description, sharing image, and its sections, which can be reordered, hidden, or added to with text, image-and-text, card, call-to-action and FAQ sections). Lists such as events and sermons still come from their own sections; forms work exactly as before, with editable send-button wording, success message and privacy note. Pages look and read exactly as before: every page was compared with the live site at desktop and phone sizes.
- Drafts, preview links and version history for pages. Saving a draft never changes the live page; a preview link shows the draft to anyone who has it, without signing in, for 7 days or until it is turned off; publishing keeps the replaced version so it can be restored. Live custom (page-builder) pages save drafts the same way instead of being unpublished by "Save Draft".
- Built-in pages keep their address and cannot be deleted; pages the site cannot do without (home, templates, header/footer, 404) cannot be unpublished, and unpublishing another needs its title typed. A live custom page needs its title typed before it goes to the Trash, and a renamed live page redirects from its old address. /home1 (the old home page record) now redirects to /.
- Settings → Service Times has a Fellowship Meal time (shown in "This Sabbath at Stonehill"); service times, address, phone and email come from one place in the code.

### Changed
- Duplicating a section or row gives nested columns and blocks new ids too (they used to keep the original's ids inside nested Columns blocks).
- Add Block lists blocks by plain names with a short description ("Icon box", "Map", "Call to action" instead of "iconBox", "googleMap", "cta").
- Event cards without a picture show the church logo instead of an empty box.
- Custom pages no longer repeat the church name in the browser tab title.
- Groundwork for Spanish and Swahili versions of the site: every public page can now be served in more than one language (/es/…, /sw/…) with a language switcher in the header and phone menu, the right page language for screen readers and search engines, and each language listed in the sitemap. English addresses are unchanged. Other languages stay hidden until their translations are ready.
- Spanish and Swahili wording for everything built into the site (form labels and messages, buttons, screen-reader text, error pages, dates and times). Still hidden from visitors until the page content is translated too. English pages are unchanged.
- Content written in the admin (events, announcements, sermons, ministries, leaders, resources, slides, popups, Pages, menus) is translated into Spanish and Swahili automatically with Google Translate, and only again when the English changes. The new **Translations** section lists every item and lets editors correct any wording; corrections are kept when the English changes and flagged for a check. "Translate everything now" translates all published content at once. Translated pages say they were translated automatically and link to the English page. English pages are unchanged.
- **The site is now available in Spanish and Swahili.** Visitors pick a language from the switcher in the header or phone menu (it is remembered); English addresses are unchanged and Spanish and Swahili pages live under /es and /sw. Each page tells search engines about its other language versions (hreflang), points its canonical address at its own language, and names its language for link previews.
- The phone menu fills the screen again; it was cut off below the header, so most of its links could not be reached.
- Menus: each top-level item has a "+ Submenu" button that adds a dropdown link under it, either to a page or to another website. A link to another website opens in a new tab or window by default (it can be switched off). Links that open in a new tab show a small icon and tell screen readers "opens in a new tab". Menu links must be a site path, a full http(s) address, mailto: or tel:; anything else (such as javascript:) is refused when saving. Nesting an item that has its own dropdown is no longer offered (it used to drop that dropdown), and dragging a dropdown link to the very top no longer deletes it.
- A ministry's Leader Name is optional; when it is empty the ministry page leaves out the leader.
- Ministries have an image picker: choose from Media or upload a new photo (it is selected straight away and its alt text fills in); pasting an address still works.
- Photos up to 25 MB can be uploaded: larger files are resized to 2400px and compressed in the browser before upload (the server still converts every upload to WebP). Previously anything over 2 MB was refused.
- Settings is the only source of the church address, phone, email and service times: the built-in Spokane placeholders are gone, and anything left empty in Settings is hidden instead of replaced. Search engines now get the Pflugerville address from Contact Information, and canonical links, the sitemap and robots.txt use the site's real address instead of stonehillsda.org.
- Picking an image from Media fills in its alt text (Pages, slides, sermons, events, ministries, leaders, announcements, resources, and page-builder image, card, icon-box, gallery and carousel images). Re-picking the same image keeps alt text written by hand.
- The admin shows "The admin has been updated" with a Reload button when a tab is older than the live version, so nobody keeps editing with outdated screens.
- The admin header names the section on item pages ("Pages · Edit", "Events · New") instead of showing the record id.
- The home page welcome text moved from Settings to Pages → Home (Welcome section).
- Events and announcements have a "When it ends" setting: keep as is (the default, so existing items behave as before), set as draft, archive, or move to the Trash. An ended item with an end action leaves the website straight away; its status changes overnight (a daily job) or as soon as someone opens the Events or Announcements list. A recurring event ends after its last date; a series with no end date never ends. Each change shows in Recent Activity as "Automatic".
- A Trash for events and announcements: trashed items are hidden from the website and listed under "Trash" in the admin list, where they can be restored as drafts or deleted permanently. Archived items can be restored too.

### Changed
- Upgraded the styling framework to Tailwind CSS 4 (with tailwind-merge 3). Pages look the same, except where Tailwind 3 had silently skipped a style that the code asked for: soft brand-coloured circles behind icons (Contact, Give, home quick links, admin dashboard), the highlighted current page in the admin sidebar, and a brand-coloured ring instead of a stray blue one on the admin login. The home page welcome heading uses its intended line spacing, and the public forms lost a stray 32px gap above their first section.
- Replaced the server-side CMS HTML sanitizer's browser-emulation dependency with `sanitize-html`. The same explicit element and attribute allow-list remains in place, unsafe URL schemes are rejected, and the production dependency audit no longer includes the vulnerable `parse5` version.

### Fixed
- Removed `scripts/read-settings.js`, a one-off script that held a service-account credential in plain text. The credential must also be rotated (BACKLOG OPS-008).
- Cleared a high-severity advisory in `domutils` (used by the server HTML sanitizer) by removing the pin that held `htmlparser2` at 10. CI now checks that the sanitizer is bundled into the server build instead of loading it with `require()`.
- Daily and weekly recurring events that began more than 1,500 occurrences ago remain visible when they have no end date. Counted recurrences still stop at their exact configured limit.
- The page editor now shows a block’s text colour, background, font, size and spacing settings the way the published page does (it showed the defaults, so changes only appeared after publishing).
- The browser tab icon is a small copy of the church logo (it downloaded the full 85 KB logo), phones show the logo when the site is added to the home screen, and the fallback icon is the church logo instead of a generic globe.
- Images on page-builder pages are now resized for the visitor's screen instead of downloading the original upload: the About page loads about half the image data on phones (377 KB → 181 KB).
- Page-builder patterns no longer insert pictures that do not exist (they showed as broken images); the image is left empty for you to choose.
- Page-builder buttons are at least 44px tall, an easier tap target on phones (the About page's "Learn More" button was 36px), and look the same in the editor as on the site.
- New icon blocks start with a ⭐ instead of the word "star", the editor explains that the field takes an emoji, and older blocks with a name such as "star" show the emoji.
- Page-builder patterns now look as designed: their handwriting-style subtitles, larger section spacing and text-size settings were silently ignored.
- Admin lists now tell "nothing here yet" apart from "your search found nothing". An empty list explains where its items appear on the website and offers to create one (if your role allows); a search with no matches says what was searched and offers Clear search. Form submissions do the same for filters, and the media library no longer says "No media" when it failed to load. Screen readers hear how many items a search leaves, and the form-submission filters are labelled.
- Carousels load their images as they are needed: the visible slide first, then the next one, so the page's first image no longer competes with slides nobody has seen yet. Every home-page slide is now loaded before it fades in (a slide could appear before its picture). Page-builder carousels stop animating for visitors who ask for reduced motion.
- Keyboard access: the admin console now has a "Skip to main content" link (the first Tab on every admin page), so keyboard users no longer tab through the whole sidebar on each page. The admin menus are labelled for screen readers and announce the current page.
- Keyboard access: header submenus (such as About) have their own toggle button next to the link. Screen readers hear whether the menu is open; Enter or Space opens it, the arrow keys move through it, Escape closes it and returns to the button. Tabbing along the header no longer opens every submenu on the way past. Hovering still opens them.
- The public site is cached again. A cache opt-out in the popup loader (part of the shared public layout) made every public page render on every request, despite the 5-minute refresh setting. Pages are now served from cache and refreshed at most every 5 minutes (home page: 1 minute). CMS pages and announcement, event, ministry and sermon pages are cached per address too. Saving, publishing, unpublishing or deleting still shows on the site straight away. A popup whose start time arrives can take up to 5 minutes to appear; popups still close on time.
- Saving a sermon, event, ministry or announcement did not refresh its detail page in Next.js 16: the refresh named the route without its `(public)` folder, which Next ignores. Fixed, with a test that checks every such call names a real route.
- Page-builder countdowns no longer break page hydration. The server rendered its own clock's seconds, which rarely matched the visitor's, so React discarded and re-rendered the page (error #418). The server now sends "--" placeholders and the browser fills in the live countdown straight after loading. The editor preview counts down too.
- Menu editor: when the header menu saved but the footer failed (or the other way round), the saved menu was sent again on the next save. Each menu is now recorded as saved on its own.
- Page builder: some block settings were written into the page's inline CSS without checks (image and video width, button padding, spacer height, divider thickness, icon-box size and border color, countdown color), so a crafted value could add CSS rules to a published page. Saving now accepts only a single size (such as 200px, 50% or 2rem) or a hex color, and the public page ignores anything else that is already stored. Columns inside row blocks now get the same style checks as other columns.
- Page builder: blocks inside row blocks were not checked at all when a page was saved, and links and images were only checked in the browser. The server now checks every block's settings by block type, at every level, and rejects the same unsafe links the editor warns about.
- Event times on the public site were shown in UTC (the live prayer meeting read "2:00 AM – 3:30 AM"). Event times are now entered, repeated and shown in Central time whatever the server's or editor's time zone, including across daylight-saving changes. Recurring events show their next occurrence on the event page, and an event no longer disappears from the list the moment it starts.
- Editors only had "Save Draft": the Editor role had no publish permission, and the form gave no explanation. Editors can now publish and unpublish (owner decision); the form and list show the status, ask for confirmation, and link to the live page. "Save Draft" no longer silently unpublishes a live item.
- Announcement image ratio and focal point were dropped on save. Both now save for announcements and events, the crop preview uses the same rule as the public pages, and "Original ratio" images (flyers) are shown whole on event and announcement pages and fitted, not cropped, on cards.
- Events can be "All day" or "Time to be announced", and the end time is optional, so "after the service" events no longer need an invented time.
- Saving failed with "This field is required." on empty SEO fields (and empty event descriptions): the form sends empty fields as null. They are optional again and fall back to the title and description. Save errors now list the fields by name.
- Announcement action links that the public page would refuse (no https://) could be saved and then silently not shown. A bare domain now gets https:// added and other unsafe links are rejected when saving.
- The homepage events section now shows featured events first.
- Admin: opening a page your role cannot use (for example YouTube as an editor) no longer loops between that page and the login page until the browser gives up. You land on the dashboard with a note that your account does not have permission. The dashboard's shortcuts and "New Announcement" button now only show for pages you can open.
- Admin: the Announcements, Events, Sermons, Ministries, Resources and Pages lists no longer throw a React hydration error. Their "Last updated" dates, form submission times, Recent Activity times and invitation expiry times are now shown in the church's time zone (Central) instead of the server's (UTC).
- Media library: if the "where is this used?" check failed, the delete dialog said the file was unused. It now warns that usage could not be confirmed. The check also no longer skips a collection it cannot read, and it finds images referenced inside custom HTML.
- Images uploaded with long file names could not be used as page or section backgrounds (the URL passed the 300-character limit). The limit is now 1000.
- Media uploads: sending text instead of a file, or a malformed form, now returns a clear 400 error instead of a server error; unexpected failures no longer show internal error text; a non-numeric `limit` no longer breaks the library listing.
- The home page now has a `<main>` landmark for screen readers, and unknown pages show a branded "Page not found" page inside the site header and footer.
- Production builds now ignore `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN`. It was set to `true` in Vercel, so the live site asked Firebase for a debug token instead of running reCAPTCHA, and no visitor could get an App Check token. Monitor mode meant no submission was blocked. Verified submissions are now logged too.
- The admin login no longer shows raw Firebase errors. Signing in from an address the Firebase API key does not accept (such as a Vercel per-deployment URL) now explains the problem and links to the official admin page.
- Replaced Firebase's hosted password-reset action page, which rejected newly issued links as expired or already used, with a first-party Stonehill reset flow. Reset credentials are random, stored only as SHA-256 hashes, expire after 30 minutes, work once, and revoke existing Firebase sessions after the password changes.
- Password-reset requests now use the configured Admin Console origin and existing Resend sender, preserve account-enumeration protection, and reject disabled or unapproved CMS accounts.

### Added
- Page-builder compatibility fixtures: older layouts, the current layout with every block type, row blocks inside columns, per-device spacing, and the two published pages. Each must render exactly as recorded, so later changes cannot silently alter live pages.
- 123 tests for media uploads (permissions, file type and content checks, resizing, cleanup on failure, delete, usage lookup) and page-builder documents (migration of older layouts, layout changes, URL/HTML/style sanitizing). Shared Firebase fake gains Storage and failure injection.
- CI now loads 12 key pages in headless Chrome after the build and fails on uncaught errors, React errors, missing content or a blank page (`scripts/browserSmoke.mjs`).
- Responsive, accessible `/admin/reset-password` UI and regression coverage for routing, rate limits, email delivery, weak passwords, expiry, replay prevention, and session revocation.
- Activated the dashboard's Recent Activity feed with immutable audit records for CMS create/update/publish/archive/delete/reorder operations, admin role and access changes, and invitation create/resend/accept/revoke events. Audit records are committed atomically with their mutation and use Firestore server timestamps.

### Changed
- React Compiler lint rules (`set-state-in-effect`, `immutability`, `purity`) are errors again after fixing all 16 findings. New shared hooks in `lib/hooks/`: `useHydrated`, `useNow` and `useReducedMotion`. `vitest.config.ts` is now `vitest.config.mts` (Vitest 5 loads it as ESM without a warning).
- Icons: lucide-react 1.94. Version 1 no longer ships brand logos, so the Facebook, Instagram and YouTube icons (footer, live page, admin) now come from `components/shared/BrandIcons.tsx`, drawn exactly as before. Lucide redrew a few icons, such as the megaphone and tags in the admin menu.
- Development tools: Vitest 5, ESLint 10, and Node type definitions for Node 24 (the version Vercel runs).
- Upgraded to Next.js 16.5. Production builds use Turbopack. `middleware.ts` is now `proxy.ts` (same CSP and sign-in redirect behaviour). Cache invalidation after admin edits keeps its immediate effect (`revalidateTag(tag, { expire: 0 })`). The `postcss` override is retired because Next now ships a fixed release. ESLint uses eslint-config-next's native flat configs, and its new React Compiler hook rules report 16 findings as warnings until they are fixed (BACKLOG QA-008).
- Page-builder blocks are typed by block type, and stored documents are cleaned up in one place (`lib/pageBuilderDocument.ts`) before the editor or the public page uses them. The codebase no longer uses `any`, and new uses fail lint.
- Admin sign-in checks follow one rule: API routes use `requireAdminSessionForRequest`, console pages use `requireAdminPage`, layouts and server actions use `getCurrentAdminSession` (documented in `lib/api/adminSession.ts`, enforced by `tests/auth/session-conventions.test.ts`). The media API routes were switched over.
- Signed-in admin pages moved into the `app/admin/(console)` route group (URLs unchanged). Its layout always checks the session, so it no longer relies on a middleware header to tell sign-in pages apart; middleware skips URLs ending in an image extension, where that header could have been supplied by the client.
- Removed the unused `users:delete` and `content:submit_for_review` permissions, `lib/adminUsers.ts`, and 17 permission helpers nothing called. Each remaining permission must be checked somewhere, or a test fails.

### Security
- Firebase JavaScript SDK upgraded to 13.5. Its Firestore package now uses `@grpc/grpc-js` 1.14.7 itself, so that override is retired. The breaking changes in 13.x affect AI Logic, Remote Config and Crashlytics, which the site does not use; `signOut()` errors were already caught.
- Dependency refresh within current major versions (Next.js 15.5.31, React 19.3.1, Firebase 12.19, Firebase Admin 14.7, Vitest 4.1.12 and others) clears all 14 open npm advisories, including a critical `cross-spawn` and a high `brace-expansion` advisory in development tools and a moderate `semver` advisory under Firebase Admin. The `dompurify` and `websocket-driver` overrides are retired because upstream ranges now include the fixed versions; `@tailwindcss/typography` gets a scoped `postcss-selector-parser` 6.1.6 override (the version Tailwind already uses) until it stops pinning 6.0.10.
- Page builder: links such as `/\evil.example` (which browsers treat as another site) are now rejected; background image URLs are quoted in CSS so they cannot break out of `url()`; `verticalSpacing`, `mobileStacking` and `justifyContent` only accept known values because they become class names; styles and links inside nested row blocks and section/row background images are now checked before saving.
- Invite and password-reset links now carry their one-time token in the URL fragment (`#token=`), which browsers never send to a server, so tokens no longer reach access logs or Referer headers. The page removes the token from the address bar and sends it by POST; the invite lookup endpoint is now POST-only. Links already emailed in the `?token=` form keep working until they expire (SEC-007).
- Enforced `settings:critical:manage` for notification routing and giving destinations. Critical status is derived from trusted keys/groups, persisted on write, enforced by the Admin SDK data layer, reflected as read-only UI for non-Super-Admins, and repeated in Firestore Rules as defense in depth.
- Audit history is available only to roles with `audit_logs:read`; browser clients can no longer forge, update, or delete audit entries because all writes are restricted to trusted server operations.
- Pinned `dompurify` 3.5.1 and `websocket-driver` 0.8.3 after new high/critical advisories caused the production-dependency audit to fail; the lockfile now reports zero production vulnerabilities.


## [0.9.7] - 2026-11-14

### Added
- 58 tests for the admin invite flow and the public forms API (QA-003 phase 2), run against a shared in-memory Firebase fake (`tests/helpers/fakeFirebase.ts`):
  - **Invites:** SUPER_ADMIN-only create/list/revoke; SUPER_ADMIN cannot be granted by invite; only a SHA-256 hash of the token is stored and it never leaves the server; links use the configured site URL, not the request Origin; duplicate and expiry rules; Resend success/failure fallbacks; anonymous lookup returns identical 404s for every failure; acceptance creates a verified account with the invite's role only, works once, rejects weak passwords, and rolls back the new account if the invite is revoked or Firestore fails mid-accept; rate limits on lookup and accept.
  - **Forms:** visitors cannot set status, assignee or notes; honeypot, App Check and rate limit each stop the request before any write; subjects per form type; notification routing (confidential prayer requests reach only the confidential list) and fallbacks; email failures never lose a submission; admin inbox endpoints are ADMIN+ only and status updates cannot rewrite the visitor's submission.

## [0.9.6] - 2026-11-14

### Security
- `npm audit --omit=dev` now reports 0 vulnerabilities (was 5 high, 1 moderate). Neither upstream has a fix yet, so both are npm overrides:
  - `@grpc/grpc-js` 1.9.16 → 1.14.7 under the Firebase client SDK (`firebase` 13.3 still pins ~1.9). The advisories affect gRPC servers; the SDK is a client, so exposure was minimal. Verified against production Firestore from Node.
  - `postcss` 8.4.31 → 8.5.33 bundled inside Next 15 (only Next 16 updates it). Build-time only; compiled CSS is byte-identical.
- CI now fails on high-severity production advisories, not only critical ones.

## [0.9.5] - 2026-11-14

### Fixed
- **CMS-rendered pages returned 500 on Vercel** (`/about`, `/our-beliefs` and every `/[slug]` page, including unknown slugs that should 404). isomorphic-dompurify uses jsdom 28, whose `html-encoding-sniffer` 6 `require()`s the ESM-only `@exodus/bytes`; Vercel cannot load that (same failure as 0.9.2). Present since the 2026-08-29 lockfile regeneration. An npm override pins jsdom 26.1.0, whose dependency tree is CommonJS.
- The runtime smoke test now also requests `/about`, `/our-beliefs` and an unknown CMS slug.

## [0.9.4] - 2026-11-14

### Fixed
- The admin middleware treated every path starting with `/admin` as admin, so a CMS page with a slug like `administration` or `admin-office` would have sent visitors to the admin login. Only `/admin` and `/admin/...` are gated now.

### Added
- 239 authorization tests (QA-003, first phase): the full role × permission matrix, session guards, session cookie and ID token verification (profile overrides stale claims, revocation is always checked, a bad bearer token never falls back to a cookie), open-redirect protection on `returnTo`, middleware gating and CSP, the CMS role × action matrix (viewers read-only, editors draft-only, settings admin-only), and the user-management API (SUPER_ADMIN only, no self-modification, claims kept in sync). Firebase is faked in memory; no test touches production.

## [0.9.3] - 2026-11-14

### Security
- **zod 3 → 4.6.7.** Clears the high-severity memory-exhaustion advisory (GHSA-mrhx-c7xc-m3w5) on public form validation.

### Changed
- Form and CMS validation messages are now plain language ("This field is required.", "Enter a valid email address.", "Must be at least 10 characters.") instead of zod defaults.

### Fixed (caught before release)
- zod 4 applies `.default()` values to omitted keys of partial objects and refuses `.partial()` on refined schemas. CMS partial updates now return only the fields that were sent and keep zod 3 pass-through behavior for refined schemas, so editing one field can no longer reset others (e.g. a slide focal point) and event/resource/popup updates do not crash.

### Added
- Characterization tests for every validator (seed documents, empty input, partial updates, public forms, standalone schemas), recorded under zod 3 before the upgrade.

## [0.9.2] - 2026-11-14

### Fixed
- **Production outage (all server routes returned 500).** firebase-admin 14 depends on jwks-rsa 4, which `require()`s the ESM-only `jose` 6. Node 24 can do that; Vercel functions cannot, so every server route crashed with `ERR_REQUIRE_ESM` from the 0.9.0 deploy until this fix. An npm override pins `jose` 4.15.9 (CommonJS) under jwks-rsa ([firebase-admin-node#3181](https://github.com/firebase/firebase-admin-node/issues/3181)).

### Added
- CI runtime smoke test: starts the production build and requests key routes, with `require()` of ES modules disabled to match Vercel. A green build alone did not catch the outage.

## [0.9.1] - 2026-11-14

### Security
- **App Check on public forms.** Public forms now send a Firebase App Check token (`X-Firebase-AppCheck`) and `POST /api/forms` verifies it with the Admin SDK. Rollout is controlled by `APPCHECK_FORMS_MODE` (`monitor` by default: log only, never block; `enforce`; `off`). See README → App Check on Public Forms.

### Changed
- Documented the media upload policy: admin media library uploads are auto-approved for every role; the storage rule remains as defense in depth for direct browser uploads.

## [0.9.0] - 2026-11-14

### Security
- **Dependency patch release.** Upgraded `next` 15.5.18 → 15.5.29 (unauthenticated RCE in the Image Optimization API, RCE on Windows-hosted servers, SSG/ISR cache poisoning, Server Action DoS/SSRF), `sharp` 0.34 → 0.35.5 (libvips/libheif/librsvg CVEs) and `firebase-admin` 13 → 14.5.1, plus `npm audit fix` for transitive packages. Pinned `engines.node` to `24.x`.
- **Shared rate limiting.** Form submissions (5 per 10 min) and the unauthenticated invite lookup (30 per 15 min) and accept (10 per 15 min) endpoints are limited through a Firestore-backed limiter that holds across Vercel instances. The old in-memory limiter reset on every cold start. 429 responses include `Retry-After` and `RateLimit-*` headers.
- Removed the unused `/api/admin/invites/*` routes, whose validate endpoint revealed whether an invite was expired, accepted or revoked.
- Unexpected CMS errors no longer send internal error details to the browser. The admin dashboard verifies the session itself.

### Added
- **Announcement channels.** Each announcement now has independent *Publish to Website*, *Show in Announcement Bar* and *Feature on Homepage* toggles, plus slug, summary, category and SEO fields. Legacy announcements are normalized at read time; `npm run migrate:announcement-channels` optionally backfills the fields (dry-run by default).
- **Public announcements pages.** `/announcements` lists active website announcements; `/announcements/[slug]` shows the full announcement with its call to action. Ended announcements stay reachable for shared links but show a notice and are marked `noindex`.
- **Homepage Announcements section.** Up to three featured announcements (highest priority first) appear after Upcoming Events. The section is hidden when nothing is featured.
- `/announcements` added to the sitemap and to the admin Menu Manager's route picker.

- **Continuous integration.** GitHub Actions runs lint, typecheck, tests, a production build and a critical-severity dependency audit on every pull request and push to `main`. `npm run lint` uses the ESLint CLI, and lint errors fail the build again.

### Fixed
- **Announcements disappeared a day early.** The admin date picker stores the end date as midnight at the *start* of the chosen day, so announcements vanished as their final day began. The end date is now inclusive of the whole day.
- **Page builder crash when selecting a row block.** The block inspector called a React hook only for row blocks, which could throw "Rendered more hooks than during the previous render" when switching selection. The homepage sermon section had the same class of bug.
- Media upload messages and the upload panel now state the real 2 MB limit (previously said 12 MB / 5 MB).


## [0.8.6] - 2026-09-26

### Added
- **Media Focal Point Picker & Aspect Ratio Controls:** Added interactive image focal point selection (`FocalPointPicker`) allowing admins to click on images to define the visual subject area (X/Y coordinates) with real-time crop preview.
- **Smart Auto-Focal Detection:** Implemented heuristic focal detection fallback (`getAutoFocalPoint`) prioritizing faces and subject centers based on media context.
- **Aspect Ratio Presets & Overrides:** Added configurable aspect ratios (16:9, 4:3, 1:1, auto) across CMS forms, homepage hero slides, and page builder images.
- **Site-Wide Media Defaults:** Added a new "Media & Image Defaults" settings section in Admin Settings (`SettingsEditor`) to define global aspect ratios for Ministries, Homepage Slides, Page Builder, and Resources.
- **Public Rendering Support:** Wired `objectPosition` and dynamic aspect ratio styling across Hero Carousel, Page Hero, Page Builder blocks, and public pages.

## [0.8.5] - 2026-07-12

### Added
- **Horizontal Block Stacking (Row Blocks):** Introduced a new nested `"row"` block type that contains 1-4 columns. Columns can have independent widths, backgrounds (color, image, gradient), and padding/margin spacing.
- **Cross-Column Drag and Drop:** Enhanced the drag-and-drop sensor tracking inside the page builder to allow moving blocks between different columns, rows, and sections seamlessly.
- **Responsive Layout Settings:** Added inspector controls for desktop, tablet, and mobile column stacking behaviors (e.g. side-by-side or stacked), plus Column Vertical Alignment (Top, Center, Bottom, Stretch) controls.
- **Content & Block Alignment Controls:** Implemented horizontal content alignment options (Left, Center, Right, Justify) inside the Column Settings panel and a shared **Block Alignment** settings control for Heading, Paragraph, Image, and Button blocks.
- **Recursive Element Resolution:** Implemented recursive block search `findBlockRecursively` and column search `findColumnRecursively` to support selecting and editing nested blocks/columns at any depth.
- **Ministries Page Builder Layouts:** Integrated visual page builder editing capabilities for Ministry pages, including a custom metadata settings panel and automatic public-facing rendering.
- **Role-Based Layout Restrictions:** Implemented layout editing permissions that hide block addition/removal, section drag handles, and layout resizing controls for Editor roles, keeping them read-only while allowing full content updates.
- **Custom HTML Block Type:** Added a custom code HTML block allowing admins to enter custom block-level markup.

## [0.8.0] - 2026-07-11

### Added
- **Scenario-Specific Notification Routing:** Expanded admin Settings -> Notification Settings ([SettingsEditor.tsx](file:///c:/Users/techi/APPs/Stonehill/app/admin/settings/SettingsEditor.tsx)) to configure distinct recipients and custom Sender Names for:
  - *Prayer Requests* — "Share with Prayer Team" (`notifications.prayerTeam`)
  - *Confidential Prayer Requests* — "Keep Confidential" (`notifications.confidential`)
  - *General Contact Form Submissions* (`notifications.contactForm`)
- **Public Page Entry Points for Prayer Requests:** Added multiple entry points linking to `/prayer-request`:
  - Contact Page: Link added under Member Resources.
  - Livestream Page: Dedicated sidebar card featuring a "Submit a Prayer Request" button matching the main theme styling.
  - Fallback Footer Menu: Added "Prayer Request" link under the *Connect* column.
  - Resources Page: Added "Submit Prayer Request" button at the bottom next to *Contact Office*.
- **Admin Menu Options:** Added `/prayer-request`, `/maintenance-request`, and `/membership-transfer` routes to the well-known route selector in [page.tsx](file:///c:/Users/techi/APPs/Stonehill/app/admin/menus/page.tsx) so admins can add them in the Menu Manager dropdown.
- **Universal Field-Level Validation Indicators:** Implemented inline error rows with Lucide warning icons (`AlertCircle`), red input borders, and viewport auto-scrolling to the first invalid field upon form validation failures. Aligned these cues across standard CMS forms ([CmsModuleForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleForm.tsx)), notification routing forms ([SettingsEditor.tsx](file:///c:/Users/techi/APPs/Stonehill/app/admin/settings/SettingsEditor.tsx)), and custom menu items builder ([MenuItemForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/menus/MenuItemForm.tsx)).

### Fixed
- **Ministry Update Schema Normalization:** Fixed a bug in [CmsModuleForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleForm.tsx) where `undefined` or `null` values for boolean fields (such as `openInNewTab`) were incorrectly normalized to `null` instead of `false`. This resolves the schema mismatch that prevented document updates for the Adventurer Club Ministry.
- **User-Friendly Form Validation Warnings:** Replaced generic server validation error messages with clear, non-technical warning alerts in [adminCms.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/adminCms.ts), while preserving detailed logging on the server console for developers.
- **Settings Data Nested Flattening:** Implemented a recursive settings value flattener in `getSiteSettings()` inside [siteSettings.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/siteSettings.ts). This correctly flattens multi-level nested setting objects (e.g. `notifications.prayerTeam.senderName`) to dotted keys while preserving flat schemas.
- **Settings Validation Types:** Updated validation schemas and type signatures in [validators.ts](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) and [settings.ts](file:///c:/Users/techi/APPs/Stonehill/types/settings.ts) to permit string arrays and nested objects as valid Firestore site settings.
- **Admin Menu Card Carets:** Styled the nesting caret controls on Sortable Menu Item cards ([SortableMenuItem.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/menus/SortableMenuItem.tsx)) with a highly visible circular red border and font color.

## [0.7.6] - 2026-07-04

### Fixed
- **YouTube API quota burn from live-status polling.** The client polled `/api/live-status` every 60 seconds and every hit invoked `getLiveYoutubeBroadcast()` (100-unit `search.list` call). At the free 10,000-unit/day quota, ~1.7 hours of any single visitor on the homepage exhausted the day; the pattern didn't dedupe across visitors either. Applied four fixes:
  - **Server-side cache**: New `getCachedLiveYoutubeBroadcast()` in [youtubeVideos.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/youtubeVideos.ts) wraps the API call in `unstable_cache` with a 5-minute TTL keyed on `channelId`. `getLatestSermon()` + `getSermons()` now use the cached wrapper. Multiple concurrent visitors share a single YouTube call.
  - **Client poll interval bumped from 60s to 5 minutes** in [LiveStatusProvider.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/LiveStatusProvider.tsx).
  - **Pause polling on hidden tabs** (`document.visibilityState !== "visible"`). A visibility-change listener re-polls when the tab regains focus after the poll window expired.
  - **Effect dependency fix**: replaced `[isLive]` with `[]` and read the live state via a ref. The old dependency restarted the interval on every state transition, and React StrictMode dev double-mount was multiplying calls (visible in the log as pairs of requests 1 second apart at each poll cycle).
  - Kept the existing in-memory fallback cache so real API failures (429 / network) still fall back to the last known good result.

## [0.7.5] - 2026-07-04

### Added
- **Homepage Slide Height Configuration**: Added a "Homepage Slide Height Configuration" section in admin Settings ([SettingsEditor.tsx](file:///c:/Users/techi/APPs/Stonehill/app/admin/settings/SettingsEditor.tsx)) supporting default, preset (Small, Medium, Large, Full Screen), and custom height settings (px, vh, %).
- **Admin Console Auth Back Button**: Added a "Back to website" link on the admin login page ([page.tsx](file:///c:/Users/techi/APPs/Stonehill/app/admin/login/page.tsx)) allowing users to return to the public home page.

### Fixed
- **YouTube API Quota Resilience**: Implemented an in-memory fallback cache `_liveBroadcastCache` in [youtubeVideos.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/youtubeVideos.ts) to serve the last known active live broadcast during YouTube API quota exhaustion (HTTP 429) or network errors. Also changed quota error logging from `console.error` to `console.warn` to prevent Next.js 15 development error overlays from blocking the UI.
- **YouTube Live Polling & Fetch Optimization**: Increased the fetch revalidation cache `LIVE_CACHE_SECONDS` from 60s to 300s in [youtubeVideos.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/youtubeVideos.ts) and decreased client-side live status polling frequency from 20s to 60s in [LiveStatusProvider.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/LiveStatusProvider.tsx) to drastically reduce daily YouTube API quota consumption.
- **Settings validation fix**: Added `"design"` to the `siteSettingsGroupSchema` in [validators.ts](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) to permit saving site settings under the design group successfully on the server.
- **Settings value validation nested schema fix**: Updated `siteSettingValueSchema` in [validators.ts](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) to support up to two levels of nesting (e.g. `{ height: { mode, preset, ... } }`) instead of only flat records, preventing "CMS document data is invalid" validation errors on save.
- **Settings editor feedback UX**: Automatically scroll the Settings editor back to the top of the window on save to make the success/error Toast message visible.
- **Admin Login redirect/issue warning flash**: Updated the "Admin Login" link in [PublicFooter.tsx](file:///c:/Users/techi/APPs/Stonehill/components/layout/PublicFooter.tsx) to point directly to `/admin/login` instead of `/admin/dashboard`, preventing the Server Component redirect sequence that triggered a transient Next.js/Turbopack dev issue overlay.

## [0.7.4] - 2026-06-27

### Fixed
- **Resolve Live Indicator Reset Failure Across Homepage & Live Page Components**
  - **Shared Live State Provider**: Created [LiveStatusProvider.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/LiveStatusProvider.tsx) and wired it in [layout.tsx](file:///c:/Users/techi/APPs/Stonehill/app/(public)/layout.tsx) to manage live stream status as a single source of truth. Features a 20-second client-polling interval and fallback timeout logic (forces state to `false` after 2.5 minutes of failures) to prevent stuck live states.
  - **Public endpoint**: Added `/api/live-status` in [route.ts](file:///c:/Users/techi/APPs/Stonehill/app/api/live-status/route.ts) for client-side polling.
  - **Subscribed client components**: Refactored `HeroCarousel`, `QuickActions`, and `LatestSermonSection` to consume `useLiveStatus` state so indicators activate/deactivate in real-time. Extracted `/live` page's indicator to a new client component `LiveLabel` to achieve the same client-side sync.
  - **Form Field hydration error fix**: Added `suppressHydrationWarning` to the FormField wrapper div in [FormField.tsx](file:///c:/Users/techi/APPs/Stonehill/components/forms/FormField.tsx) to prevent Next.js hydration mismatches caused by password manager browser extensions (like LastPass or 1Password) injecting helper icons inside fields on client-side load.

## [0.7.3] - 2026-06-27

- **Dynamic Live Stream Indicator in Carousel, Latest Sermon Section, and Live Page**
  - **HeroCarousel dynamic watch live**: Updated [HeroCarousel.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/HeroCarousel.tsx) to accept an optional `isLive` prop and dynamically transform any primary/secondary CTA buttons labeled "Watch Live" (case-insensitive) to a red styling (`bg-red-600 hover:bg-red-700`) with a pulsing glow animation (`motion-safe:animate-pulse-glow`), a visual "LIVE" badge/dot, and accessible `aria-label="Watch Live — Live stream currently active"`.
  - **Homepage wiring**: Updated [page.tsx](file:///c:/Users/techi/APPs/Stonehill/app/(public)/page.tsx) to pass the live status (`!!latestSermon?.isLive`) to `HeroCarousel`.
  - **Latest Sermon Section indicator**: Updated [LatestSermonSection.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/LatestSermonSection.tsx) to dynamically adjust the "Watch Live" button's design. It now displays normal styling (dark/evergreen) when the stream is not live, and transitions to red with the pulse animation and "LIVE" badge only when active.
  - **Live Page indicator**: Updated [page.tsx](file:///c:/Users/techi/APPs/Stonehill/app/(public)/live/page.tsx) to dynamically transform the "ONLINE WORSHIP" / "Live Stream" pill. When live is active, the pill turns red (`bg-red-100 text-red-700 border border-red-200`), shows a pulsing glow animation (`motion-safe:animate-pulse-glow`), appends a pulsing red live indicator dot, and utilizes accessible `role="status"` and `aria-label="Live stream currently active"`.

## [0.7.2] - 2026-06-07

### Added
- **Global Spacing Tokens (XS / SM / MD / LG / XL)**
  - **Settings UI**: New "Design Tokens · Spacing" section in [SettingsEditor.tsx](app/admin/settings/SettingsEditor.tsx) with five numeric inputs (XS / SM / MD / LG / XL) stored under a new `design` settings group as `spacing_tokens: { xs, sm, md, lg, xl }`. Defaults to a Tailwind-ish scale (4 / 8 / 16 / 32 / 64 px).
  - **Typed data layer**: Added `SpacingTokens` + `DEFAULT_SPACING_TOKENS` to [types/settings.ts](types/settings.ts), plus `getSpacingTokens()` and a 300-second-cached `getCachedSpacingTokens()` in [siteSettings.ts](lib/data/siteSettings.ts) that returns a fully-defaulted token set (any missing or invalid field falls back to the system value).
  - **Schema**: `StructuredPadding` (and therefore `StructuredMargin`) gained an optional `token?: "xs"|"sm"|"md"|"lg"|"xl"` field. When set, it overrides the per-side numeric values for that device and renders as the matching CSS variable. Validators in [validators.ts](lib/validators.ts) accept the new field for both block- and section-style schemas; sanitization in [pageBuilderSafety.ts](lib/pageBuilderSafety.ts) passes through with an enum check.
  - **Inspector UX**: The shared [SpacingControl](components/admin/page-builder/SpacingControl.tsx) now shows a token chip row above the four-side inputs. Picking a token (XS/SM/MD/LG/XL) applies it to all four sides at once; the four numeric inputs are disabled while a token is active. Clicking "Custom" or editing any side number drops the token automatically. A footer hint reads "Using token MD — edit in Settings → Design Tokens" so admins know where the value comes from.
  - **Rendering**: [PageBuilderRenderer.tsx](components/shared/page-builder/PageBuilderRenderer.tsx) emits CSS custom properties (`--pb-space-xs` … `--pb-space-xl`) scoped to the `.page-builder-content` root. The spacing shorthand resolves token values as `var(--pb-space-${name})` so an edit in Settings flows through every page without a republish. Accepts a new optional `spacingTokens` prop; defaults to the system tokens when omitted so existing call sites keep working.
  - **Canvas preview**: [BuilderCanvas.tsx](components/admin/page-builder/BuilderCanvas.tsx) exposes the same CSS variables on its wrapper, and the canvas spacing helper in [SortableSection.tsx](components/admin/page-builder/SortableSection.tsx) resolves tokens through `var(--pb-space-*)` too — so the editor preview updates live when token values change in Settings.
  - **Wiring**: The named-route renderers ([/about](app/(public)/about/page.tsx), [/our-beliefs](app/(public)/our-beliefs/page.tsx), [/[slug]](app/(public)/[slug]/page.tsx)) and [admin/pages/[id]](app/admin/pages/[id]/page.tsx) all fetch tokens server-side and pass them through. Cache key is `["site-settings", "spacing-tokens"]` with a 300-second revalidate, sharing the `"site-settings"` cache tag so saving in the admin invalidates the public reads on the next request.

## [0.7.1] - 2026-06-07

### Added
- **Page Builder — Responsive Padding & Margin (Desktop / Tablet / Mobile) + Margin Control**
  - **Per-device spacing**: Both padding and margin can now be authored independently per device. `SectionStyle` and `BlockStyle` in [pageBuilder.ts](types/pageBuilder.ts) gained `paddingValuesTablet` / `paddingValuesMobile` / `marginValues` / `marginValuesTablet` / `marginValuesMobile` sibling fields (additive — pre-existing pages with only `paddingValues` continue to render unchanged). Matching enum / hex / range guards in [validators.ts](lib/validators.ts) (padding 0..500, margin −500..500 for hero-overlap effects) and clamping pass-through in [pageBuilderSafety.ts](lib/pageBuilderSafety.ts).
  - **Unified SpacingControl**: New [SpacingControl.tsx](components/admin/page-builder/SpacingControl.tsx) exports `PaddingControlV2` and `MarginControl` (thin wrappers). Renders the four-side numeric inputs, link toggle, unit selector, and a `Desktop / Tablet / Mobile` device-tab strip. The tab strip is synced with `devicePreview` in `PageBuilderContext`, so switching device tabs anywhere — inspector or canvas toolbar — updates everything at once. Tablet/mobile values cascade from desktop until explicitly set; an "Inherit" link clears the active-device override.
  - **Section now uses the structured control**: Replaced Section Inspector's preset "Padding" `<SelectInput>` (None / Small / Medium / Large) with the new responsive PaddingControl. The legacy `padding` Tailwind class is still honored for documents that haven't migrated; it's dropped only when `paddingValues` is set.
  - **MarginControl added to Section + Row + Column inspectors** alongside PaddingControl.
  - **Canvas device preview**: [BuilderCanvas.tsx](components/admin/page-builder/BuilderCanvas.tsx) gets a toolbar device picker (`Monitor` / `Tablet` / `Smartphone` icons) that constrains the canvas `max-width` to 1024px (tablet) or 640px (mobile). When active, the canvas content is wrapped in a centered, ring-bordered preview frame.
  - **Real-time canvas preview**: [SortableSection.tsx](components/admin/page-builder/SortableSection.tsx) now resolves and applies the effective per-device padding/margin on every section / row / column, so what you see in the editor at each device tab matches what the live site renders at that width.
  - **Public renderer**: [PageBuilderRenderer.tsx](components/shared/page-builder/PageBuilderRenderer.tsx) tags each section / row / column with `data-pb-id={id}` and walks the document once at render time to emit a single `<style>` block per page with `@media (max-width:1024px)` and `@media (max-width:640px)` rules. Desktop values render inline; the media-query rules override at smaller widths.

## [0.7.0] - 2026-05-31

### Added
- **Page Builder — Independent Column Padding Controls (+ columns are now selectable)**
  - **Selectable columns**: Clicking a column on the canvas in [SortableSection.tsx](components/admin/page-builder/SortableSection.tsx) now selects it (stop-propagated so it doesn't bubble to the row/section) and draws an accent-colored ring. The cursor is now `cursor-pointer` to communicate that columns are interactive.
  - **ColumnInspector**: [BuilderInspector.tsx](components/admin/page-builder/BuilderInspector.tsx) gained a column branch in its element resolver and a new `ColumnInspector` panel that uses the same reusable `PaddingControl` from the row work. Inspector header now shows "Column Settings".
  - **Context action**: [PageBuilderContext.tsx](components/admin/page-builder/PageBuilderContext.tsx) gets a new `handleUpdateColumn(sectionId, columnId, updates, rowId?)` that walks both the modern `section.rows[].columns` shape and the legacy `section.columns` shape so it works whether or not the section has been migrated.
  - **Schema**: `BlockStyle` (the type columns use) gained the same `paddingValues?: StructuredPadding` field that was added to `SectionStyle` in 0.6.9. Matching guards added to [blockStyleSchema](lib/validators.ts); sanitization already accepted the field for both `isBlock` branches, so no sanitizer change was needed.
  - **Rendering**: `ColumnRenderer` in [PageBuilderRenderer.tsx](components/shared/page-builder/PageBuilderRenderer.tsx) now applies the CSS `padding: T R B L` shorthand inline when `paddingValues` is set and drops the legacy Tailwind padding class. The editor canvas in `SortableSection` mirrors the same behavior for real-time WYSIWYG.

## [0.6.9] - 2026-05-31

### Added
- **Page Builder — Independent Row Padding Controls**
  - **Schema**: Added a `StructuredPadding` type (`{ top, right, bottom, left, unit?, linked? }`) to [pageBuilder.ts](types/pageBuilder.ts) and a new optional `paddingValues` field on `SectionStyle`. Matching enum/range guards in [sectionStyleSchema](lib/validators.ts) and pass-through (with 0..500 clamping and `px`/`rem`/`%` unit enum) in [sanitizeStyle](lib/pageBuilderSafety.ts).
  - **Reusable PaddingControl Component**: New [PaddingControl.tsx](components/admin/page-builder/PaddingControl.tsx) renders four numeric inputs (T / R / B / L) with a link toggle (`Link2`/`Unlink2` icons) that snaps all four sides together, a reset button, and a unit selector (px / rem / %). Self-clears the field when all four sides are 0 and the link is off, so a docs don't accumulate empty objects.
  - **Wired into Row Inspector**: The Row Settings panel's old "Padding" preset dropdown is replaced with the new control. The legacy `padding` Tailwind-class field stays in the schema (still used by Section settings and pre-existing rows), but `paddingValues` takes precedence whenever it's set.
  - **Rendering**: [PageBuilderRenderer.tsx](components/shared/page-builder/PageBuilderRenderer.tsx) and the editor canvas in [SortableSection.tsx](components/admin/page-builder/SortableSection.tsx) generate the CSS `padding: T R B L` shorthand inline when `paddingValues` is set and drop the legacy class so the two don't compose. Real-time preview is automatic — every change in the inspector flows through the same state the canvas reads.
  - **Backward compatibility**: Existing rows authored with the preset dropdown continue to render with their `p-*`/`py-*` class unchanged; the new structured form is purely opt-in per row.

## [0.6.8] - 2026-05-31

### Fixed
- **Hydration error from nested `<main>` elements on every public page.** The (public) layout wrapped its children in `<main id="main-content" tabIndex={-1}>`, and every page file inside the group (including /about, /our-beliefs, /[slug], /sermons, /events, /ministries, etc.) wrapped its own content in another `<main>`. Browsers auto-close the outer `<main>` when they parse a nested one, which made React 19/Turbopack flag a hydration mismatch (the SSR/CSR DOMs disagreed about where `id="main-content"` lived). The mismatch surfaced first on `/about` after the builder-render branch landed but was latent across every public route. Changed the layout's wrapper to a `<div id="main-content" tabIndex={-1}>` in [layout.tsx](app/(public)/layout.tsx) — the skip-to-content anchor still works (the id is preserved, tabIndex still allows programmatic focus), and each page's own `<main>` is now the actual semantic landmark.

## [0.6.7] - 2026-05-31

### Fixed
- **/about and /our-beliefs ignored Page Builder content.** Both routes called `getPageBySlug()` and rendered the page's title + legacy HTML `content` field, but never checked the document's `builderData`. As a result, admins who composed an `about` or `our-beliefs` page in the Page Builder saw a fully-built page in the editor and a hardcoded fallback (or stale HTML) on the live site. [app/(public)/about/page.tsx](app/(public)/about/page.tsx) and [app/(public)/our-beliefs/page.tsx](app/(public)/our-beliefs/page.tsx) now follow the same priority order as the dynamic `/[slug]` route: render the builder when `builderData.sections` is populated, fall back to legacy HTML content when not, and finally to the hardcoded curated layout. Each route's `<PageHero>` and bottom CTAs stay in place either way; on `/about` the "Back to Home" link also still renders above the builder content.

## [0.6.6] - 2026-05-31

### Added
- **Page Builder — Page-Level Background (Phase 3)**
  - **Schema**: Added a `PageBackground` type to [content.ts](file:///c:/Users/techi/APPs/Stonehill/types/content.ts) (a strict subset of `SectionStyle`'s background fields) and an optional `pageBackground` property on `PageContent`. Matching `pageBackground` validator added to [pageSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) with the same enum / hex / range guards used for sections.
  - **Inspector**: Added a new "Page background" block to the page settings panel in [PageBuilderShell.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/PageBuilderShell.tsx). Reuses the [BackgroundPanel](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/BackgroundPanel.tsx) component verbatim, so admins get the same `None / Color / Image / Gradient` type chips plus position/size/repeat/attachment + overlay (image) or two-stop gradient builder.
  - **Public Render**: [\[slug\]/page.tsx](file:///c:/Users/techi/APPs/Stonehill/app/(public)/[slug]/page.tsx) wraps the page (hero + back-link + builder sections) in a relative container that applies the page-level fill, with an absolutely-positioned overlay div between the background and the content. Section-level backgrounds layer on top of the page background unchanged.

## [0.6.5] - 2026-05-31

### Changed
- **Page Builder — Background Type Selector (Phase 2)**
  - **Unified Type Picker**: Replaced the separate Background Color and Background Image controls in the Section + Row inspectors with a single Background panel headed by a `None / Color / Image / Gradient` chip selector. Switching types clears the inactive variants so the renderer + sanitizer never see conflicting data.
  - **Gradient Builder**: Added a new linear-gradient background type. Pick a From color, a To color, and an angle (0–360°) via a range slider; the preview swatch updates live. Stored on the section/row style as a structured `backgroundGradient: { from, to, angle }` object.
  - **Schema + Sanitization**: Extended `SectionStyle` in [pageBuilder.ts](file:///c:/Users/techi/APPs/Stonehill/types/pageBuilder.ts) with `backgroundType` and `backgroundGradient`, with matching enum/regex/range guards in [sectionStyleSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) and [sanitizeStyle](file:///c:/Users/techi/APPs/Stonehill/lib/pageBuilderSafety.ts) (gradient colors must be `#RRGGBB`; angle must be 0..360).
  - **Renderer**: [PageBuilderRenderer.tsx](file:///c:/Users/techi/APPs/Stonehill/components/shared/page-builder/PageBuilderRenderer.tsx) and the [SortableSection.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/SortableSection.tsx) canvas now use a type-aware fill resolver. When `backgroundType` is unset (pre-Phase-2 documents), the type is inferred from whichever of image / gradient / color is populated, so existing pages render identically without a data migration. The overlay continues to render only on image backgrounds (gradients/colors can be authored at full opacity directly).

## [0.6.4] - 2026-05-31

### Added
- **Page Builder — Section & Row Background Images (Phase 1)**
  - **Schema**: Extended `SectionStyle` in [pageBuilder.ts](file:///c:/Users/techi/APPs/Stonehill/types/pageBuilder.ts) with `backgroundPosition`, `backgroundSize`, `backgroundRepeat`, `backgroundAttachment`, `overlayColor`, and `overlayOpacity`. Added enum constraints to [sectionStyleSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) and the corresponding pass-through (with `isValidSafeUrl` and `#RRGGBB`/`0..1` regex/range checks) in [sanitizeStyle](file:///c:/Users/techi/APPs/Stonehill/lib/pageBuilderSafety.ts). `backgroundImage` was previously declared in the type but stripped on save — now it round-trips through the sanitizer.
  - **Inspector UI**: New shared [BackgroundPanel.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/BackgroundPanel.tsx) with image URL + Browse (opens the Media library), live preview thumbnail honoring position/size/repeat, dropdowns for Position (9 anchors) / Size (cover/contain/auto) / Repeat (4 modes) / Attachment (scroll/fixed parallax), and an Overlay block with color picker + opacity slider (live preview swatch). Wired into both the Section and Row inspectors. A Clear button resets every background field at once. Info icons explain each control.
  - **Public Render**: [PageBuilderRenderer.tsx](file:///c:/Users/techi/APPs/Stonehill/components/shared/page-builder/PageBuilderRenderer.tsx) now applies all background-image fields and renders the overlay as an absolutely-positioned div layered above the image but below content (content is wrapped with `relative` so it stacks above the overlay).
  - **Editor Canvas Preview**: [SortableSection.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/SortableSection.tsx) mirrors the same rendering so changes show up in real time. `attachment: fixed` is intentionally suppressed in the editor preview — it would anchor to the viewport instead of the section and confuse the WYSIWYG view.
  - **Out of scope (planned follow-ups)**: page-level background, background-type selector (None / Color / Image / Gradient), responsive desktop/tablet/mobile image variants, IntersectionObserver lazy-load + JS parallax.

## [0.6.3] - 2026-05-31

### Added
- **Page Builder Inspector — Info Icons**: Added a reusable [InspectorLabel](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/InspectorLabel.tsx) component that wraps the inspector's uppercase label style and accepts optional `tooltip` / `popover` props, plumbing straight into the same [InfoIcon](file:///c:/Users/techi/APPs/Stonehill/components/admin/shared/InfoIcon.tsx) (portal-positioned with auto-flip) used elsewhere in the CMS. Authored a curated set of ~15 tooltips/popovers across [BuilderInspector.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/BuilderInspector.tsx) on the controls that are easiest to misread — Section/Row Layout Structure, Column Vertical Alignment, Content Width, Image Source, Resize Behavior, Object Fit (popover with mode breakdown), Shadow, Corner Radius, Embed URL (popover with Google Maps source instructions), CTA Background Style / Background Image, Carousel Transition, IconBox Top Element / Title Level, and Label Padding. The remaining labels are intentionally untouched but trivial to extend later by swapping `<label>` for `<InspectorLabel tooltip="…">`.

## [0.6.2] - 2026-05-31

### Fixed
- **InfoIcon tooltips/popovers clipped near form edges**: When the trigger sat near the form's left edge (e.g. the Slide Title field), the floating panel was clipped by the form wrapper's `overflow-hidden` and could also overflow the viewport. Rewrote [InfoIcon.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/shared/InfoIcon.tsx) to render the panel through a `react-dom` portal into `document.body` with fixed positioning, plus an auto-flip placement algorithm that tries the preferred side first and falls back to whichever of top/bottom/right/left actually fits in the viewport (horizontal clamping handles the residual cases). Removed `overflow-hidden` from the form wrapper in [CmsModuleForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleForm.tsx) since the corners are still rounded by the form border and nothing inside actually overflows. Tooltip mode now uses React `onMouseEnter`/`onFocus` handlers (instead of CSS hover) so it benefits from the same placement logic.

## [0.6.1] - 2026-05-31

### Added
- **CMS Info-Icon Popover Mode**: Wired the InfoIcon component's popover mode into the CMS form. Added a `popover?: string` field on `FieldConfig` in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts); when set it takes precedence over `tooltip` and renders a click-to-open popover (wider, multi-line) instead of a hover tooltip. The PopoverIcon in [InfoIcon.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/shared/InfoIcon.tsx) now applies `whitespace-pre-line` for string content so `\n` in config maps to paragraph breaks. Demoed on the Homepage Slides `focalPointZoom` and Popups `frequencyMode` fields — both had multi-sentence descriptions that read much better as bulleted popovers.

## [0.6.0] - 2026-05-31

### Added
- **Global Info Icons in the CMS Form**
  - **InfoIcon Component**: New [InfoIcon.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/shared/InfoIcon.tsx) supports two modes — a CSS-driven hover/focus tooltip (with tap-toggle + click-outside + ESC for touch) and a click-driven popover for longer explanations. Both modes are keyboard accessible (`<button>` trigger with ARIA label / `aria-describedby`/`aria-expanded`), respect `motion-safe` for the fade animation, and take a `position` (top / right / bottom / left) and `width` for layout control. Tooltip mode is purely CSS-based on hover/focus so there's zero JS cost when idle.
  - **Form Integration**: Added an optional `tooltip?: string` field to `FieldConfig` in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts). [CmsModuleForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleForm.tsx) now renders an InfoIcon next to the field label whenever `tooltip` is set. Existing inline `description` paragraphs are preserved — the two are additive so longer guidance still reads inline.
  - **Initial Rollout**: Authored short tooltips across the standard CMS modules — Homepage Slides, Sermons, Events (including Recurring / End Conditions / Registration URL / Featured / Category), Announcements (priority, action URL, image), Leaders (photo, active, featured-on-homepage, category), Leader Categories, Resources (file vs external URL, category), and Ministries. Each tooltip is one short sentence; the Page Builder Inspector is intentionally out of scope for this PR (separate codepath, planned as a follow-up).

## [0.5.9] - 2026-05-31

### Added
- **Events — "Open Registration Link in New Tab" toggle**: Added optional `registrationOpenInNewTab` boolean on the `ChurchEvent` type and [eventSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts). The Event admin form in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts) renders the toggle directly under the Registration URL (with `showWhen` so it only appears once a URL is entered), defaulting to ON to match the previous behavior. The event detail page in [\[slug\]/page.tsx](file:///c:/Users/techi/APPs/Stonehill/app/(public)/events/[slug]/page.tsx) treats undefined as true and only sets `target="_blank"` + `rel="noopener noreferrer"` (and the external-link icon) when the toggle is on; flip it off per event to keep the registration link in the same tab.

## [0.5.8] - 2026-05-31

### Added
- **Events — Recurrence Time Overrides**: Added optional `recurrenceStartTime` / `recurrenceEndTime` (`"HH:MM"`) fields on the `ChurchEvent` type and [eventSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts). The [RecurrenceEditor](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/RecurrenceEditor.tsx) now renders two `time` inputs that default to the event's main Start/End time-of-day; admins can override to use a different time for every recurring instance without changing the event's first occurrence. When [getUpcomingEvents](file:///c:/Users/techi/APPs/Stonehill/lib/data/events.ts) shifts a recurring event to its next occurrence, the override times are applied before serializing, so EventCard renders the correct upcoming time.

## [0.5.7] - 2026-05-31

### Added
- **Events — "Event has no end date" toggle**: New `endsNever` boolean on the Event admin form in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts). When enabled, the End Date & Time field is hidden via `showWhen` and the schema in [validators.ts](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) skips the `endDateTime >= startDateTime` cross-field refine. `endDateTime` is now nullable on the `ChurchEvent` type, and the existing EventCard / event detail / shift logic already handled null end dates so single + recurring ongoing events render with start time only. The recurrence editor's own end-condition controls (Never / On / After N) continue to drive the RRULE itself, so an event marked "no end date" with recurrence "Ends Never" produces a true infinite RRULE.

## [0.5.6] - 2026-05-31

### Fixed
- **Upcoming Events list excluded recurring events whose anchor was in the past.** The Firestore query in [events.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/events.ts) filtered by `startDateTime >= now`, so a weekly event created in the past (e.g. Wednesday Night Prayer Meeting) never resurfaced even though it had future instances. `getUpcomingEvents` now fetches all published events, evaluates each recurring event's next occurrence via the new [nextOccurrence](file:///c:/Users/techi/APPs/Stonehill/lib/recurrence.ts) helper, and shifts the returned `startDateTime` / `endDateTime` to that next instance so the EventCard renders the upcoming date. Non-recurring past events still drop out; nothing changes for events with future anchor dates.

### Added
- **lib/recurrence.ts — Occurrence Calculator**: New `nextOccurrence(rule, anchor, after?)` function that walks DAILY / WEEKLY (BYDAY) / MONTHLY (BYMONTHDAY or BYDAY with positional prefix) / YEARLY rules forward from the anchor and returns the first occurrence at or after `after`. Honors COUNT and UNTIL end conditions and bails after a safety cap so malformed rules can't infinite-loop.

## [0.5.5] - 2026-05-31

### Added
- **Events — Preset Recurrence Editor**
  - **Visual Picker Replaces Raw RRULE**: Removed the free-text Recurrence Rule input from the Event editor. Admins now pick from Daily / Weekly / Bi-weekly / Monthly / Yearly / Custom, with contextual sub-controls (weekday checkboxes, monthly by-date vs by-relative-day, end conditions: never / on date / after N occurrences).
  - **RRULE Library**: New [lib/recurrence.ts](file:///c:/Users/techi/APPs/Stonehill/lib/recurrence.ts) handles parse → state → build round-trips and classifies an existing RRULE into the matching preset (FREQ=WEEKLY;INTERVAL=2 → Bi-weekly, FREQ=MONTHLY with prefixed BYDAY → Monthly relative-day, etc.). Unmappable patterns fall through to Custom.
  - **Editor Component**: New [RecurrenceEditor.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/RecurrenceEditor.tsx) renders the visual picker. Wired into the generic CMS form via a new `"recurrence"` field type in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts) (with `showWhen: data.recurring === true` so the editor only appears when the toggle is on). The generated RRULE is persisted to the same `recurrenceRule` field, so existing events load straight into the preset that matches.
- **Announcements — Open Action URL in New Tab**
  - **CMS Toggle**: Added an "Open Action URL in New Tab" boolean directly under the Action URL field in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts), with helper text "Enable this to open the Action URL in a new browser tab." Defaults to off so existing announcements keep opening in the same tab.
  - **Schema & Type**: Added optional `openInNewTab` to [announcementSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) and the `Announcement` type in [content.ts](file:///c:/Users/techi/APPs/Stonehill/types/content.ts).
  - **Renderer**: Plumbed the flag through [TopAnnouncementBar.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/TopAnnouncementBar.tsx) → [AnnouncementBannerCarousel.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/AnnouncementBannerCarousel.tsx) → [AnnouncementBanner.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/AnnouncementBanner.tsx). When enabled, the action link renders with `target="_blank"` and `rel="noopener noreferrer"`; otherwise it stays in-tab.

### Fixed
- **CMS Date Picker Off-By-One**: `<input type="date">` emits `"YYYY-MM-DD"`, which `new Date(...)` parses as UTC midnight. When the value was read back through local-time getters in [CmsModuleForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleForm.tsx) in any timezone west of UTC (e.g. CDT), the input flipped to the previous day on every render. Fixed by constructing the Date with the local-midnight constructor (`new Date(year, monthIndex, day)`) for `type: "date"` fields so the round-trip is stable. `datetime-local` was already correct.

## [0.5.4] - 2026-05-30

### Added
- **Homepage Welcome — Featured Leaders Control**
  - **CMS Field**: Added a "Featured on Homepage" toggle on the Leader admin form in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts), with a description explaining that the first two flagged leaders (by Sort Order) appear in the homepage Welcome section.
  - **Schema & Type**: Added optional `featuredOnHomepage` to [leaderSchema](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts) and the `Leader` type in [content.ts](file:///c:/Users/techi/APPs/Stonehill/types/content.ts).
  - **Renderer**: [WelcomeSection.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/WelcomeSection.tsx) now prefers leaders explicitly flagged for the homepage; if no leader is flagged it falls back to the previous behavior (top two active leaders by sort order) so existing sites keep rendering unchanged.
- **Media Library Delete (Single + Bulk)**
  - **Per-card Delete**: Added a Delete button to the hover overlay of each media card in [MediaGrid.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/media/MediaGrid.tsx). Opens a confirmation dialog naming the file before destruction.
  - **Bulk Delete Mode**: New "Select" toolbar action in [MediaManager.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/media/MediaManager.tsx) toggles a multi-select mode with per-card checkboxes, a "Select all" shortcut, and a `Delete (N)` toolbar button. Cancel exits without changes.
  - **API + Data Layer**: Added a `DELETE` handler in [route.ts](file:///c:/Users/techi/APPs/Stonehill/app/api/admin/media/route.ts) gated on the `media:manage` permission, capped at 100 ids per request. New `deleteMediaAsset` / `deleteMediaAssets` helpers in [mediaAssets.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/mediaAssets.ts) remove both the Firestore metadata doc and the underlying Firebase Storage object, reporting partial failures per id.
- **Active-Use Warning Before Media Delete**
  - **Cross-Collection Usage Scanner**: New [mediaUsage.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/mediaUsage.ts) scans every content collection (site settings, pages including builder block content, homepage slides, sermons, events, ministries, leaders, announcements, resources, popups) for references to each asset's signed Firebase download URL. Detection is JSON-substring exact, so builder-block image URLs inside `content: any` are caught too.
  - **Usage API Endpoint**: Added `POST /api/admin/media/usage` in [route.ts](file:///c:/Users/techi/APPs/Stonehill/app/api/admin/media/usage/route.ts), gated on `media:read`, returning a per-id list of usages with the area, doc id, and human-friendly label (page title, ministry name, etc.).
  - **Warning Dialog UX**: When a delete is requested in [MediaManager.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/media/MediaManager.tsx), the dialog opens immediately with a "Checking where this file is used…" loader, then either upgrades to an amber "Warning: this file is in active use" banner listing each reference (with the confirm button switching to "Delete anyway") or falls back to the normal confirmation. Bulk delete shows a per-file breakdown of only the files that are actually in use.
  - **ConfirmDialog Generalized**: [ConfirmDialog.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/shared/ConfirmDialog.tsx) now accepts a `ReactNode` description (to support the structured usage list) and a `confirmDisabled` prop (to block clicks while the usage check is in flight).
- **Watch Live Quick Link — Live Stream Indicator**
  - **Dynamic Card State**: When a YouTube broadcast is actually live (detected via `getLiveYoutubeBroadcast` and surfaced as `latestSermon.isLive` — the same signal the homepage "Watch Our Latest Sermon" section uses, independent of the admin's Show Live Banner toggle), the Watch Live card in [QuickActions.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/QuickActions.tsx) switches to a red gradient, replaces its description with "Streaming now," and shows a pulsing "LIVE" badge with a white radar dot (`animate-ping`) and an ARIA "Live stream currently active" status label.
  - **Soft Glow Animation**: Added a `pulse-glow` keyframe in [globals.css](file:///c:/Users/techi/APPs/Stonehill/app/globals.css) that animates only `box-shadow` (zero layout shift) and is gated on `prefers-reduced-motion: no-preference`. All other animations use the existing `motion-safe:` Tailwind variant.
  - **Default State Preserved**: When no broadcast is live, the card renders identically to its prior appearance — no badge, no animation, no color change.

## [0.5.3] - 2026-05-26

### Added
- **Leader Categories & Grouped Public Directory**
  - **CMS Management**: Added support for Leader Categories with dedicated CMS endpoints, custom drag-ordering, schema validation, and database helpers in [leaderCategories.ts](file:///c:/Users/techi/APPs/Stonehill/lib/data/leaderCategories.ts).
  - **Public Grouping**: Updated the public Leaders page [/our-leaders](file:///c:/Users/techi/APPs/Stonehill/app/(public)/our-leaders/page.tsx) to query leaders grouped dynamically by their Category, displaying them section-by-section using the customized category order.
- **Nested Rows Inside Sections (Page Builder)**
  - **Grid Layout Enhancements**: Introduced nested rows inside page builder sections to support multi-column layouts with granular height, custom padding, and order controls.
  - **Schema & Types**: Created validation logic and serialization utilities in [page-builder-rows.ts](file:///c:/Users/techi/APPs/Stonehill/lib/page-builder-rows.ts) and [pageBuilderSafety.ts](file:///c:/Users/techi/APPs/Stonehill/lib/pageBuilderSafety.ts).
- **New Page Builder Blocks (Gallery, Carousel, Countdown, Map, Icon/Image Box)**
  - **Media Gallery & Carousel**: Added configurable Gallery and Carousel blocks, including layout density, aspect ratio, image radius, border, and navigation styling.
  - **Countdown Block**: Added a Countdown block with target date/time fields, labels, text styling, and live countdown timer logic.
  - **Google Maps Integration**: Added a Google Map block to embed Google Maps using coordinates, address query, custom height, zoom, and border options.
  - **Icon/Image Box Block**: Implemented an Icon/Image Box block featuring image/icon styling controls (size, radius, border, shadow, and object-fit) for landing page layouts.
  - **H5/H6 Heading Levels**: Added support for H5 and H6 headings in heading/title blocks.
- **Optional Back Link & Hero Banner on Builder Pages**
  - **Navigation Header Controls**: Added configuration controls for builder-generated pages, allowing page authors to optionally show or hide a Back link or a Hero banner at the top of the page.
- **Smart Paragraph Paste Formatting**
  - **Preserved Line Breaks**: Configured paragraphs to preserve source line breaks (`white-space: pre-wrap`) when pasting text, avoiding merging multi-line copy into single blocks.

### Fixed
- **Page Builder Validation & SEO Counters**
  - **Field-level Error Feedback**: Implemented inline validation warning badges/borders and field-level validation errors inside the builder inspector.
  - **SEO Character Counters**: Added live character counters for page metadata title and description in the builder sidebar.

## [0.5.2] - 2026-05-24

### Added
- **Clickable Leader Cards & Details Modal**
  - **Interactivity Enhancements**: Converted [LeaderCard.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/LeaderCard.tsx) into a client component. Added a card lift transition effect (`hover:-translate-y-1 hover:shadow-lg`) and focus outline. Added an invisible overlay trigger button inside the card for seamless mouse and tab key click capture.
  - **Responsive Details Modal**: Implemented a responsive details modal using Headless UI `Dialog` and `Transition` with a backdrop blur overlay (`backdrop-blur-sm bg-slate-900/70`) and scale entrance animations.
  - **Preserved Circular Image Shape**: Styled the modal image container to perfectly match the card's circular frame and crop styling (`rounded-full overflow-hidden object-cover`) without stretching or distortion.
  - **A11y & Focus Control**: Configured full keyboard accessibility, including focus trapping inside the modal when open and focus restoration to the triggering card when closed.
- **Leaders Drag-and-Drop Reordering**
  - **CMS Panel ordering**: Enabled `@dnd-kit/sortable` row reordering for Leaders in the CMS admin panel list [CmsModuleList.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleList.tsx).

### Fixed
- **Leader Creation Validation**
  - **Missing Active Field**: Added the missing `active` field to the Leaders CMS schema configuration in [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts) to resolve validation errors when creating new leaders.

## [0.5.1] - 2026-05-23

### Added
- **Navigation Menu Management System**
  - **Dynamic Navigation Control**: Implemented a comprehensive Header & Footer Navigation Menu Management dashboard in the CMS, supporting custom labels, URLs (internal routes or external pages), and target window settings (same tab vs new tab).
  - **System Defaults & Reset System**: Established baseline menu configurations in [defaultMenus.ts](file:///c:/Users/techi/APPs/Stonehill/lib/constants/defaultMenus.ts) and added a "Reset to Default" button with a confirmation modal in [MenuManager.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/menus/MenuManager.tsx). Reverts menus in Firestore and fires server-side revalidation actions.
  - **Dynamic Live Site Fallback**: Updated [PublicHeader.tsx](file:///c:/Users/techi/APPs/Stonehill/components/layout/PublicHeader.tsx) and [PublicFooter.tsx](file:///c:/Users/techi/APPs/Stonehill/components/layout/PublicFooter.tsx) to fetch menu configurations from Firestore dynamically and automatically fall back to the system defaults when none exist.
  - **Firestore Rules & Types**: Added security rules for the `/menus` collection in `firestore.rules` and validation schemas in [validators.ts](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts). Added the menus endpoint route in `AdminSidebar.tsx` and collection keys in `collections.ts`.
- **Button Block Padding Controls**
  - **Configurable Button Padding**: Extended Page Builder Button Block settings in [BuilderInspector.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/BuilderInspector.tsx) with a granular padding control panel (Top, Right, Bottom, Left).
  - **Link/Unlink & Reset Actions**: Added a button to lock/unlock all sides for uniform scaling and quick-reset action back to theme defaults (12px top/bottom, 24px left/right).
  - **Canvas & Live Render Integration**: Integrated padding style injection in [BlockRenderer.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/page-builder/BlockRenderer.tsx) and public [PageBuilderRenderer.tsx](file:///c:/Users/techi/APPs/Stonehill/components/shared/page-builder/PageBuilderRenderer.tsx).

### Fixed
- **Public Layout Header Heights & Section Overlaps**
  - **Overlap Padding Adjustment**: Added a `hasOverlap` parameter to [PageHero.tsx](file:///c:/Users/techi/APPs/Stonehill/components/public/PageHero.tsx) to increase hero height and shift content upward when standard sections use negative margins (`-mt-16 md:-mt-24`).
  - **Uniform Heights**: Fixed the layout height discrepancy on About, Sermons (details), Resources, Ministries (details), and Events (details) pages by passing `hasOverlap={true}` so that all page headers render with consistent height across the site.

## [0.5.0] - 2026-05-21

### Added
- **Ministries Module Enhancements**
  - **Open in New Tab Option**: Integrated an "Open in New Tab" checkbox for the Ministry CTA button URL inside [CmsConfig.ts](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsConfig.ts). Extended database schema validation (`ministrySchema` in [validators.ts](file:///c:/Users/techi/APPs/Stonehill/lib/validators.ts)), type definitions ([content.ts](file:///c:/Users/techi/APPs/Stonehill/types/content.ts)), and applied conditional `target="_blank" rel="noopener noreferrer"` attributes on the dynamic public Ministry details page button.
  - **SEO Description Character Counter**: Added a dynamic, real-time character counter under the `seoDescription` textarea field in [CmsModuleForm.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleForm.tsx). Employs color warnings: slate-gray under 144 characters (90%), bold amber-600 warning from 144 to 160 characters, and bold red-600 error above 160 characters.
  - **Drag-and-Drop Ordering**: Enabled drag-and-drop row reordering for the Ministries admin table in [CmsModuleList.tsx](file:///c:/Users/techi/APPs/Stonehill/components/admin/cms/CmsModuleList.tsx), successfully reusing the robust `@dnd-kit/sortable` implementation. Fully customized list hint labels and toast success/error notifications to adapt dynamically to slides or ministries.

## [0.4.9] - 2026-05-20

### Fixed
- **Page Builder Media Resizing & Layout Reflow**
  - Implemented 60fps real-time visual column resizing in multi-column layouts by driving the active drag loop with inline CSS custom property overrides (`--col-width`) to bypass global `!important` stylesheet rules.
  - Added full proportional diagonal resizing (`se` corner handle) for image and video blocks while strictly preserving aspect ratio locks.
  - Fixed visual preview stretch/squish on active drag by scaling height along with width in real-time when aspect-ratio lock is active.
  - Mitigated image/video cropping by using `object-contain` for image wrappers and `aspect-video` for video frames, preventing framing issues during visual scaling.
  - Ensured seamless persistence of resized layouts (pixel height when unlocked, percentage width, dynamic columns) in serializable `builderData` for Firestore drafts.
  - Maintained complete compatibility with drag-and-drop (`dnd-kit`), mobile stacking rules, and block movement controls.
- **Public Rendering Stability & Error Boundaries**
  - Added recursive serialization verification in `lib/data/pages.ts` to fully strip nested Firestore `Timestamp` objects from `builderData` before crossing server/client component boundaries, eliminating production hydration build crashes.
  - Created a robust custom [error.tsx](file:///c:/Users/techi/APPs/Stonehill/app/(public)/error.tsx) error boundary for dynamic public routes, providing client diagnostics and safe UX fallback recovery options.

## [0.4.8] - 2026-05-18


### Added
- **Page Builder Pattern Library**
  - Created a centralized registry (`patternsCatalog`) of 12 branded page templates (Hero, About, Call To Action, Feature, General) matching the Stonehill design system.
  - Implemented `PatternPickerModal` to provide a visual interface for selecting templates.
  - Added deep-cloning and recursive ID regeneration in `PageBuilderContext` (`handleInsertTemplate`) to ensure no React key collisions when multiple templates are added to the canvas.
  - Integrated template insertion triggers into the `BuilderCanvas` interface.

## [0.4.7] - 2026-05-18

### Added
- **CMS Admin Navigation**
  - Added a "View Site" quick-link to the `AdminHeader` to allow administrators to easily open the main public-facing site in a new tab without leaving the CMS dashboard.
- **Hero Carousel Enhancements**
  - Enabled smooth automatic slide transitions using the `embla-carousel-autoplay` plugin (5-second default interval).
  - Configured auto-transition to seamlessly pause when a user hovers over the carousel and resume upon mouse leave.
  - Replaced the default lateral sliding animation with a premium, GPU-accelerated fade effect via `embla-carousel-fade`.
  - Manual left/right navigation arrows immediately reset the auto-transition timer to prevent unexpected early slide changes.

## [0.4.6] - 2026-05-17

### Added
- **Popup Frequency & Capping Control**
  - Integrated frequency controls into the Popups CMS layout (`CmsConfig.ts`) supporting three distinct display settings: "Show Every Time", "Show Once per Visitor", and "Show on Time Interval".
  - Created client-side frequency evaluation helpers (`lib/popup/frequency.ts`) leveraging `localStorage` for privacy-respecting visitor capping.
  - Implemented unit testing suite (`tests/popup/frequency.test.ts`) covering all frequency cooldown policies.
  - Updated `DynamicPopup.tsx` to respect visitor capping rules and automatically bypass display on suppression cooldown.
  - Enhanced cache stability in `lib/data/popups.ts` by leveraging `unstable_noStore` to prevent dynamic popup configurations from being locked into 5-minute Full Route caches.

### Fixed
- **CMS Admin Form Validation**
  - Added normalization from `undefined` to `null` for all declared form fields inside `CmsModuleForm.tsx`.
  - Resolves schema validation failures ("Required" / "Expected string, got undefined") when conditional fields hidden by `showWhen` logic remain untouched in form state.

## [0.4.5] - 2026-05-16

### Fixed
- **Livestream Thumbnail Display**
  - Updated the "Latest Sermon" section to automatically prioritize and display the thumbnail of an active livestream.
  - Added a pulsing red "LIVE" badge indicator to the corner of sermon cards when they are actively broadcasting.
  - Fixed an issue where the homepage would show the most recently recorded video rather than the currently ongoing live broadcast.
  - Ensured active livestreams are also pinned to the top of the Sermon Library grid.
- **YouTube Video Titles**
  - Implemented an HTML entity decoder to fix titles and descriptions that displayed `&quot;` and `&#39;` directly from the YouTube API, ensuring they render correctly across the site.

## [0.4.4] - 2026-05-15

### Added
- **Granular ISR Revalidation**
  - Implemented comprehensive public-side revalidation in `app/admin/cms/actions.ts` for all CMS modules (Sermons, Events, Ministries, Leaders, etc.).
  - Added support for automatic slug-based revalidation for dynamic pages, eliminating the 5-minute wait time for editor changes.
- **Content Formatting Utility**
  - Created `lib/contentFormatting.ts` to automatically handle paragraph wrapping and line breaks for CMS-authored content.
  - Integrated `formatPageContent` into About and Our Beliefs pages to ensure robust rendering of mixed HTML/prose content.

## [0.4.3] - 2026-05-15

### Added
- **Branding & Media Management**
  - Implemented a new "Branding & Media" section in the CMS for dynamic logo and favicon management.
  - Created `ImageUploadField.tsx` for secure, server-optimized asset uploads (WebP conversion, size limits).
  - Integrated dynamic Logo support across `PublicHeader`, `MobileNav`, and `PublicFooter`.
  - Converted site metadata to dynamic `generateMetadata()` for CMS-controlled browser favicons.

### Fixed
- **Logo Integration & Layout Symmetry**
  - Resolved a backend property access bug in the media upload pipeline that prevented URL retrieval.
  - Fixed a configuration mismatch where flattened Firestore keys (e.g., `general.logo_url`) were being read incorrectly as nested objects.
  - Optimized NavBar layout to prevent Church Name wrapping and ensured perfect horizontal symmetry between branding, menu items, and CTA buttons.
  - Refined Footer architecture to follow a 4-row structure (Name, Tagline, Logo, Social Icons) for improved visual balance.

## [0.4.2] - 2026-05-15

### Added
- **A11y & Motion Support**
  - Implemented keyboard navigation (arrow keys) and full ARIA semantics for the Hero Carousel.
  - Added OS-level `prefers-reduced-motion` support to the Hero Carousel and all interactive card hover animations.
  - Integrated `focus-visible` high-contrast rings across the Admin Dashboard sidebar and mobile navigation.

### Fixed
- **Security Hardening**
  - Closed an email enumeration vulnerability in the admin login by standardizing password reset success messages.
  - Implemented a strict Content-Security-Policy (CSP) in `next.config.ts`, including whitelisting for YouTube, ReCAPTCHA, and Google Maps.
- **UI/UX Polish**
  - Resolved a redundant time display bug in `EventCard` where single-time events showed duplicate ranges.
  - Fixed mobile layout wrapping in the global footer by optimizing the responsive grid for extra-small screens.
  - Added a fallback `favicon.ico` to prevent browser 404s on metadata requests.

## [0.4.1] - 2026-05-15

### Added
- **Premium UI Animations**
  - Implemented smooth, state-of-the-art hover effects for pastoral headshots (scale + translateY transitions).
  - Added interactive lift and shadow animations to all cards in the "This Sabbath" section.
  - Enhanced the "Divine Worship" card with subtle icon scaling on hover for a more premium feel.
- **Enhanced Admin Feedback**
  - Updated CMS update notifications to explicitly display which fields failed validation (e.g., missing legacy fields like `imageAlt`), allowing admins to quickly identify and fix data gaps.

### Fixed
- **CMS Validation & Legacy Support**
  - Resolved "CMS document data is invalid" errors by making newer schema fields (SEO title/description, recurring rules) optional for updates to legacy documents.
  - Fixed a critical backend bug where raw Firestore `Timestamp` objects were being rejected by Zod validators before they could be normalized to `Date` objects.
- **Build System Stability**
  - Fixed a persistent hang in `npm run build` on Windows by refactoring `cleanNextDevCache.cjs` to use asynchronous file operations with a 1-second timeout watchdog per directory, bypassing OS-level file lock deadlocks.

## [0.4.0] - 2026-05-15

### Added
- **Automated YouTube Sermon Integration**
  - Implemented dynamic sermon fetching from YouTube via Data API when enabled in settings.
  - Added `getYoutubeVideoById` service to fetch individual video metadata on demand.
  - Created a seamless adapter to map YouTube video payloads to the existing `Sermon` UI structure.
  - Integrated "Auto-Fetch Latest Sermons" toggle into `getSermons`, `getLatestSermon`, and `getSermonBySlug`.

### Fixed
- Resolved YouTube API `403 Forbidden` errors by adding a persistent `Referer` header to all server-side fetch requests, bypassing Google Cloud API key restrictions.

### Changed
- Improved Admin UI for YouTube settings with clearer instructions for multi-channel configurations.


### Added
- **Phase 15R-B: Global Design System Migration**
  - Migrated entire site to the new Stonehill brand palette: Blue (#1E3F66), Teal (#1C6B8D), and Yellow (#E7AB10).
  - Swapped legacy `stonehill-*` tokens (evergreen, gold, forest, etc.) with new brand tokens across 90+ components.
  - Implemented automated migration of neutral colors from warm stone tones to cool slate tones for better contrast with the new blue theme.
  - Applied Yeseva One (`font-display`) globally to all headings (h1-h6) with 0.02em letter spacing.
  - Integrated Reenie Beanie (`font-handwritten`) and brand yellow accent to all hero subtitles and section callouts.

### Fixed
- Fixed Next.js hydration mismatch error caused by browser extensions (ColorZilla) by adding `suppressHydrationWarning` to root layout elements.
- Cleaned up legacy typography overrides (`tracking-tight`) that were conflicting with the new display font spacing.

### Notes
- All legacy design tokens have been removed from `tailwind.config.ts` and `app/globals.css`.
- The site now strictly follows the 2026 Stonehill Church Brand Guide.
