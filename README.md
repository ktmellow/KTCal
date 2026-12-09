# KTCal

A phone-first, local-first weekly planner. TypeScript, Vite, vanilla DOM/CSS, Zod and
Vitest; no backend, paid services or UI framework required.

## Quick start

KTCal shows your week as a grid of day boxes. Tap **+** on a day to add a task, tap a task
to edit it, and long-press to mark it done. Connect a Google account in settings to sync
tasks with a dedicated "KTCal" calendar and see your other calendars' events. Your data
stays on your device and the app works offline once installed.

- **Install on a phone:** open the hosted HTTPS site, then Add to Home Screen (iPhone, Safari)
  or Install app (Android, Chrome).
- **Develop:** `npm ci && npm run dev`, then see below for tests and builds.
- **Deploy to GitHub Pages:** `npm run build:pages` and publish `dist/` (served from `/KTCal/`).

## Run

Node.js **22.12+** (or 20.19+).

```bash
npm ci
npm run dev                         # http://localhost:5173 (development, no service worker)
npm test                            # focused date, persistence, OAuth and sync tests
npm run lint
npm run build                       # strict TypeScript + dist/ + versioned service worker
npm run preview -- --port 4173 --strictPort   # http://localhost:4173 (production PWA)
```

The main view is a **weekly day-box grid**, with one card per task and no hourly
rows or duration-based spacing. Phones use two wide day boxes per row, with Sunday
spanning the final row. Each task appears once on its saved date, including overnight
tasks. Optional times and durations remain visible metadata and still sync normally.
Tap the compact **+** in a day's header to create an item, or a task to edit it.
Adding never occupies a task row. Long-press a
task to strike it through as done (long-press again to undo). The **full-screen week grid is the landing page**, with
no separate overview or restore/maximize toggle. Settings remains in the header;
the sync button and conflict notices remain available above the grid. Successful
syncs don't show a banner (so the page never shifts); the toolbar shows a
"Last sync: HH:MM" stamp beside the pending-sync count, and errors still appear as
banners. Each day's
expand button shows that day full-screen; Back to week or Escape returns to the
week grid. Busy weeks scroll vertically without truncating tasks.
Open `/phone.html` for a live **390 × 844 phone-sized preview** on desktop.

Daily tasks support notes, edit/delete/completion, an optional start time and 5–1440
minute duration. Without a time, tasks become single-day all-day events.
Optional **Invitee emails** accepts one or more comma-separated addresses. Saving
keeps invitations local until you connect or tap Sync. Google event insert/update/delete
requests use `sendUpdates=all` to notify guests of invitations, changes and cancellations.
Removing an email removes that guest on the next sync. Existing guest RSVP metadata
is retained for unchanged addresses; guest changes from Google are pulled into the
planner and conflicting local guest edits require an explicit choice. Actual email
delivery depends on Google's policies and recipients' settings and has not been
verified without live OAuth credentials.

Monday-based
week navigation, This week and a date picker work on mobile and desktop. Local planning
and installed app reloads work offline after one successful production visit.
Local data is stored only on this browser/origin: export backups from settings.
Backups contain personal task/account data; store them privately. There is no backup
import UI. Clearing site data or switching origins loses unsynced changes.

## Google Calendar setup

No credentials are included. A **public Web application OAuth client ID** is required.
Never provide a client secret; this app uses the Google Identity Services popup
token flow, not a server authorization-code flow.

