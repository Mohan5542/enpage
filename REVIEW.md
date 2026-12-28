# Enpage review checklist

This branch is a release candidate for inspection. The existing GitHub Pages deployment cannot run the account and publication API. No existing public link has been migrated.

## What changed and how to check it

| Item | Change | Verification |
| --- | --- | --- |
| 1 | Only active videos with a supported YouTube URL contribute a player, thumbnail, duration or count. Empty portfolios show “No videos”. | Empty-slot rendering checked. Real playback pending. |
| 2 | Chat sits in the section navigation, outside the service buttons. | Inspect the second service at 1024 × 576. |
| 3 | The panel stacks above navigation and limits height to the viewport. | Check short screens and the mobile keyboard. |
| 4 | Demo currency changes rebuild offers, detail and checkout prices and the dial code. | Isolated INR render showed ₹41,920 and ₹12,520 in details and checkout with +91. |
| 5 | The services question reads active offers before matching checkout FAQ keywords. | Demo and filtered creator replies checked in isolation. |
| 6 | Signed-in plan links route to dashboard step 5. | Starter step rendered ₹16,720 setup and ₹2,440 care in isolation. Check the full sign-in redirect in a browser. |
| 7 | The home and features dashboard illustrations carry sample labels. | Checked HTML. |
| 8 | Express and SQLite store a separate approved snapshot. Share controls require a published record. Static mode is local only. | Clean-browser and persistent-host checks pending. |
| 9 | Removed automatic starter content. The preview and API use the same allowlist. | Ran the original starter fixture through the migration. Only the supplied name and empty collections remained. Check edited legacy records individually before approval. |
| 10 | Public profiles have no owner mode. The dashboard checks the session. Server writes use the authenticated account and ownership conditions. | Two-account and anonymous regression tests added. Run before release. |
| 11 | Signed-in owners and draft previews do not increment visits. Unique means one browser-session cookie per owner. | Test repeat visits, owner exclusion, cookie clearing and second browser. Historical local counts are separate. |
| 12 | The walkthrough FAQ depends on configured video links. | Empty FAQ and chat render checked. URL validity cannot guarantee availability. |
| 13 | Claims and results require explicit snapshot approval. Removed automatic response times, credentials, verification labels, generic testimonials and proof metrics. | Starter fixture checked. Creators must confirm accuracy, rights and permissions. |
| 14 | The form requests a call. An external scheduling link appears only if supplied. | Real delivery and scheduling need staging checks. |
| 15 | The training fill equals the displayed percentage. | Zero details produced 0% in isolation. |
| 16 | Terms name all three plans. Estimates use the existing pricing and conversion rules. No financial credentials are requested. | Confirm fees, billing currency, renewal, refunds and cancellation with the business and counsel. |
| 17 | Privacy describes local drafts, accounts, cookies, enquiry fields, traffic, external providers and actual storage behavior. | Confirm hosting logs, processors, retention, deletion and legal wording before use. |
| 18 | Generic audience links were consolidated into a features link. | Checked internal static destinations and IDs across all 13 HTML documents. |

## Design and release checks

Shared layout rules retain the original palette, Fraunces and Inter. Marketing, pricing, support, policies, demo, creator, sign-in, onboarding and dashboard views use shorter headings, responsive layouts, keyboard focus and clearer next actions. The features page distinguishes the demo from working enquiries. Additional fixes cover stale account handling, local password storage, unverified password reset, draft link visibility, backup ownership checks, static file routing, compressed error status and page metadata.

Run the checks in README.md on a disposable Node server. No browser, SQLite integration or screen-reader results are claimed from the isolated JavaScript checks. Check keyboard focus and dismissal, contrast, long names and prices, 200% text size, narrow mobile and 1024 × 576, and real YouTube playback. Verify publishing, clean-browser access, unpublishing, analytics and a second account before deployment. Do not enter real payment details or customer data during review.
