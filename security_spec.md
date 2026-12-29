# Enpage Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & Account Isolation (`/users/{uid}`):** A user account document can only be read or written by the verified Firebase Authentication owner (`request.auth.uid == uid && request.auth.token.email_verified == true`). Self-assignment of elevated roles (`role != 'creator'`) or unverified writes are forbidden.
2. **Private Draft Isolation (`/users/{uid}/drafts/{slug}`):** Unpublished edits, private notes (`extra`), and private phone numbers (`phoneNumber`) are isolated inside the creator's private `drafts` subcollection and are never readable by other users or unauthenticated visitors.
3. **Public Storefront Sanitization (`/creators/{slug}`):** Public reads (`get`) are permitted ONLY when `published == true` or by `ownerUid`. Listing (`list`) is restricted strictly to `resource.data.ownerUid == request.auth.uid` to prevent scraping. Account emails, leads, and private fields (`email`, `leads`, `password`, `extra`, `phoneNumber`) are explicitly rejected on write.
4. **Immutable Ownership & Timestamps:** On `/creators/{slug}`, `ownerUid`, `slug`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Lead & Order PII Isolation (`/creators/{slug}/leads/{leadId}`, `/creators/{slug}/orders/{orderId}`):**
   - Public visitors may ONLY `create` a lead (`status == 'new'`) or order (`fulfillmentStatus == 'new'`) when the parent `/creators/{slug}` document exists and `published == true`.
   - Reading (`get`, `list`), updating, or deleting leads/orders is strictly restricted to the verified creator owner (`get(.../creators/{slug}).data.ownerUid == request.auth.uid`).
   - Terminal states (`archived` for leads, `refunded` for orders) lock subsequent updates.
6. **Immutable Analytics Events (`/creators/{slug}/visits/{visitId}`):** Visitors can create strictly validated view events on `published == true` creators; only the owner can read or delete events; updates are universally denied (`if false`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on User Profile (`CREATE /users/u1`):**
   `{"uid":"u1","email":"u1@test.com","displayName":"User","username":"user1","selectedPlan":"starter","role":"admin","createdAt":"<serverTime>","updatedAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: `role` must equal `'creator'`).
2. **Ghost / Shadow Field Injection (`CREATE /creators/user1`):**
   `{"ownerUid":"u1","slug":"user1","published":true,"name":"Studio","verifiedBadge":true,"createdAt":"<serverTime>","updatedAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: `keys().hasOnly(...)` blocks `verifiedBadge`).
3. **Public Creator PII Leak (`CREATE /creators/user1`):**
   `{"ownerUid":"u1","slug":"user1","published":true,"name":"Studio","email":"private@test.com","createdAt":"<serverTime>","updatedAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: `email` is forbidden on public creator docs).
4. **Cross-Owner Storefront Hijack (`UPDATE /creators/other-slug` as `u1`):**
   `{"ownerUid":"u1","slug":"other-slug","published":true,"name":"Hijacked","createdAt":"<oldTime>","updatedAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: `ownerUid` mismatch & immutable).
5. **Client-Spoofed Timestamp (`CREATE /creators/user1`):**
   `{"ownerUid":"u1","slug":"user1","published":true,"name":"Studio","createdAt":"2020-01-01T00:00:00Z","updatedAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: `createdAt != request.time`).
6. **ID Poisoning / Path Traversal (`CREATE /creators/../../etc`):**
   Invalid slug characters/length -> Rejected (`PERMISSION_DENIED`: `isValidSlug(slug)` fails).
7. **Unverified Email Account Write (`CREATE /users/u2` with `email_verified: false`):**
   Any write from a spoofed unverified token -> Rejected (`PERMISSION_DENIED`).
8. **Blanket Unscoped List Scraping (`LIST /creators` unauthenticated):**
   Querying collection `/creators` without `where('ownerUid', '==', auth.uid)` -> Rejected (`PERMISSION_DENIED`).
9. **Lead Status Spoofing on Creation (`CREATE /creators/pub-slug/leads/l1`):**
   `{"id":"l1","name":"Guest","email":"g@test.com","phone":"+123456","status":"converted","source":"direct","createdAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: initial `status` must be `'new'`).
10. **Lead PII Read by Non-Owner (`GET /creators/pub-slug/leads/l1` as `u2`):**
    Authenticated non-owner attempting to read another creator's buyer/visitor lead -> Rejected (`PERMISSION_DENIED`).
11. **Terminal Order Un-Refunding (`UPDATE /creators/u1-slug/orders/o1` when existing `fulfillmentStatus == 'refunded'`):**
    `{"fulfillmentStatus":"new","paymentState":"preview_paid","updatedAt":"<serverTime>"}` -> Rejected (`PERMISSION_DENIED`: terminal `'refunded'` state locked).
12. **Analytics Counter Tampering / Update (`UPDATE /creators/pub-slug/visits/v1`):**
    Attempting to modify an existing visit event -> Rejected (`PERMISSION_DENIED`: `allow update: if false`).
