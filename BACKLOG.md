# Stonehill Church Backlog

The single living engineering backlog. It replaces `TASKS.md` (security review of 2026-08-25) and the earlier architecture-review backlog; open items from both are carried over here. Priorities reflect risk, not implementation order. When a change touches an affected area, address the item in the same change when practical, or leave it here explicitly.

Last reviewed: 2026-12-22.

## Prioritized checklist

Work this list from top to bottom. Detailed evidence and acceptance notes remain in the sections below.

### P0 — Deploy and verify current fixes

- [x] Generate admin invitations from `ADMIN_APP_URL`, then Vercel's production project URL, instead of forcing the future public canonical domain.
- [x] Replace the immediate “Forgot password?” action with an accessible email-entry dialog and explain that pending invitees must accept their invitation before password reset is available.
- [x] Deploy the invite/reset changes to Vercel and set `ADMIN_APP_URL=https://stonehill-church.vercel.app` explicitly.
- [x] Rotate and resend the incorrectly linked pending Editor invitation after deployment, invalidating the old link.
- [x] Verify that accepting the corrected Editor invitation creates the account and permits login.
- [x] Replace the Firebase-hosted reset handler (fresh links were immediately rejected) with a Stonehill-owned, 30-minute, single-use reset flow backed by Firebase Admin and Resend.
- [x] Deploy the first-party reset flow and request one fresh production link for `web@stonehillchurch.org`.
- [x] Confirm the fresh Stonehill-hosted link updates the password and permits login with the new password.

### P1 — Security and production controls

- [x] **SEC-005:** Enforce `settings:critical:manage` for notification routing and giving destinations at UI, server-action, and Firestore-rule levels.
- [x] **QA-005:** Implement audit logging for CMS mutations, roles, and invite lifecycle events; correct the Firestore timestamp type.
- [x] **OPS-003:** Require the GitHub CI check in `main` branch protection.
- [x] **OPS-005:** Enforce App Check on public forms in production.
- [x] **OPS-006:** Enable Firestore TTL cleanup for `passwordResetTokens.expiresAt` after the collection is created in production.
- [x] **SEC-007:** Keep invite and password-reset tokens out of server-visible URLs and redeem them by POST.
- [x] **EVT-001:** Show and repeat event times in the church's time zone (live event pages show UTC times).
- [x] **CMS-001:** Editors publish/unpublish with confirmation; image ratio and focal point persist; all-day / TBA events; optional SEO; announcement call-to-action links.

### P2 — Regression protection and maintainability

- [x] **QA-003:** Add media-validation, page-builder migration, and end-to-end smoke coverage.
- [x] **QA-006:** Standardize admin session helpers and remove or implement unused permissions.
- [x] **QA-004:** Replace page-builder `any` usage with discriminated block types and compatibility fixtures.
- [x] **QA-007:** Upgrade remaining dependency majors deliberately and retire overrides when upstream permits.
- [x] **QA-009:** Tailwind CSS 4 migration with tailwind-merge 3 (done 2026-12-20). TypeScript 7 remains blocked upstream (see QA-009 below); the sanitizer blocker was removed 2026-12-22.
- [x] **QA-008:** Fix the 16 React Compiler hook-rule findings from eslint-config-next 16, then make those rules errors again.
- [x] **PERF-002:** Restore safe caching on the public `[slug]` route.

### P3 — Accessibility, performance, and polish

- [x] **A11Y-001:** Complete admin skip navigation and desktop About-menu keyboard behavior.
- [x] **PERF-001:** Lazy-load off-screen carousel media without layout or motion regressions.
- [x] **UI-002:** Improve admin empty and filtered-no-results states.
- [x] **UI-001:** Replace the placeholder favicon with the official brand asset.
- [x] **CMS-002:** Page-builder block style presets (padding, margin, font size, font weight) have no effect on the public page.
- [x] **A11Y-002:** Page-builder button blocks render below the 44px touch-target size.
- [x] **PERF-003:** Page-builder images skip the Next.js image resizer (full-size downloads).
- [x] **UI-003:** New icon-text and icon-box blocks show the word "star" instead of an icon.
- [x] **CMS-003:** End actions for events and announcements (draft, archive or Trash when they end) and a restorable Trash.
- [x] **EVT-002:** Long-running recurring events without an end date disappear from the public site after about four years (weekly) or 1,500 days (daily).
- [x] **CMS-004:** Every public page editable in Pages (structured sections, drafts, preview links, revisions) with no visible change.
- [x] **UI-004:** The admin header shows the raw record id on item pages (for example "Site Site Chrome").
- [x] **CMS-005:** Alt text saved in Media is not carried over when the image is used.
- [x] **OPS-009:** Admin tabs opened before a deploy keep running the old editors (Vercel serves them the old deployment).

- [x] **CMS-006:** Settings is the only source of contact details and service times; search-engine data no longer uses the Spokane seed address or the stonehillsda.org domain.
- [x] **CMS-007:** Ministries accept image uploads; large photos are compressed in the browser before upload.
- [x] **CMS-008:** Menus: add dropdown (submenu) links to other websites that open in a new tab, from the CMS.
- [x] **I18N-001:** Language routing: /es and /sw addresses, English unchanged, language switcher, html lang, hreflang sitemap. Hidden until I18N-004.
- [x] **I18N-002:** Fixed site text (buttons, labels, form text, dates) in Spanish and Swahili.
- [x] **I18N-003:** CMS content translated with Google Cloud Translation, stored per language, editable in the CMS (Translations); "translated automatically" note on Spanish and Swahili pages.
- [x] **I18N-004:** Publish Spanish and Swahili (add to `PUBLISHED` in lib/i18n/config.ts), canonical/hreflang tags on every page, verify on production.
- [ ] **I18N-005:** Native-speaker review of the Spanish and Swahili wording: the fixed site text in lib/i18n/messages (written by Claude) and the machine translations in Admin → Translations. Check Swahili times: Google writes morning times in Swahili time ("9:30am" → "saa 3:30 asubuhi").
- [x] **CMS-009:** Podcast block in the page builder: paste a podcast's RSS feed (.xml) and the page lists the newest episodes with a player.
- [x] **CMS-010:** Page Builder workspace redesign: tabs, three-panel editor (structure, canvas, settings), sticky toolbar with undo/redo and save status, named and hidden sections, delete confirmation, device preview, unsaved-changes protection.
- [x] **CMS-011:** Page Builder follow-ups: canvas uses the public renderer for content blocks, block Typography/Spacing/Background groups, server draft autosave where it cannot publish, Back/Forward unsaved-changes warning.
- [x] **CMS-012:** Canvas draws image, video, spacer and podcast blocks with the public renderer; Borders & Effects settings group; spacer heights fixed; Back/Forward guard no longer leaves an extra history entry.
- [ ] **I18N-006 (optional):** Server HTML of 404 pages is Next's error shell (`<html id="__next_error__">`, empty body); the page, its language and wording appear once the browser runs the page's JavaScript. Cause: two root layouts (public `[lang]` and admin), so Next has no single root layout to build the 404 from. Visitors are not affected; fixing it means one root layout for the whole app.
- [ ] **CONTENT-001:** Replace placeholder content found by comparing the site with stonehillchurch.org (owner and church content; see below).

### Optional maintenance

- [x] **OPS-004:** Announcement-field backfill applied 2026-12-20 (2 legacy documents; re-run dry run reports 0).

## Needs owner action (not code)

### OPS-008 — Rotate the Firebase Admin service-account key (urgent)