1. Create/select a [Google Cloud project](https://console.cloud.google.com/). Enable
   **Google Calendar API** under APIs & Services.
2. Configure Google Auth Platform / OAuth consent: app name, support contact,
   audience, and the requested scopes:
   - `openid`
   - `email`
   - `https://www.googleapis.com/auth/calendar.app.created`
   - `https://www.googleapis.com/auth/calendar.calendarlist.readonly`
   - `https://www.googleapis.com/auth/calendar.events` (view and edit events on all your
     calendars; needed for the other-calendar view described below)
     If External + Testing, add your Google account as a **test user**. Workspace admin
     policies may block consent. Public distribution may require Google's verification
     and published privacy-policy/support pages; those are not provided by this local app.
3. Create an OAuth client of type **Web application**. Add authorized **JavaScript
   origins**, exactly matching scheme/host/port, without a path:
   `http://localhost:5173`, `http://localhost:4173`, and your eventual HTTPS site.
   Add `http://127.0.0.1:…` only if you actually use it. No redirect URI is needed.
4. In the app, open **Calendar and settings**, paste the client ID and save. Alternatively,
   copy `.env.example` to `.env.local`, set `VITE_GOOGLE_CLIENT_ID`, and rebuild.
   Client IDs are public and may be included in a static bundle.
5. Click **Connect & sync**, allow the popup, select your account and grant all
   three Calendar permissions. The verified Google `sub` and client ID bind this local planner
   before any Calendar writes. The first connection sends existing local tasks.

The app creates (or rediscovers) a dedicated **KTCal** secondary calendar, keyed by
the OAuth client's marker in its description. Do not edit that description.
Only events with the private `ktcal=ktcal-v1` ownership marker (events created under the app's
earlier name are still recognised so existing data keeps working) are managed;
ordinary events manually added to KTCal are not imported as tasks. Edit/move/delete the planner-created events in Google
Calendar to update the planner at the next sync. Completion is stored as private
event metadata (Google Calendar has no event-completion checkbox).

### Events from your other calendars (read and write)

Every calendar ticked in Google Calendar's sidebar (your main calendar, shared and
subscribed calendars, holidays…) is shown in the week grid next to your tasks, with a
colour bar and the calendar's name. These events are fetched live for the visible week
whenever you sync or change week, are held **in memory only** (never saved on the
device) and disappear when the Google session ends.

- Tap one to view it. If the calendar is writable and you are the organiser (or the guest
  list may be edited) you can change the title, notes, date, time and duration, or delete it.
  Each change is sent to Google immediately with the event's ETag, so a stale edit is
  rejected rather than overwriting someone else's change, and guests are notified.
- Read-only calendars, birthdays and focus-time/out-of-office entries are view-only. Events you
  are only a guest of have read-only details, but on a writable calendar you can use **Remove
  from my calendar** to delete your own copy (the organiser keeps the original).
- **Long-press** a planner task (or use *Mark complete* in its editor) to strike it through as done; long-press again to undo. Done state syncs with the task.
- **Long-press** any calendar event (or use *Mark done* in its dialog) to strike it through;
  long-press again to undo. These marks are stored only on this device, tied to your Google
  account, and expire after about 120 days. The Google event itself is never changed, so they
  work for guest and read-only events too and do not sync to other devices.
- Repeating events appear as individual occurrences; edits and deletes affect only that one.
- These edits need a connection; they are not queued offline. Tasks added in the planner
  still go to the dedicated KTCal calendar, never to your other calendars.
- Because of the broader `calendar.events` permission, the app _can_ technically write to
  any of your calendars, but it only does so when you press Save or Delete on an event.
  Existing installs must tap **Connect & sync** once to grant the new permission, and
  the scope must be added to your OAuth consent screen's data access.

## Sync contract and limits

- **Triggers:** Connect & sync, the **Sync** button, and — once the planner is bound to
  your account — automatically when the app opens or returns to the foreground (at most
  every 30 s), when the device comes back online, and right after you add, edit, delete or
  complete a task. There is no polling, push/webhook or true background sync: nothing
  runs while the app is closed.
- **Silent re-authorisation:** tokens are memory-only, so each launch asks Google for a new
  one with `prompt=none` for the bound account. That works only while you are signed in to
  Google in that browser and have already granted access; browsers may block the popup
  without a tap, in which case the next tap in the app retries. If it still fails the app
  says so and **Connect & sync** signs in normally. Edits always stay safe locally.
  Calendar edits are not instant. Reconnect after reload, token expiry, or sign-out.
