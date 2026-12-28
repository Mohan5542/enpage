# Enpage

Coaching service pages, enquiries and an owner dashboard. GitHub Pages serves the static version.

## Run and verify

Use Node 24 with npm. Run `npm install`, `npm run build`, `npm test` and `npm start`. Open http://localhost:3000. For a disposable test database use `ENPAGE_DB=:memory: npm start`. With that server running, install Playwright and Chromium and run `node tests/browser.mjs` against the disposable server only. The browser test creates a test account and a test profile.

## Publication

- On a static host such as GitHub Pages, the editor is a browser-local preview. Share & QR creates a compressed, unsigned copy in the URL fragment. Recipients can keep and modify it. A new link is required after changes. No embedded files, enquiry delivery, live updates or visit tracking are included. Existing local accounts and slugs have no trusted server identity. Do not assume ownership of a legacy slug from a localStorage entry.
- On Express, register a server account, edit a draft and check the visitor preview. Overview requires approval to publish a snapshot. A published address stays reserved to the account when unpublished. Other devices load the approved version on sign-in. Unsaved and unpublished edits are browser-local. Do not use a shared browser for private drafts.
- The owner API checks the HTTP-only session on every publication, withdrawal and enquiry status change. Anonymous users can read published snapshots and send enquiries. Visit reporting uses a browser-session cookie, excludes authenticated owners and counts sessions, not people. Daily buckets use UTC. A browser without cookies can be counted repeatedly.
- Production requires HTTPS, NODE_ENV=production and one persistent writable SQLite location outside the public assets directory. Set ENPAGE_DB to the file path. The development default is .enpage.sqlite. Backups and deletion procedures must be arranged by the operator. Do not put a database in Git or serve it with a static file host.

## Before release

Choose hosting, account verification and recovery, migration of existing accounts, domain and reserved slugs, abuse monitoring, retention and deletion rules. Review the three plan fees and services, conversion rates, billing, renewal, cancellation, refunds, permissions for claims and media, and privacy notices. No charge is made, no subscription is activated and a call request does not reserve a slot. Orders shown in the dashboard are local history only. The plan selector is a preview and does not enforce paid entitlements.

## Static sharing test

Serve the checkout under /enpage/ on port 3125. Install Playwright, pngjs and jsqr with npm install --no-save playwright pngjs jsqr and run node tests/share.mjs with Chromium installed. CHROMIUM optionally specifies the executable. Use a local test environment with no real account or API.

assets/qr.js is qrcode-generator 2.0.4 by Kazuhiko Arase (MIT). QR codes are generated locally.
