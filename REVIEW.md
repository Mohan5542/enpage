# Enpage review checklist

GitHub Pages serves manually approved short profiles. The existing GitHub Pages deployment cannot run the account and publication API. No existing public link has been migrated.

## What changed and how to check it

| Item | Change | Verification |
| --- | --- | --- |
| 1 | Only active videos with a supported YouTube URL contribute a player, thumbnail, duration or count. Empty portfolios show “No videos”. | Empty-slot rendering checked. Real playback pending. |
| 2 | Profile chat floats at bottom right with space for page actions. Demo chat stays in navigation. | Inspect the second service at 1024 × 576. |
| 3 | The panel stacks above navigation and limits height to the viewport. | Check short screens and the mobile keyboard. |
| 4 | Demo currency changes rebuild offers, detail and checkout prices and the dial code. | Isolated INR render showed ₹41,920 and ₹12,520 in details and checkout with +91. |
| 5 | The services question reads active offers before matching checkout FAQ keywords. | Demo and filtered creator replies checked in isolation. |
| 6 | Unpaid accounts complete Edit steps before checkout. Paid accounts skip setup. | Starter step rendered ₹16,720 setup and ₹2,440 care in isolation. Check the full sign-in redirect in a browser. |
| 7 | The home and features dashboard illustrations carry sample labels. | Checked HTML. |
| 8 | Express and SQLite store a separate approved snapshot. Server links require publication. Static mode shares an approved, unsigned copy by URL and QR. Existing published handles also resolve from the old query link. | Clean-browser and persistent-host checks pending. |
| 9 | Removed automatic starter content. The preview and API use the same allowlist. | Ran the original starter fixture through the migration. Only the supplied name and empty collections remained. Check edited legacy records individually before approval. |
| 10 | Public profiles have no owner mode. The dashboard checks the session. Server writes use the authenticated account and ownership conditions. | Two-account and anonymous regression tests added. Run before release. |
| 11 | Signed-in owners and draft previews do not increment visits. Unique means one browser-session cookie per owner. | Test repeat visits, owner exclusion, cookie clearing and second browser. Historical local counts are separate. |
| 12 | The walkthrough FAQ depends on configured video links. | Empty FAQ and chat render checked. URL validity cannot guarantee availability. |
| 13 | Claims and results require explicit snapshot approval. Removed automatic response times, credentials, verification labels, generic testimonials and proof metrics. | Starter fixture checked. Creators must confirm accuracy, rights and permissions. |
| 14 | The form requests a call. An external scheduling link appears only if supplied. | Real delivery and scheduling need staging checks. |
| 15 | The training fill equals the displayed percentage. | Zero details produced 0% in isolation. |
| 16 | Terms name all three plans. Estimates use the existing pricing and conversion rules. No financial credentials are requested. | Confirm fees, billing currency, renewal, refunds and cancellation with the business and counsel. |
| 17 | Privacy covers browser storage, cookies, hosting, external resources and the portability of shared copies. Revisit before enabling the API. | Confirm hosting logs, processors, retention, deletion and legal wording before use. |
| 18 | Each audience link lands on its own coach-specific features section. | Checked internal static destinations and IDs across all 13 HTML documents. |

## Release 57 checks

The browser tests cover demo pricing, service intent, signed-in plan routing, approval, public profiles and QR decoding. The API tests cover two independent accounts, lead access, public field filtering and visit deduplication. The static share test checks 320 × 568, 512 × 288, 1024 × 576 and 1920 × 1080 CSS pixels during scroll.

Remaining checks include physical phone cameras and keyboards, screen readers, real playback, payment integration, legal approval and production account security. Static copies cannot guarantee identity, revocation, live edits or delivery of enquiries. Uploaded images are omitted. Long profiles may require the explicit contact card option.