- **Status:** Complete — verified 2026-12-27. The owner created key `21bc0519…`, set it in Vercel (Production and Preview) and `.env.local`, redeployed, then deleted all three older keys (`1f005e9f…` was the leaked one, created 2026-05-10; `bc746285…` and `b1fd9090…` from 2026-05-17 were unused). Google's public certificate list for the service account no longer contains any of them. Production pages and admin sign-in work on the new key. Review found nothing unexpected: 5 Auth users, all known; every audit-log actor is a known user or the end-action job. (Direct writes made with a stolen admin key would not appear in the audit log; Cloud Audit Logs in the Google Cloud console are the place to look if anything ever seems off.)
- **Why:** `scripts/read-settings.js` (added in commit 2e5cd4f, 2026-07-11) contained the production Firebase Admin private key in plain text. The repository has been public since 2026-11-14, so the key must be treated as compromised: it grants full admin access to Firestore, Auth and Storage. The file was removed on 2026-12-27, but the key stays in git history and in any copy made while the file was public. Removing the file does not revoke the key.
- **How:** Google Cloud console → IAM & Admin → Service Accounts → `firebase-adminsdk-fbsvc@…` → Keys: add a new JSON key, put its private key in Vercel's `FIREBASE_ADMIN_PRIVATE_KEY` (Production and Preview) and in `.env.local`, redeploy, check the site loads, then **delete the old key** (the one created before 2026-07-11). Afterwards review Firebase Auth users, Firestore and Storage for anything unexpected, and check Cloud Audit Logs for service-account activity from unknown IPs.

### OPS-007 — Set CRON_SECRET for the daily end-actions job

- **Status:** Complete — verified 2026-12-27. `CRON_SECRET` was added 2026-12-22 (Production and Preview). The job authenticated and ran on schedule: on 2026-12-23 at 06:07 UTC it moved the ended "Pathfinder Spring Campout" event to draft (audit log, actor `system:end-action`). No rotation needed unless the value was shared.
- **Why:** `vercel.json` runs `/api/cron/end-actions` daily at 06:05 UTC. Vercel sends `Authorization: Bearer $CRON_SECRET`; without the variable the job returns 401 and changes nothing.
- **Impact while unset:** none on the website (ended items with an end action are hidden at their end time anyway). Their stored status changes only when someone opens the Events or Announcements admin list.
- **How:** Vercel → Project → Settings → Environment Variables → add `CRON_SECRET` (Production) with a random value of at least 16 characters, then redeploy. Check: Vercel → Project → Cron Jobs lists `/api/cron/end-actions`; after a run its log shows `[cron/end-actions] applied N end action(s)`.

### OPS-003 — Require CI before merging to `main`

- **Status:** Complete — verified 2026-12-05
- **Evidence:** GitHub reports `main` as protected with required-status-check enforcement for non-admins. The required check is exactly `Lint, typecheck, test, build`, owned by the GitHub Actions app. Direct privileged pushes report the protection violation and require an explicit bypass; ordinary merges cannot proceed without the check.

### OPS-004 — Optional: backfill announcement fields

- **Status:** Complete — 2026-12-20
- **Evidence:** `--apply` filled slug, summary, category and channel flags on `potluck-this-sabbath` and `vbs-volunteers` with their read-time values; a second dry run scanned 3, changed 0. Neither was publicly visible, so no page changed.

### OPS-005 — Enforce App Check on public forms

- **Status:** Complete — 2026-12-13
- **Evidence:** `APPCHECK_FORMS_MODE=enforce` is live. Production returns 401 `APP_CHECK_FAILED` for missing and forged tokens; a token issued to the live contact form verifies, and the owner's submission was saved.
- **What had been broken:** the debug token was enabled in Vercel, `stonehill-church.vercel.app` was missing from the reCAPTCHA key, and Firebase App Check API was missing from the API key's allowed APIs.
- **Rollback:** set `APPCHECK_FORMS_MODE=monitor` in Vercel Production and redeploy.
- **Domain switch:** the API key and the reCAPTCHA key already allow `stonehillchurch.org` and `www.stonehillchurch.org`.

### OPS-006 — Enable TTL cleanup for password reset tokens

- **Status:** Done 2026-12-19 — policy shows Serving in the Firestore TTL tab (confirmed by owner)
- **Why:** Reset tokens are hashed, expire after 30 minutes, and cannot be reused, but Firestore does not physically delete expired documents unless a TTL policy is enabled.
- **How:** Enable a Firestore TTL policy for `passwordResetTokens.expiresAt`, matching the existing policy on `rateLimits.expiresAt`.

## P1 — Security and abuse prevention

### SEC-005 — Enforce (or remove) the `critical` settings permission

- **Status:** Complete — 2026-11-28
- **Evidence:** Notification routing can expose confidential prayer requests, and the giving destination controls where donations are sent. Both are derived as critical from their trusted key/group, so an ADMIN cannot bypass the guard with `critical: false` or a mismatched group.
- **Resolution:** The Settings UI is read-only for critical groups unless the session has `settings:critical:manage`; `adminCms` independently enforces create/update/delete authorization and persists the derived marker; Firestore rules repeat the key/group check as defense in depth. Existing documents remain compatible and require no migration.

### SEC-007 — Invite tokens in URL query strings

- **Status:** Complete — 2026-12-12
- **Resolution:** Invite and password-reset links put the token in the URL fragment (`lib/linkToken.ts`); `useLinkToken` clears it from the address bar, and lookup/accept/reset all take it in a request body.
- **Follow-up:** `readLinkToken` still accepts `?token=` for links sent before the change. Invites last at most 30 days, so that fallback can be removed after 2027-01-15.

### SEC-008 — Public-site CSP still allows inline scripts

- **Status:** Open (accepted trade-off)
- **Evidence:** The admin console uses a per-request nonce; the public site keeps `'unsafe-inline'` in `script-src` to preserve ISR caching. Public HTML sinks are sanitized server-side with an explicit `sanitize-html` allow-list, which is the primary defense.
- **Resolution:** Revisit with hashed inline scripts or Next.js SRI support if it becomes practical.

### EVT-001 — Event times are shown and repeated in UTC

Found 2026-12-19 while testing the console with a signed-in editor. The admin form turns the editor's local time into UTC before saving (correct), but the public pages format it on the server, which is UTC on Vercel. The live "Wednesday Night Prayer Meeting" page shows "2:00 AM - 3:30 AM" for an event stored as 02:00 UTC (9 PM Central). Recurring events are also expanded with the server's local-time setters (`lib/recurrence.ts`, `applyTimeOverride` in `lib/data/events.ts`), so the weekday, the "HH:MM" overrides and daylight-saving changes are all computed in UTC; the events list only looks right because it sets and prints the hour in UTC.

Fix: do the occurrence and override arithmetic in `CHURCH_TIME_ZONE` (`lib/utils.ts`) and format every event date and time with it (`EventCard`, `events/[slug]`, `live`, `church-bulletin`). Test with `TZ=UTC`, across a DST change, and against the stored production events before deploying. Date-only fields (sermon and announcement dates) are stored as local midnight and print correctly in UTC; leave them unless tests show otherwise.

## P2 — Quality and regression protection

### QA-003 — Expand automated coverage around critical flows

- **Status:** Done 2026-12-19 — authorization (239 tests), invite flow (28), public forms API (30), media uploads (50), page-builder documents (73), and a headless-Chrome check of 12 public and admin pages in CI.
- **Evidence:** 60 Vitest tests cover popups, announcements and the rate limiter. Authorization (`lib/permissions.ts`, `lib/auth.ts`, the `adminCms` role × action matrix), the invite flow, public forms, media validation and page-builder migration have no tests.
- **Resolution:** Start with pure authorization logic (highest value, no emulator needed), then route tests for forms and invites, then a small end-to-end smoke suite.

### QA-004 — Strengthen page-builder types and compatibility tests