- Access tokens exist **only in JS memory**. No refresh token or secret is used.
  API requests use `cache: no-store`; the service worker caches only same-origin,
  public app files and never Google responses. Disconnect forgets the token but does
  not revoke the Google account's consent; revoke access in Google's account settings.
- Each sync paginates the whole dedicated calendar (not just the visible week).
  Missing mapped events are individually checked before treating them as deleted.
  Stable, client-generated event IDs make retries duplicate-free even if an insert's
  response is lost. Each acknowledged write is saved locally before the next one.
- Offline edits/deletions remain dirty until acknowledged. Updates and deletes
  use **If-Match ETags**. If Calendar also changed, neither version is overwritten:
  choose **Keep planner** or **Use Calendar** in the conflicts panel, then sync again.
  Keeping a locally edited, remotely deleted task creates a new event ID. If a race
  occurs during a write (HTTP 412), sync again to surface the conflict.
- Timed tasks retain their saved **IANA time zone**, independent of browser travel.
  Dates are calendar dates, not UTC-midnight conversions. DST gap/repeated-hour
  start times are rejected explicitly. Recurring events, multi-day all-day events,
  sub-minute start times, durations outside 5–1440 minutes, and oversized text are
  unsupported. Unsupported app-owned events are counted visibly; existing mapped
  ones require a conflict choice and are never overwritten. Timed duration is
  elapsed minutes and may cross midnight.
- An event moved to another calendar is treated as removed from the dedicated
  calendar. The moved copy is never modified; choosing to keep a dirty local task
  creates a new event back in KTCal.
- Sync requires browser **Web Locks** (current Safari/Chrome/Firefox) and pauses
  writes across tabs while running. Browsers without it allow local planning but
  refuse Calendar sync. Storage/quota/permission/rate-limit failures are visible;
  no silent success or blind automatic network retries.
- Connecting a different account/client is rejected **before syncing**. Disconnect
  retains the binding. To switch, export a backup and **Start fresh**. This resets
  only device data, not Google events. Reconnecting to the same account can reimport
  its existing owned events. Other devices must use the same OAuth client/origin
  configuration and connect explicitly; local data isn't shared automatically.
- If calendar creation loses its response, subsequent syncs only rediscover it;
  they don't blindly create duplicates. Wait and check Google Calendar. If it
  demonstrably never existed, export your backup and start fresh before reconnecting.
  Don't create a replacement manually: the app-created scope won't cover it.
  If the dedicated calendar was deleted or permissions/description changed, restore
  it; the app deliberately stops rather than silently replacing it.

## Deploy and install on a phone

Build and deploy **all of `dist/`** to static HTTPS hosting at the site's **root path**
(e.g. Cloudflare Pages, Netlify, Vercel static hosting or your own HTTPS server).
Use `npm run build` as the build command and `dist` as output. Serve `sw.js` with
JavaScript MIME type and `Cache-Control: no-cache`; serve hashed `assets/` files
with immutable caching. Don't cache HTML permanently. The manifest, icons and
service worker must be served from the same origin. Never include OAuth secrets.
Add the deployed origin to the Google OAuth authorized origins and rebuild if using
an environment client ID.

### GitHub Pages under ktmellow

The included `.github/workflows/deploy-pages.yml` builds and deploys a repository
named **KTCal** on pushes to `main`. The public URL is
`https://ktmellow.github.io/KTCal/`.

1. Authenticate GitHub as **ktmellow**, not a work account. Create the public
   `ktmellow/KTCal` repository and push the source to `main`.
   Do not publish `.env` files, backups, browser data, or credentials.
2. In repository **Settings → Pages → Build and deployment**, choose **GitHub
   Actions** as the source. Run the deployment workflow if the initial push
   happened before enabling Pages.
3. Add **`https://ktmellow.github.io`** (no repository path) to the existing
   Google OAuth client's authorized JavaScript origins. Keep the same client ID
   to rediscover the same app-created calendar.
4. Open the deployed app, enter that public client ID in Settings, and connect.
   The deployed origin has separate local storage: sync local-only tasks from
   the old origin before switching, or export a backup for safekeeping.

