# Enpage

Coaching service pages, enquiries and an owner dashboard. GitHub Pages serves the static version.

## Owner setup

From a trusted checkout in Google Cloud Shell, review firestore.rules against the currently deployed rules and run `node scripts/activate.mjs`. The command asks before changing the allowed domain, enabling email/password, preparing the administrator identity and deploying rules. It asks separately about the optional billable scheduled cleanup. Google sign-in additionally requires the Google provider enabled in Firebase Authentication. No admin password belongs in this repository.

## GitHub Pages with Firebase

The public app uses Firebase Auth and the named Firestore database from firebase-applet-config.json. The Express/SQLite instructions below describe a separate hosting option. Never put an administrator password, service account file or private key in the website.

1. In Firebase Authentication enable Google and Email/Password and add mohan5542.github.io to Authorized domains. Verify the administrator mailbox using Firebase. A Google sign-in creates the identity if needed. Use Set or reset password to set a password privately.
2. Review firestore.rules and deploy to the named database in firebase.json. From an authorized Firebase CLI session run `firebase deploy --only firestore:rules --project enpage-database`. Check that you selected the named database, not the default. Preserve any unrelated deployed rules.
3. Visit /enpage/admin/ with the verified administrator email defined in the rules. The first successful account list read initializes paymentSettings/upi. The checkout checks this document before showing a payable QR. No customer UTR can grant access by itself.
4. Each payment must be reconciled with the bank by the administrator. Review the reference, total and payer before granting permanent account access. A rejected reference can be corrected within the original seven days. No automatic UPI settlement or refunds.
5. Login activity covers accounts using this integration, starting at the next successful verified sign-in. Authentication-only identities and historical sign-ins are not available through the client SDK. The seven-day Firebase deadline blocks checkout and owner access. The optional expireEnpageDrafts function runs every five minutes on a billing-enabled Firebase project. It covers creator records created after the first successful admin activation of this release. It skips earlier records, the administrator, published pages, paid accounts and pending reviews. Never delete users with a pending receipt.

To test locally with dummy accounts, install playwright, firebase@11.4.0, firebase-tools@14 and esbuild as development tools and run `npx firebase emulators:exec --only auth,firestore --project demo-enpage --config firebase.test.json 'node tests/firebase.mjs'`. This test does not send funds.

## Run and verify

Use Node 24 with npm. Run `npm install`, `npm run build`, `npm test` and `npm start`. Open http://localhost:3000. For a disposable test database use `ENPAGE_DB=:memory: npm start`. Install Playwright and Chromium and run `node tests/browser.mjs`. This starts an isolated in-memory server with simulated payment confirmation.

## Publication

- On a static host such as GitHub Pages, the editor is a browser-local preview. Optional temporary links carry a compressed, unsigned copy in the URL fragment. Recipients can keep and modify it. A new link is required after changes. No embedded files, enquiry delivery, live updates or visit tracking are included. Existing local accounts and slugs have no trusted server identity. Do not assume ownership of a legacy slug from a localStorage entry.
- On Express, register a server account, edit a draft and check the visitor preview. Overview requires approval to publish a snapshot. A published address stays reserved to the account when unpublished. Other devices load the approved version on sign-in. Unsaved and unpublished edits are browser-local. Do not use a shared browser for private drafts.
- The owner API checks the HTTP-only session on every publication, withdrawal and enquiry status change. Anonymous users can read published snapshots and send enquiries. Visit reporting uses a browser-session cookie, excludes authenticated owners and counts sessions, not people. Daily buckets use UTC. A browser without cookies can be counted repeatedly.
- Production requires HTTPS, NODE_ENV=production and one persistent writable SQLite location outside the public assets directory. Set ENPAGE_DB to the file path. The development default is .enpage.sqlite. Backups and deletion procedures must be arranged by the operator. Do not put a database in Git or serve it with a static file host.

## Before release

Choose hosting, account verification and recovery, migration of existing accounts, domain and reserved slugs, abuse monitoring, retention and deletion rules. Review the three plan fees and services, conversion rates, billing, renewal, cancellation, refunds, permissions for claims and media, and privacy notices. No charge is made, no subscription is activated and a call request does not reserve a slot. Orders shown in the dashboard are local history only. Portfolio & orders requires verified payment. New unpaid accounts and drafts expire seven days from signup even when payment is unavailable. GitHub Pages only cleans up in the same browser while active or on return. It cannot grant paid access or reserve names globally. Express purges expired records at startup, on requests and every minute. Existing accounts without a registration date have no retroactive deadline. Migrate verified existing purchases before rollout.