- **Status:** Done 2026-12-19 — `PageBlock` is a union keyed by block type (`types/pageBuilder.ts`), one normalization/migration module (`lib/pageBuilderDocument.ts`), a save schema per block type, render snapshots for legacy, current, nested-row, responsive and both published documents. No `any` remains; `no-explicit-any` is an error.
- **Evidence:** ESLint reported 121 `no-explicit-any` warnings, concentrated in `components/admin/page-builder/` and `lib/pageBuilderSafety.ts`. `PageBlock.content` was untyped, and the save schema accepted any content, including blocks nested in row blocks.
- **Resolution:** Discriminated union keyed by block type, centralized normalization/migration, fixtures for legacy, current, nested-row and responsive documents. Once the count is near zero, raise `no-explicit-any` back to an error.

### QA-005 — Implement audit logging (currently dead code)

- **Status:** Complete — 2026-12-05
- **Evidence:** CMS create/update/publish/archive/delete/reorder operations, user role/access changes, and invitation create/resend/accept/revoke operations now write an audit entry in the same Firestore batch or transaction as the mutation. Entries use a Firestore server timestamp and contain actor, target, safe changed-field metadata, and a display name without copying content bodies or invite tokens.
- **Resolution:** The existing dashboard Recent Activity panel now displays readable audit actions; only roles with `audit_logs:read` can retrieve history. Firestore Rules deny every client audit write, update, and delete so only trusted server operations can create immutable entries. Existing data requires no migration.

### QA-006 — Standardize admin session helpers

- **Status:** Done 2026-12-19 — API routes use `requireAdminSessionForRequest`; pages, layouts and server actions use `getCurrentAdminSession`; signed-in pages moved to `app/admin/(console)` whose layout always checks; unused permissions and helpers removed. Enforced by `tests/auth/session-conventions.test.ts`.
- **Evidence:** Routes mix `requireAdminSessionForRequest` (cookie or bearer) and `getCurrentAdminSession` (cookie only) without a documented rule. The admin layout still relies on the middleware-set `x-stonehill-pathname` header to skip its check for public admin paths; every admin page now also checks the session itself.
- **Resolution:** One convention per route type, documented; remove unused permissions (`users:delete`, `content:submit_for_review`) or implement them.

### QA-007 — Dependency majors still pending

