# Enpage

Coaching service pages, enquiries and an owner dashboard. GitHub Pages serves the static version.

## Run and verify

Use Node 24 with npm. Run `npm install`, `npm run build`, `npm test` and `npm start`. Open http://localhost:3000. For a disposable test database use `ENPAGE_DB=:memory: npm start`. With that server running, install Playwright and Chromium and run `node tests/browser.mjs` against the disposable server only. The browser test creates a test account and a test profile.

## Publication

- On a static host such as GitHub Pages, the editor is a browser-local preview. Optional temporary links carry a compressed, unsigned copy in the URL fragment. Recipients can keep and modify it. A new link is required after changes. No embedded files, enquiry delivery, live updates or visit tracking are included. Existing local accounts and slugs have no trusted server identity. Do not assume ownership of a legacy slug from a localStorage entry.
- On Express, register a server account, edit a draft and check the visitor preview. Overview requires approval to publish a snapshot. A published address stays reserved to the account when unpublished. Other devices load the approved version on sign-in. Unsaved and unpublished edits are browser-local. Do not use a shared browser for private drafts.
- The owner API checks the HTTP-only session on every publication, withdrawal and enquiry status change. Anonymous users can read published snapshots and send enquiries. Visit reporting uses a browser-session cookie, excludes authenticated owners and counts sessions, not people. Daily buckets use UTC. A browser without cookies can be counted repeatedly.
- Production requires HTTPS, NODE_ENV=production and one persistent writable SQLite location outside the public assets directory. Set ENPAGE_DB to the file path. The development default is .enpage.sqlite. Backups and deletion procedures must be arranged by the operator. Do not put a database in Git or serve it with a static file host.

## Before release

Choose hosting, account verification and recovery, migration of existing accounts, domain and reserved slugs, abuse monitoring, retention and deletion rules. Review the three plan fees and services, conversion rates, billing, renewal, cancellation, refunds, permissions for claims and media, and privacy notices. No charge is made, no subscription is activated and a call request does not reserve a slot. Orders shown in the dashboard are local history only. The plan selector is a preview and does not enforce paid entitlements.

## Static sharing test

Serve the checkout under /enpage/ on port 3159. Install Playwright, pngjs and jsqr with npm install --no-save playwright pngjs jsqr and run node tests/share.mjs with Chromium installed. CHROMIUM optionally specifies the executable. Use a local test environment with no real account or API.

assets/qr.js is qrcode-generator 2.0.4 by Kazuhiko Arase (MIT). QR codes are generated locally.

## Short profile addresses

On GitHub Pages a complete profile lives in creator/USERNAME/index.html. The shared URL is /enpage/creator/USERNAME. Pages may append a slash. Approval is manual. The site owner must confirm identity separately before adding or updating a page. Local accounts in different browsers are independent. They do not prove ownership of a handle.

1. Review Visitor preview and choose Share & QR → Download public profile. The export includes photos and public contact information. Never commit a dashboard backup.
2. Verify identity, review the exported fields and obtain approval for public Git history. Run `node scripts/profile.mjs create USERNAME /path/to/USERNAME.public.json`. Use update only for a confirmed existing owner. The script rejects duplicate registrations. Commit the generated HTML and creator/directory.json together.
3. Run `node scripts/profile.mjs refresh` after changing the creator template or asset versions. Test with `node tests/short.mjs` and `node tests/share.mjs` on the static server above.
4. On the Express host, signup reserves a handle atomically in SQLite. Static directory names stay reserved. Publication and withdrawal require an authenticated account. Database users retain their handle after withdrawal.

## Learning guides and visitor notes

Dashboard → My profile → Add guide lets the owner write a title, introduction, one step per line and an optional tip. Review the visitor preview before publishing. Published guides include a temporary practice checklist. Beauty and makeup guides also include an interactive colour exercise. Profiles without guides, services, media, work or other detailed sections include an Enpage planning tool instead. Visitor notes and practice ticks are kept in the current document only. The planning tool copies text on request and sends no enquiries.