`npm run build:pages` uses `/KTCal/` for the asset and worker paths (case-sensitive).
The manifest and service worker also support this subdirectory. If the repository
is renamed, update that build script. `npm run build` still builds for root-path
hosting and the existing localhost preview. No client secret or GitHub Actions
secret is needed for this app. Google sign-in and invitation delivery still need
verification with your real account after deployment.

#### Browser-only upload (no GitHub CLI sign-in)

The ready-built Pages package is a separate alternative to the source-code
workflow above:

1. In a browser signed in as **ktmellow**, create a **public** repository named
   **KTCal**. Initialize it with a README so the `main` branch exists.
2. Extract `KTCal-pages.zip`. Open the extracted folder and upload its
   **contents**, including `index.html`, `sw.js`, `manifest.webmanifest`, `assets/`,
   and `icons/`, using **Add file → Upload files**. Do not upload the ZIP itself
   or the enclosing folder. Commit the upload to `main`.
3. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and
   **/(root)**, then Save. Wait for GitHub's Pages deployment to finish.
4. Open `https://ktmellow.github.io/KTCal/`, authorize
   `https://ktmellow.github.io` in Google OAuth, and enter the same public client
   ID in the app's Settings.

The separate `KTCal-source.zip` contains editable source, tests, and the
Actions workflow. Keep it for development; do not mix it into the built-site
upload. Browser-only deployments require a new build/upload for each update.
To move to automatic deployments later, replace the built-site repository
contents with the source and switch Pages to **GitHub Actions**.

If the page is blank after deployment, check that `index.html` requests assets
from `/KTCal/assets/`, not an old repository path. Rebuild and upload the new
package contents to replace files with matching names; the repository name and
build base must match exactly.

- **iPhone/iPad:** open the HTTPS site in Safari, Share → **Add to Home Screen** →
  enable Open as Web App if offered, Add.
- **Android:** open the HTTPS site in Chrome, menu → **Install app** / Add to Home
  screen, or use the in-app Install button when the browser offers it.

Visit online once and wait for “Ready for offline planning”. An update banner lets
you activate a new cached app version explicitly. Unsynced plans persist through
app updates. Plain HTTP LAN access from a phone does **not** provide a secure PWA
context. Localhost previews are desktop-only unless you separately configure HTTPS.

## Mobile/PWA smoke verification

Python 3 with an isolated test environment (not needed to run the app):

```bash
python3 -m venv .venv
.venv/bin/pip install -r src/__tests__/requirements.txt
PLAYWRIGHT_BROWSERS_PATH=.venv/browsers .venv/bin/python -m playwright install chromium
npm run build
npm run preview -- --port 4173 --strictPort
# In another terminal:
PLAYWRIGHT_BROWSERS_PATH=.venv/browsers .venv/bin/python src/__tests__/ui_smoke.py
PLAYWRIGHT_BROWSERS_PATH=.venv/browsers .venv/bin/python src/__tests__/weekly_grid_smoke.py
```

The smoke tests exercise 390/320px layouts, day-box maximization, CRUD/completion/persistence, offline
reload/edit/delete, manifest/icons/service worker, Chromium installability and
cross-tab locking. `src/make-icons.py` can regenerate the included PNG icons using
the same Playwright environment.

**Verification boundary:** unit tests use a fake Calendar transport, not fake success
in the application. Real Google consent/API round trips require your client ID and
account; they have not been verified with credentials here. Actual phone
installation and HTTPS deployment also require your hosting/account.

## Third-party notices

The invitee "ham" icon is the `ham-duotone` icon from [Lucide Extended](https://github.com/applifted/lucide-extended), which builds on [Lucide](https://lucide.dev). Both are used under the ISC License. Copyright (c) 2026 Applifted. Copyright (c) 2026 Lucide Icons and Contributors. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is granted, provided that the copyright notice and this permission notice appear in all copies. The software is provided "as is" without warranty of any kind.