- **Status:** Done 2026-12-19 (PRs #18–#22, each merged after CI and checked on production)
- **Result:** `npm audit` 14 → 0 (dev included). Upgraded Firebase 13.5, Next.js 16.5 (`middleware.ts` → `proxy.ts`, Turbopack builds, native ESLint flat config), Vitest 5, ESLint 10, `@types/node` 24, lucide-react 1 (dropped brand icons kept in `components/shared/BrandIcons.tsx`), plus in-range updates (React 19.3, Firebase Admin 14.7). Retired 4 of 6 overrides: `dompurify`, `websocket-driver`, `@grpc/grpc-js`, `postcss` under `next`.
- **Overrides still in place:** `jose` 4.15.9 under `jwks-rsa` (Vercel functions failed with ERR_REQUIRE_ESM on the ESM-only version, commit 86d78c6); `htmlparser2` 10.0.0 under `sanitize-html` (removed 2026-12-27: every domutils 3.x it pulled in has high-severity advisories, and the fixed domutils 4.1 is ESM-only; sanitize-html is bundled into the server chunks, so htmlparser2 12 runs on Vercel, guarded by `scripts/checkSanitizerBundled.mjs` in CI); `postcss-selector-parser` 6.1.6 under `@tailwindcss/typography` (added: typography 0.5.20 pins 6.0.10, which has a moderate advisory; Tailwind 3.4.19 already uses 6.1.6).
- **Moved to QA-009:** Tailwind 4 + tailwind-merge 3 and TypeScript 7. The isomorphic-dompurify/jsdom constraint was retired by replacing that server sanitizer with `sanitize-html` on 2026-12-22.

### QA-009 — Tailwind CSS 4 and upstream-blocked majors

- **Status:** Tailwind part done 2026-12-20; the sanitizer dependency blocker was removed 2026-12-22; TypeScript 7 remains blocked upstream.
- **Tailwind 4 (done):** upgrade tool, then manual fixes: the generated `@theme` referenced itself (brand colours and fonts), so colours are literal and next/font now sets `--font-roboto/--font-yeseva/--font-reenie`; element styles moved into `@layer base` (unlayered CSS beats all Tailwind 4 utilities, e.g. `a { color: inherit }` beat `text-white`); restored v3 border, placeholder and button-cursor defaults; reverted tool edits to stored values (`outline`, `blur`) and prose; `block` added to 84 inline labels inside `space-y` stacks (v4 puts the gap on the label as margin-bottom, which inline elements ignore); hidden-last-child stack switched to `gap`. Verified with 112 desktop/mobile screenshots (public and admin) against Tailwind 3: remaining differences are styles v3 never generated (`stonehill-*/NN` opacity tints: v3 could not apply opacity to `var()` colours) and `leading-*` now beating responsive `text-*` line heights.
- **Watch for:** in `space-y-*` stacks, a hidden last child or an inline child loses or adds spacing; prefer `flex flex-col gap-*`.
- **Server sanitizer (done 2026-12-22):** isomorphic-dompurify 4 with jsdom 31 could not run in Vercel functions, and the jsdom 26 compatibility pin later pulled a high-severity `parse5` advisory. Replaced the browser-emulation stack with `sanitize-html`, retained the explicit tag/attribute allow-list, restricted links and images to safe schemes, and kept the CI `require(esm)` smoke guard. The `jsdom` override is gone; `sanitize-html` now uses its own `htmlparser2` 12 (ESM-only); it works on Vercel because Next bundles it, and CI fails if it ever becomes an external package. `jwks-rsa` 4.1 still cannot require `jose` 6, so the jose 4 pin remains.
- **TypeScript 7:** blocked until typescript-eslint (and eslint-config-next) accept it; both currently require TypeScript below 6.1.

### QA-008 — React Compiler hook-rule findings

- **Status:** Done 2026-12-19 (see Completed).
- **Evidence:** eslint-config-next 16 enables react-hooks v7 rules. They flag 16 places (set to warnings in `eslint.config.mjs` so the Next 16 upgrade stayed a dependency-only change): `set-state-in-effect` ×12 (prop-to-state syncing in CmsModuleList, PendingInvitesTable, AnnouncementBannerCarousel and LiveStatusProvider; "mounted" flags in BuilderCanvas and InfoIcon; fetch-on-mount in MediaManager; dialog reset in InviteUserDialog; storage and media-query reads in DynamicPopup and HeroCarousel; countdown ticks), `immutability` ×2 (MenuManager compares against refs that an effect reads), `purity` ×2 (`Date.now()` during render in LiveStatusProvider and the editor countdown preview).
- **Resolution:** Derive values during render instead of copying them into state; use `useSyncExternalStore` for client-only reads; adjust state while rendering when a prop changes (React docs pattern). Then set the three rules back to error.

### PERF-002 — Revisit `force-dynamic` on the `[slug]` catch-all route

- **Status:** Done 2026-12-19. The real cause was wider: `getActivePopup()` (rendered by the shared public layout) called `noStore()`, so every public page rendered per request despite `revalidate = 300`, and an ISR page that regenerated hit `DYNAMIC_SERVER_USAGE`. Removed it (the client already closes a popup at its end time; saving a popup flushes the layout; a newly started popup can take up to 5 minutes to appear). `[slug]` and the announcement, event, ministry and sermon detail routes are now ISR (`generateStaticParams` returning `[]`). Fixed `revalidatePath` patterns that omitted the `(public)` route group and so did nothing in Next 16; page changes also flush `/(public)/[slug]` (covers deletes and renamed slugs). `tests/cache/revalidate-paths.test.ts` guards both.
- **Evidence:** `app/(public)/[slug]/page.tsx` opts the whole route out of caching because of a past `DYNAMIC_SERVER_USAGE` crash.
- **Resolution:** Isolate the dynamic read behind `unstable_cache` as `lib/data/siteSettings.ts` and `lib/data/menus.ts` already do.

## P3 — Accessibility, performance, and polish

### A11Y-001 — Complete keyboard navigation polish

- **Status:** Done 2026-12-19. Admin: a "Skip to main content" link is the first tab stop and moves focus to `<main id="admin-main">`; sidebar and mobile navs are labelled "Admin" and mark the current page with `aria-current`. Public header: submenus follow the WAI-ARIA disclosure-navigation pattern. The parent stays a link, and a separate toggle button (`aria-expanded`/`aria-controls`) opens the submenu. Enter/Space toggle; Arrow Down/Up open and focus the first/last item; inside, arrows wrap and Home/End jump; Escape closes and returns focus to the button; tabbing away closes; closed submenus are out of the tab order (previously `focus-within` opened them for every Tab). Hover still works. Only opacity animates, because a transitioned `visibility` is still hidden on the first frame and `focus()` would fail.
- **Acceptance:** Keyboard users can skip repeated admin navigation and operate the desktop About dropdown with expected focus, arrow, Escape and activation behavior.

### PERF-001 — Audit public carousel media loading

- **Status:** Done 2026-12-20. Measured first: on the home hero, native lazy loading already held back slides 3-4 on desktop but fetched 3 of 4 on mobile, and slide 3 sometimes faded in before its image had loaded. The page-builder carousel (used on /about) rendered every slide as an eager `<img>`, so React 19 preloaded all of them at high priority. `lib/hooks/useSlideMedia.ts` now decides which slides render media: the current slide, then the slide ahead once the current one has loaded, plus the slide behind when the visitor points at or focuses the carousel; a requested slide stays. Used by `HeroCarousel` (driven by Embla's `select` event; Embla `slidesInView` reports every slide with the Fade plugin, so it cannot be used) and the page-builder `CarouselBlock` (first image stays eager, since it may be the LCP image). The page-builder carousel also stops animating under reduced motion. Result: every hero slide is loaded before it fades in; mobile home page loads 65 KB less in the first 3 s; /about preloads one carousel image instead of all; no layout shift.
- **Acceptance:** Off-screen slide media is deferred (Embla `slidesInView`) without layout shift, broken transitions or reduced-motion regressions.

### PERF-003 — Page-builder images skip the Next.js image resizer

- **Status:** Done 2026-12-20. `pbImageProps` (`lib/pageBuilderImage.ts`) uses `next/image`'s `getImageProps` to give page-builder `<img>` elements a resized `src`/`srcSet`/`sizes` when the host is allowed by `images.remotePatterns` (a test keeps the two lists in step) or the image is local; SVG, GIF, data URIs and other hosts keep their original URL. Only those attributes change, so layout is identical (image boxes measured equal on all four CMS pages). Image bytes: /about 395 → 268 KB (desktop), 377 → 181 KB (mobile); pastors-corner 187 → 123 KB / 170 → 106 KB. Small icon images are left as they are. Found on the way: the 11 images the patterns referenced (`/images/…`) do not exist, so a page built from a pattern showed broken images; patterns now leave the image empty (the editor asks for one, keeping the alt text as a hint), and a test checks pattern images exist.
- **Evidence:** Page-builder blocks render plain `<img>` with the stored URL, so visitors download the original upload. The /about carousel image `013-scaled.webp` is 211 KB as stored and 68 KB at 1200 px through `/_next/image`.
- **Resolution:** Use `next/image` (with `sizes`) for images on hosts in `images.remotePatterns`, and keep plain `<img>` for other hosts.

### UI-001 — Replace placeholder favicon with the official brand asset

- **Status:** Done 2026-12-20. The brand asset was already in the media library: the owner had set Settings → Favicon to the church logo (a 1481 px, 85 KB WebP that every first visit downloaded). `scripts/generate-icons.mjs` turns the logo into a real `favicon.ico` (16/32/48; the old one was Next's globe SVG with an .ico name), 192/512 px PNGs, and an Apple touch icon on white; `app/manifest.ts` adds a web manifest for home screens. A favicon set in Settings still wins and is now served through the image optimizer at 64/256 px (1.5 KB). To change the bundled icons, rerun the script with the new logo.

### UI-002 — Improve empty states in admin data views

- **Status:** Done 2026-12-20. One `AdminEmptyState` component. CMS lists (all 10 modules): an empty module says "No sermons yet", explains where items appear on the site (`emptyHint` in `CmsConfig`), hides the search box, and offers "New …" only with create permission; a search with no matches says "No sermons match “…”" with a Clear search button (also Escape) that refocuses the box, and a screen-reader status announces the count. Form submissions: "No submissions match these filters" with Clear filters (which also resets the inputs) versus "No form submissions yet"; the filter labels are now tied to their inputs. Media: "No media yet", and nothing misleading when loading failed. Also fixed: "New …" was a button inside a link (invalid nesting). Removed the unused `DataTable`.
- **Acceptance:** Empty and no-results states distinguish a new module from a filtered search and offer the next action when permitted.

### CMS-002 — Block style presets do nothing on the public page

- **Status:** Done 2026-12-20. Approved block presets are translated to real CSS (`blockPresetStyles` in `lib/pageBuilderStyle.ts`) and stay inline, so they still override a block's own classes. Found two more pattern bugs on the way: nine patterns stored `fontFamily: "var(--font-handwritten)"`, which the sanitizer dropped (now accepted as an alias, and the patterns use `handwritten`), and their responsive section paddings (`py-16 md:py-24` and two others) were dropped, so pattern sections had the default `py-12` (now approved). No published page uses any of these, so live pages are unchanged (their snapshots did not move); pages built from patterns now look as designed. Known gap: the editor preview still ignores block colour and typography styles (the inspector has no controls for them).
- **Evidence:** `PageBuilderRenderer` puts block `style.padding`, `margin`, `fontSize` and `fontWeight` (Tailwind class names such as `text-4xl`) into inline CSS, e.g. `font-size:text-4xl`, which browsers ignore. The inspector does not offer these settings; only pattern templates set them, so no published page uses them today.
- **Resolution:** Apply them as class names (they pass the approved-preset list), or drop them from the patterns. Either changes how pattern-based pages look, so compare before and after.

### A11Y-002 — Page-builder buttons below touch-target size

- **Status:** Done 2026-12-20. Button blocks use the standard size (`min-h-[44px]`); the /about "Learn More" button went from 36px to 44px. The editor preview now uses the same button classes as the published page (it was a rounded pill with different colours). (The button is on /about, not pastors-corner.)
- **Evidence:** Button blocks pass `size="md"`, which is not a Button size, so no size class (and no `min-h-[44px]`) is applied. Buttons are about 36px tall. The renderer now passes `null` to keep today's look.
- **Resolution:** Use the default size so buttons are at least 44px tall; check the pastors-corner page, which has a button.

### UI-003 — Default icon shows the word "star"

- **Status:** Done 2026-12-20. New icon blocks start with ⭐; the inspector field says it takes an emoji (it suggested typing names like "user") and is labelled; known names stored by older blocks ("star", "user", "calendar", …) show as their emoji (`lib/pageBuilderIcons.ts`). Decorative icons are hidden from screen readers (one had alt text "Icon"). The two live icon boxes on pastors-corner use images and are unchanged.
- **Evidence:** New icon-text and icon-box blocks start with `icon: "star"`, and the icon field is rendered as text, so the page shows "star".
- **Resolution:** Default to an emoji or leave it empty, and say in the inspector that the field takes an emoji.

### EVT-002 — Old recurring series drop off the public site

- **Status:** Done 2026-12-22.
- **Evidence:** `nextOccurrence` in `lib/recurrence.ts` stops after 1,500 steps, so a weekly series started more than about four years ago (daily: 1,500 days) gets no next date and drops off the Events page and calendar. End actions guard against this (a series without COUNT/UNTIL never ends), so it cannot trash such a series.
- **Resolution:** Daily and weekly searches now jump to the cycle nearest `after` and calculate the exact occurrence ordinal from the original anchor, preserving `COUNT` and `UNTIL`. Regression tests cover old daily and weekly rules plus counted series beyond the former cap.

### UI-004 — Admin header shows raw record ids

- **Evidence:** `components/admin/AdminHeader.tsx` titles the page from the last URL segment, so item editors show their Firestore id: `/admin/pages/site-site-chrome` reads "Site Site Chrome", and events, sermons and custom pages show random ids.
- **Status:** Done 2026-12-27. `adminPageTitle` (`components/admin/adminPageTitle.ts`) uses the sidebar label for the section and adds "Edit", "New" or "Page content"; it never shows the id.
- **Resolution:** Show the section name (or the item title passed from the page) when the last segment is a record id.

### CMS-005 — Media alt text carried over when an image is picked

- **Status:** Done 2026-12-27. The media picker returns the asset's alt text with its address; `altForPickedImage` (`lib/mediaAlt.ts`) fills the field's alt text: a new image takes its Media alt text, the same image keeps hand-written alt text, and a new image without Media alt text clears the old description so the form asks for one. Covers Pages image fields, CMS forms (`altField` on media fields in `CmsConfig`) and page-builder image, card, icon-box, gallery and carousel images. Backgrounds are decorative and unchanged.

### OPS-009 — Reload prompt for outdated admin tabs

- **Evidence:** 2026-12-27 an editor tab opened before PR #42 still showed the old page builder at `/admin/pages/site-give`; Vercel keeps serving a tab the deployment it loaded. Saving there could have overwritten a built-in page.
- **Status:** Done 2026-12-27. `NewVersionBar` compares the commit the page was rendered by with `GET /api/version` (fetched without cookies, so it reaches the current production deployment) every 5 minutes and on focus, and offers a reload. It never reloads by itself.

### CMS-006 — Settings as the only source of contact details and service times

- **Status:** Done 2026-12-27.
- **Evidence:** Production Settings held real values in the grouped records (`contact`, `service_times`) but also older dotted seed records with placeholders: `contact.address` "1487 Stonehill Ridge Road, Spokane, WA 99203", `contact.phone` "+1-509-555-0117", `contact.email` "office@stonehillsda.org", `seo.address.*` (Spokane), `seo.siteUrl` "https://stonehillsda.org" (a domain that does not resolve), `seo.twitterHandle` "@stonehillsda", `service_times.sabbath_school` "Saturdays · 9:30am". Grouped records win on the pages, but the search-engine data had no grouped equivalent: the live site told search engines the church is in Spokane, and canonical links, the sitemap and robots.txt pointed to stonehillsda.org. The code also had built-in Spokane contact fallbacks.
- **Resolution:** `lib/siteInfo.ts` has no contact or service-time fallbacks; empty values are hidden on every page (contact, I'm New, Plan Your Visit, location band, Live). Settings shows example times as placeholders only and no longer saves them. Structured-data address is parsed from Settings → Contact Information. The canonical site address comes from `NEXT_PUBLIC_SITE_URL` (default `https://stonehillchurch.org`), not Settings. The Fellowship Meal time was saved to Settings (2026-12-27) so nothing visible changed. A guard test fails if the seed placeholders reappear in app code.
- **Follow-up (needs approval, deletes data):** remove the 19 dotted seed records from `siteSettings` (`contact.*`, `seo.address.*`, `seo.siteUrl`, `seo.twitterHandle`, `service_times.*`, `social.*`, `general.churchName`, `general.tagline`) so they cannot confuse anyone later.

### CONTENT-001 — Placeholder content (compared with stonehillchurch.org, 2026-12-27)

Placeholders in the new site's content, what the live church site says, and who fixes them:

| Where | Placeholder in the new site | Real value / source | Fix by |
| --- | --- | --- | --- |
| Ministries → Stoneworks Pathfinders | Name "Stoneworks Pathfinders"; leader "Director Jamal Wright"; Sundays 4:00–6:00pm (Sept–May); stock photo; pathfinders@stonehillsda.org | "Austin Knights Pathfinder Club"; Director Laurie Chodorow, Deputy Simeon Rotich; meets bi-weekly on Saturdays and some Sundays, August–June; grades 5–10 | Church confirms; editor updates |
| Ministries → Adventurers Club | Leader "Maribel Cardenas"; 2nd & 4th Saturdays 3:00–5:30pm; adventurers@stonehillsda.org | "Stonehill Squires Adventurer Club"; Director Eva Nyaribo, Assistant Robel Tebedge; ages 4–10 (pre-K–4th grade) | Church confirms; editor updates |
| Ministries → Bread of Life | Leader "Elder Lyn"; stock photo; breadoflife@stonehillsda.org | Tacos for the homeless, Sundays 9–10 AM at "Church Under the Bridge" (under I-35 between 7th & 8th St); leader not named on old site | Church confirms leader and email |
| Ministries → Adventist Youth Society, Health & Wellness, Music, Adult Sabbath School | Leaders Brianna Ortiz, Dr. Renee Fitzgerald, Aiden Cole, Carla Nguyen; meeting times; stock photos; ay@, health@, music@, sabbathschool@stonehillsda.org | Old site: Sabbath School every Saturday 10:00–11:00 AM; no leaders, times or emails for the others | Church provides real details or unpublishes |
| Ministries missing from the new site | — | Prayer Ministry (Wednesdays 7:00 PM), Stewardship–Finance, Women's, Men's, Prison, Family Life, VBS | Church decides which to add |
| Ministry contact emails | 7 addresses at stonehillsda.org (domain does not exist; mail bounces) | Real addresses to be provided (old site uses contact@stonehillchurch.org; prayer team uses prayforme@stonehillchurch.org) | Church provides; editor updates |
| Resources and Church Bulletin | "Sabbath Bulletin — May 9, 2026" → stonehillsda.org/bulletins/2026-05-09.pdf; "Membership Transfer Request" → stonehillsda.org/membership-transfer; Q2 2026 lesson guide (expired) | Upload real bulletins; point Membership Transfer to /membership-transfer; current quarter's lesson | Editor |
| Events | "Community Health Fair", "Spring Week of Prayer" (stock photos, past); "Pathfinder Spring Campout" at Lake Wenatchee State Park (Washington state) | Not on old site | Editor trashes |
| Sermons (database) | 4 invented sermons (speakers "Pastor Daniel Reyes", "Elder Marcus Hadley", "Pastor Naomi Whitfield"); not shown publicly (the site lists YouTube sermons) | Real sermons come from the YouTube channel | Delete (needs approval) |
| Test leftovers | "TEST DELETE Publish Check" draft event and draft announcement | — | Delete (needs approval) |
| Event cards | ~~Stock Unsplash photo when an event has no image~~ Done 2027-01-02: cards without a picture show the church logo from Settings | Church photo or logo | Code (done) |
| Leaders (confirm, may be newer than the old site) | Head Deaconess Diana Ejim; Eric Whichelow (facilities); Joshua Gantalao (elder in training) | Old site: Head Deaconess Lillian Hutton; Anton Kotzev, Facilities Coordinator | Church confirms |
| Service times (confirm) | Divine Worship 11:00am only; home slide "Breakfast Fellowship 9:00 AM - 9:45 AM" | Old site: "Divine Service 11:00 am & 1:00 pm"; Breakfast 9:00–10:00 AM. Times were confirmed by the church on 2026-12-26, so the new site is kept as is | Church confirms the slide wording |

Also seen: the old site's "Our Mission" page is itself Lorem ipsum, so there is nothing to copy from it; About, Beliefs, the home welcome text, Pastor's Corner and leader bios in the new site match the old site.

## Completed

| Item | Date | Change | Verification |
| --- | --- | --- | --- |
| I18N-001 language routing for Spanish and Swahili (hidden until published) | 2026-12-28 | branch `feat/i18n-routing` | Decisions (owner, 2026-12-28): auto-translate CMS content with Google Cloud Translation, editors can correct; Spanish and Swahili; translations live at once, marked "Automatically translated". Public routes moved to app/(public)/[lang]; English served by a rewrite so addresses are unchanged; /en/… redirects 308 to the plain address; separate admin root layout; global 404 for unmatched admin addresses; public cache refreshes go by route file (all languages). `tests/i18n/routing.test.ts`, extended `tests/cache/revalidate-paths.test.ts`; 1,179 tests pass. Production compared with the local English build on 26 routes at desktop and phone sizes: text identical, pixels identical apart from the known video/carousel noise. Local build with Spanish and Swahili turned on: switcher changes language and remembers it, html lang follows, header/footer links (including new-tab ones) keep the language, an English address with the cookie goes to the chosen language, /sw/no-such-page shows the 404 page, sitemap lists 114 URLs with hreflang, no console errors. Also fixed the phone menu, which was clipped to 64px on production (header blur); it now fills the screen |
| I18N-002 fixed site wording in Spanish and Swahili | 2026-12-29 | branch `feat/i18n-site-text` | Dictionaries in lib/i18n/messages (en/es/sw; the Messages type makes a missing translation a type error). Server components read the language with next/root-params (lib/i18n/server), client components with useMessages(). Covers form labels, hints, placeholders, buttons and error messages (one shared submit helper; field names in errors are translated; values saved for the admin stay English), screen-reader text, header/footer fixed text, live badges, leader cards, popups, page-builder widgets, announcement categories, service names, error page, detail-page not-found titles and breadcrumbs. Dates use es-US and sw with 12-hour times. A renamed custom page now redirects within the visitor’s language. English output unchanged: 26 routes compared with production at desktop and phone sizes, text identical. `tests/i18n/site-text.test.tsx`; 1,195 tests pass. Wording editors manage (headings, buttons from Pages, menus) is I18N-003. Translations written by Claude; a native speaker should review before I18N-004 |
| I18N-003 CMS content translated automatically and editable | 2026-12-29 | branch `feat/i18n-cms-translation` | lib/translation: units.ts picks the visible text out of each kind of content (including page-builder blocks, Pages sections and menus), google.ts calls Cloud Translation v3 with the Firebase Admin credential (HTML kept, `{placeholders}` protected), resolve.ts decides what to reuse, re-translate or keep (edited wording survives English changes and is flagged), store.ts saves to the `translations` collection in a transaction. The public data getters translate on Spanish/Swahili pages only; English returns the untouched data. Admin: Translations list with counts, per-item editor, "Translate everything now" (84 published items translated). Footer default links are now translated too. Checked on a local production build: /es and /sw pages show translated content and the note, an edit shows on the public page and "Translate again automatically" restores it, no console errors; English text identical to production on 26 routes. 1,221 tests pass. Google writes morning times in Swahili time ("9:30am" → "saa 3:30 asubuhi"); include this in the native-speaker review |
| CMS-010 Page Builder workspace | 2027-01-02 | branch `feat/page-builder-workspace` | Tabs (builder / content / SEO / settings) over one shared state; three panels with collapsible structure navigator and grouped settings; sticky toolbar with undo/redo (history in PageBuilderContext, 800 ms merge window, 100 steps), device switch, zoom, save status; section `name`/`hidden` (types, schema, normalizer, renderer, podcast feed loader); delete confirmation with screen-reader announcement; deep id regeneration on duplicate; spacing presets and inherited/overridden markers; text color; iframe preview at 820/390px; unsaved-changes guard and local recovery copy. `tests/page-builder/workspace.test.tsx` (25 tests). Local production build: signed-in browser run on a new unsaved page (tabs, add/duplicate/rename/hide/delete with confirm, undo/redo by button and keys, keyboard reorder in the navigator, tablet switch leaves values unchanged, preview at 390px, leave warning, 800px drawers, no page errors); save flow on a temporary "ZZ Test Workspace" page (create, Ctrl+S stays in the editor, hidden flag stored, double click saves once, invalid slug keeps edits and marks the tab, recovery copy restored after reload), page deleted afterwards; ministry and About content editors opened read-only; 23 of 26 public routes identical to production, 3 differ only by live-stream state |
| CMS-012 Page Builder canvas and effects | 2027-01-02 | branch `feat/cms-012` | `PublicBlockRenderer` `editorFill` for image/video inside the editor resize frame; spacer outline; podcast episodes on the canvas via `previewPodcastFeedAction` (cached feed, content:update) and the exported `PodcastFeedsContext`; `BlockEffectsGroup` (corner radius, shadow, border, rounded) moved out of Content, with a new image Drop shadow option; spacer options store rem lengths and `spacerHeight` maps older `h-*` values (production scan: one spacer, About, `h-8` = 2rem, unchanged); `leaveTo` replaces the Back/Forward guard entry when leaving in the app. `tests/page-builder/cms012.test.tsx` (7 tests). Local production build, signed in, unsaved new page: image (alt chip, resize handle, shadow from Borders & Effects), YouTube thumbnail, spacer 2rem to 4rem, NPR feed episodes on the canvas; leaving by link with unsaved changes asks, history length unchanged, one Back returns to the editor; no page errors |
| CMS-011 Page Builder follow-ups | 2027-01-02 | branch `feat/cms-011` | `PublicBlockRenderer` exported from `PageBuilderRenderer.tsx` and used by the editor canvas for content blocks (`usesPublicRendering`, warnings as chips via `blockWarnings.ts`); `BlockStyleGroups.tsx` (Typography, Spacing, Background from the approved lists); server autosave (`autosavePlan`: page drafts for built-in and live custom pages, in-place with saved status for unpublished pages/ministries, none for published ministries and new documents; 60 s idle, 5 min max wait); Back/Forward guard. `tests/page-builder/cms011.test.tsx` (7 tests). Local production build, signed in: canvas heading uses public markup, block groups and undo work, Back with unsaved changes asks and stays; on a temporary "ZZ Test Workspace" page autosave saved the new section after 60 s, an unsaved "Published" choice stayed draft in Firestore; a published ministry shows no autosave; page deleted afterwards |
| CMS-009 Podcast block; event card logo fallback; custom-page title fix | 2027-01-02 | branch `feat/podcast-block` | New page-builder block "Podcast": feed address, episodes to show (1–20), show/hide podcast info and episode descriptions, "Check feed" in the inspector (server action, content:update). lib/podcast: `feedUrl.ts` refuses IP addresses, local names, ports and logins (also on save and for every redirect, followed by hand); `feed.ts` reads RSS with fast-xml-parser (documents declaring entities refused; summaries turned into plain text); `server.ts` downloads with an 8 s timeout and 8 MB limit and caches the parsed result for an hour (failures not cached). Public pages render through `ServerPageBuilder`, which loads the feeds; the editor canvas shows a placeholder. CSP gains `media-src 'self' https:` so episodes play from any podcast host. Event cards without a picture show the church logo (calendar icon if no logo). Custom-page titles no longer repeat the site name. `tests/page-builder/podcast.test.tsx`, `tests/events/event-card-fallback.test.tsx`; 1,242 tests pass. Local production build: a temporary published "ZZ Test Podcast" page with the NPR News Now feed showed 3 episodes in English and Spanish (dates localized), audio metadata loaded under the CSP; the editor listed Podcast, warned on http://127.0.0.1, and Check feed reported the podcast and newest episode; test page and its translation record deleted |
| I18N-004 Spanish and Swahili published | 2026-12-29 | branch `feat/i18n-publish` | `PUBLISHED` lists en, es, sw. lib/seo.ts `localeSeo`/`languageAlternates` give every page a canonical in its own language, hreflang links for all three languages plus x-default (English) and og:locale with alternates; the sitemap uses the same helper. Detail pages, built-in pages and custom pages pass their language (custom pages had no canonical of their own and inherited the home page's). Pages kept out of search get no hreflang. Checked on a local production build without preview flags: /es, /sw pages 200, unknown /sw page 404, /en/… 308, a Spanish cookie sends /events to /es/events, head tags correct on home, list and detail pages in all three languages, sitemap 114 URLs, English text identical to production on 26 routes (apart from the language switcher, now visible). 1,222 tests pass. Native-speaker review is I18N-005 |
| CMS-008 external-link submenu items in Menus, opening in a new tab | 2026-12-28 | branch `feat/menu-external-submenu` | `tests/menus/external-submenu.test.tsx` (menu helpers, allowed/refused links, desktop and mobile markup); local production build signed in as Super Admin: "+ Submenu" on Resources → External URL turned "Open in new tab" on → saved; public header (desktop dropdown and phone menu) showed the link with target=_blank, rel=noopener noreferrer and "(opens in a new tab)"; editing showed it as a submenu item; deleted and saved. The production header menu was backed up first and compared afterwards: identical. No console errors |
| CMS-007 ministry image picker with upload; browser compression for large photos | 2026-12-27 | branch `feat/ministry-image-upload` | `tests/media/image-compression.test.ts`; local production build signed in: a 5.91 MB 4000×3000 JPEG uploaded in Media was compressed to 1.25 MB (2400×1800 WebP), previously refused over 2 MB; uploading inside the ministry picker selected the image and filled its alt text, preview loaded; both test images deleted |
| CMS-005 Media alt text filled in when an image is picked | 2026-12-27 | PR #45 | `tests/media/picked-alt.test.ts`; local production build signed in: picking an image for the Give banner (Pages) and for a new event (CMS form) filled the alt field with the asset's alt text from `mediaAssets`, word for word; nothing saved |
| OPS-009 reload prompt for outdated admin tabs | 2026-12-27 | PR #45 | `tests/admin-ui/new-version-bar.test.tsx`; production `/api/version` returns the deployed commit; a signed-in production admin tab opened on d2c9811 showed the bar after the next deploy, and Reload cleared it |
| UI-004 admin header shows the section name instead of record ids | 2026-12-27 | branch `fix/admin-header-title` | `tests/admin-ui/page-title.test.ts` (section labels, ids never shown, new/content pages, fallbacks); 1,103 tests; typecheck and lint clean |
| CMS-004 every public page under Pages: 22 site pages, 4 detail templates, header and footer; drafts, preview links, revisions | 2026-12-27 | PR #42 | Preview and production compared with the pre-change baseline on 26 routes at desktop and mobile: text identical, pixels identical apart from known noise. Production seeded 2026-12-27 (27 records; home, about and beliefs adopted with their old values kept as a revision). On production: draft → preview link in a signed-out browser → publish → restore → publish on Give, Home, I'm New, Contact and Events. The live page was unchanged while in draft; revoked links return 410; with the Events banner changed, the rest of the page was identical. Public client SDK denied on drafts and revisions. All 7 forms submit with their original messages (honeypot path, so nothing was stored or emailed). Service times the same on every page. 38 sitemap URLs return 200 and /home1 returns 308 to /. 1,100 tests pass. Test preview links turned off; no drafts left |
| Server HTML sanitizer no longer depends on vulnerable `parse5`/jsdom compatibility pin | 2026-12-22 | branch `fix/old-recurring-events` | 977 tests including sanitizer security regressions; audit 0; CommonJS/Vercel load smoke; lint 0 errors; typecheck and production build pass |
| EVT-002 long-running daily and weekly recurring events remain visible | 2026-12-22 | branch `fix/old-recurring-events` | 973 tests; new coverage for old unbounded and counted rules beyond 1,500 occurrences; lint 0 errors; typecheck and production build pass |
| CMS-003 end actions for events and announcements; Trash with restore | 2026-12-20 | branch `feat/end-actions` | `tests/events/end-actions.test.ts` (27: end rules incl. recurring COUNT/UNTIL and never-ending series, run-once and reset on date change, public hiding, cron auth, restore permissions); local production build against production Firestore with two disposable items: public pages 404 at once, cron 401 without/with wrong secret, applied exactly the 2 test items and 0 on re-run, admin list catch-up, Trash view, restore sticks, dashboard "Automatic"; found and fixed a crash (Firestore timestamp sent to the client); test items deleted |
| UI-001 site icons from the church logo; Apple touch icon and web manifest | 2026-12-20 | branch `ui/favicon` | `tests/site/icons.test.ts` (real ICO and PNGs, default vs Settings favicon, optimizer only for allowed hosts, manifest icons exist); production build: icon links, files and manifest return 200 with the right types, Settings favicon served at 1.5 KB; admin check 30/30, smoke 12/12 |
| PERF-003 page-builder images resized by Next.js; missing pattern images removed | 2026-12-20 | branch `perf/page-builder-images` | `tests/page-builder/images.test.ts` (hosts in step with next.config, resized vs original URL cases); pattern-image existence test; production snapshot diffs are image attributes only; browser comparison against production on 4 CMS pages at desktop and mobile (same image boxes, all loaded, fewer bytes); admin check 30/30, smoke 12/12 |
| CMS-002, A11Y-002, UI-003 page-builder style presets, 44px buttons, emoji icons | 2026-12-20 | branch `fix/page-builder-buttons-icons` | `tests/page-builder/style-presets.test.ts`, `buttons-icons.test.tsx`; snapshot changes reviewed line by line (production page snapshots unchanged apart from the button size class); built CSS contains the new responsive classes; browser check 10/10 (/about button 44px at desktop and mobile, was 36px in production; pastors-corner icons unchanged); admin check 30/30, smoke 12/12 |
| UI-002 admin empty and no-results states | 2026-12-20 | branch `ui/admin-empty-states` | `tests/admin-ui/empty-states.test.tsx` (empty with/without create permission, no-match, Clear search, Escape, count announcement); signed-in check on a production build 48/48 (no-match, count, Clear search and focus on all 10 CMS lists against live data; forms filter message, label, Clear filters; media); admin check 30/30, smoke 12/12 |
| PERF-001 carousel media loads current slide, then the next | 2026-12-20 | branch `perf/carousel-lazy-media` | `tests/perf/slide-media.test.tsx`; fixture snapshots show later slides deferred; browser check on a production build 17/17 (hero: 2 of 4 images at load, every slide loaded before it fades in through a full autoplay loop, hover fetches the previous slide, no layout shift; /about: one preload, Next always shows a loaded image; reduced motion: no transitions, hero still works); production baseline failed 5 of these; admin check 30/30, smoke 12/12 |
| A11Y-001 admin skip link and keyboard-operable header submenus | 2026-12-19 | branch `a11y/skip-nav-about-menu` | `tests/a11y/desktop-nav.test.tsx` (markup); keyboard check on a production build 30/30 (About menu: Tab order, Enter, arrows with wrap, Home/End, Escape returns focus, Tab-away closes, hover and click; admin: skip link first, visible, moves focus to main, `aria-current`); admin check 30/30, smoke 12/12 |
| PERF-002 public site cached again (ISR) | 2026-12-19 | branch `perf/slug-caching` | Build: all public pages static/ISR except `/live`; local `next start`: repeat visits `x-nextjs-cache: HIT`; disposable page and event: published, cached, edit visible on next visit, archive/unpublish gives 404 at once; regeneration after flush has no errors; smoke 12/12; guard test fails on the old code (4 dead patterns + noStore) |
| QA-008 React Compiler hook rules: 16 findings fixed, rules are errors; countdown hydration mismatch fixed | 2026-12-19 | branch `fix/react-hooks-rules` | Browser check on a production build 21/21 (menus unsaved state, invite dialog resets, media library loads, editor and public countdown tick, no hydration errors, info popover); old code showed React #418 on the same page in production; disposable page deleted; admin check 30/30, smoke 12/12 |
| QA-007 dependency majors: audit 14 → 0, Firebase 13.5, Next.js 16.5, Vitest 5, ESLint 10, lucide-react 1; 4 of 6 overrides retired | 2026-12-19 | PRs #18–#22 | Each step: CI green, then production smoke test (12 public pages) and signed-in admin check (30 pages); Next 16 also checked locally (route modes identical, CSP/nonce/redirect headers); lucide icon classes identical on public pages |
| QA-004 typed page-builder blocks, central normalization, save schema per block type, CSS value guards; no `any` left and the lint rule is an error | 2026-12-19 | branch `refactor/page-builder-types` | 872 tests pass in Central, UTC and Tokyo; render snapshots of 7 fixtures and 12 patterns unchanged by the refactor; editor check on a production build (all 17 block types added, saved, reopened, published, viewed; test page deleted) |
| EVT-001 event times in church time; CMS-001 editor publishing, image crop persistence, all-day/TBA events, optional SEO, CTA links | 2026-12-19 | branch `fix/events-publishing-media` | 783 tests pass in Central, UTC and Tokyo; editor acceptance run (38 checks) on a UTC build; test items deleted |
| Signed-in console check: fixed redirect loop on pages a role cannot open, React hydration errors on six admin lists, UTC times in admin views | 2026-12-19 | branch `fix/console-permission-redirects` | Signed in as an editor: all 26 console pages and 4 item pages load with no errors, also with the server in UTC; 37 new tests fail on the old code |
| QA-006 Admin session convention, `(console)` route group, dead permissions removed | 2026-12-19 | branch `refactor/admin-session-permissions` | 639 tests pass; built app: forged cookie redirected on all console pages, CSP nonce on login/invite/reset |
| OPS-006 TTL policy on `passwordResetTokens.expiresAt` | 2026-12-19 | owner | Serving in Firestore console |
| QA-003 phase 3: media upload and page-builder tests, browser smoke test; fixed 9 bugs they found (see CHANGELOG) | 2026-12-19 | branch `test/media-builder-e2e` | 597 tests pass; 19 new tests fail on the old code; browser check passes on a production build |
| SEC-001 Sanitize CMS-authored HTML (explicit allow-list on all `dangerouslySetInnerHTML` sinks) | 2026-08-29 | `071f35f` | Merged in `5e9ac42`; sanitizer dependency replaced 2026-12-22 |
| Close direct client writes to `formSubmissions` | 2026-08-29 | `071f35f` | Rule now `allow create: if false` |
| Admin console CSP with per-request nonce | 2026-08-29 | `071f35f` | Public site: see SEC-008 |
| QA-003 phase 1: authorization tests; fixed `/admin` prefix match gating public slugs like `/administration` | 2026-11-14 | branch `test/auth-permissions` | 370 tests pass; built app: `/administration` 404, `/admin/*` 307 to login |
| DEP: Next.js 15.5.29 (RCE, cache poisoning), sharp 0.35.5, firebase-admin 14 | 2026-11-14 | `607959a` | Build, tests, sharp/firebase-admin runtime smoke tests |
| SEC-003 Shared Firestore rate limiter for forms; invite lookup/accept limits | 2026-11-14 | `25d4ce7` | Unit tests; 429 + headers verified against Firestore |
| Delete dead `/api/admin/invites/*` routes (state-leaking validate endpoint) | 2026-11-14 | `25d4ce7` | No references remain |
| QA-001 GitHub Actions CI (lint, typecheck, test, build, critical audit) | 2026-11-14 | `47d3219` | Full sequence passes from clean `npm ci` with no secrets |
| QA-002 ESLint CLI with flat config; lint errors fail the build | 2026-11-14 | `47d3219` | 0 errors |
| Fix rules-of-hooks crashes in `BlockInspector` and `LatestSermonSection` | 2026-11-14 | `47d3219` | Lint clean |
| Generic CMS error messages; dashboard session check; media size copy; dead `lib/storage.ts` and `app/api/media` | 2026-11-14 | `8c52069` | Lint, typecheck, tests |
| Announcement channels, public pages, homepage section; announcements no longer end a day early | 2026-11-14 | `4c46b6a`, `6731fa6` | Unit tests; pages verified against production data |
| SEC-002 App Check verification on `POST /api/forms` (monitor mode; enforcement is OPS-005) | 2026-11-14 | this change | Unit tests; monitor and enforce verified against Firebase with missing/forged tokens |
| SEC-006 Editor media self-approval: decided to keep auto-approve; storage rule documented as direct-upload defense in depth | 2026-11-14 | this change | Decision by owner |
| OPS-001 Firestore rules deployed (announcement `publishToWebsite` read rule) | 2026-11-14 | owner | Deployed by owner |
| OPS-002 TTL policy on `rateLimits.expiresAt` | 2026-11-14 | owner | `ttlConfig.state: ACTIVE` |
| Fix production outage: ERR_REQUIRE_ESM from jwks-rsa 4 / jose 6 on Vercel | 2026-11-14 | `86d78c6` | Reproduced with require(esm) disabled; all routes 200 in production; CI smoke test now runs the same way |
| First-party admin password reset flow (hashed 30-minute token, one-time redemption, session revocation) | 2026-11-28 | `45e67b7` | 451 tests; lint/typecheck/build and CI pass; production route live |
| SEC-005 Critical settings permission enforcement | 2026-11-28 | this change | 458 tests; ADMIN bypass and no-write regressions covered; lint/typecheck/build pass |
| QA-005 Atomic CMS, user-role, and invite lifecycle audit logging | 2026-12-05 | this change | 461 tests; lint/typecheck/build pass; Firestore server timestamps and server-only writes |
| SEC-007 One-time tokens moved to the URL fragment (invites and password reset); invite lookup is POST-only | 2026-12-12 | this change | 472 tests; headless Chrome against the production build: token absent from every request URL and Referer, address bar cleared, old links still open |
| OPS-005 App Check enforced on public forms | 2026-12-13 | `dec6225` + owner settings | Production: missing/forged token 401; live form token verifies; owner submission saved |
| OPS-003 Require GitHub CI on `main` | 2026-12-05 | repository setting | GitHub branch API: protected; required check `Lint, typecheck, test, build`; enforcement for non-admins |
| SEC-004 zod 3 → 4 (memory-exhaustion advisory); partial-update default/refinement regressions caught by new characterization tests | 2026-11-14 | branch `chore/zod-4` | 131 tests; schema pass/fail and parsed output identical to zod 3; strict smoke test |