The default server has no payment provider. Pass a trusted adapter to createApi via its payments option. Optionally expose methods as an array of supported IDs (upi, card, netbanking). Otherwise the customer selects the method on the hosted page. createCheckout receives owner, plan, method, checkout and expires and must return an HTTPS checkout URL. Use checkout as the idempotency key for retries. Return the customer to the configured site dashboard route after payment. The dashboard checks the authenticated session for delayed confirmation. onVerified registers a callback accepting owner, checkout and plan. Invoke it only after verifying provider signature, payment status, amount, currency and checkout binding on the server. A client return URL never grants access.

## Static sharing test

Serve the checkout under /enpage/ on port 3160. Install Playwright and run node tests/share.mjs and node tests/short.mjs with Chromium installed. CHROMIUM optionally specifies the executable. Use a local test environment with no real account or API.

assets/qr.js is qrcode-generator 2.0.4 by Kazuhiko Arase (MIT). QR codes are generated locally.

## Short profile addresses

On GitHub Pages a complete profile lives in creator/USERNAME/index.html. The shared URL is /enpage/creator/USERNAME. Pages may append a slash. Approval is manual. The site owner must confirm identity separately before adding or updating a page. Local accounts in different browsers are independent. They do not prove ownership of a handle.

1. Review Visitor preview and choose Share & QR → Download public profile. The export includes photos and public contact information. Never commit a dashboard backup.
2. Verify identity, review the exported fields and obtain approval for public Git history. Run `node scripts/profile.mjs create USERNAME /path/to/USERNAME.public.json`. Use update only for a confirmed existing owner. The script rejects duplicate registrations. Commit the generated HTML and creator/directory.json together.
3. Run `node scripts/profile.mjs refresh` after changing the creator template or asset versions. Test with `node tests/short.mjs` and `node tests/share.mjs` on the static server above.
4. On the Express host, signup reserves a handle atomically in SQLite. Static directory names stay reserved. Publication and withdrawal require an authenticated account. Database users retain their handle after withdrawal.

## Learning guides and visitor notes

Dashboard → My profile → Add guide lets the owner write a title, introduction, one step per line and an optional tip. Review the visitor preview before publishing. Published guides include a temporary practice checklist. Beauty and makeup guides also include an interactive colour exercise. Profiles without guides, services, media, work or other detailed sections include an Enpage planning tool instead. Visitor notes and practice ticks are kept in the current document only. The planning tool copies text on request and sends no enquiries.

## Manual UPI checkout

Use Node 24 with a persistent ENPAGE_DB file outside the static tree. Serve the application over HTTPS with NODE_ENV=production. Configure ENPAGE_ADMIN_PASSWORD only through the server secret store. Use a fresh strong password with at least ten characters. Never commit it or expose it to client scripts. ENPAGE_ADMIN_EMAIL, ENPAGE_UPI_ID and ENPAGE_UPI_NAME can override the configured owner and recipient. A hosted payments adapter takes precedence over manual mode. GitHub Pages cannot run this API. Accounts created in the static preview are local and do not migrate automatically.

Open the copyright symbol in the footer to reach /admin/. Compare the bank credit, amount, payer and 12-digit UTR before approving. Submission before the deadline suspends expiry during review. Rejection reinstates the original deadline. Approval clears it permanently. Receipt records are separate from the account so a UTR cannot be reused. Review the retention policy before collecting payments.

UPI links request the setup fee plus first month in INR. Test the payee and amount on a supported device before launch. UPI app behaviour may vary. Do not ask customers for a PIN. This is a one-time transfer. No automatic recurring billing, settlement lookup or refunds are implemented. Review pending payments within 3–4 days and handle refunds through the bank within 5–7 days if activation fails.

Run npm test for authorization and deadline tests. Run node tests/upi.mjs with Playwright Chromium for a test-only QR and two browser sessions. No bank transfer is made by these tests.
