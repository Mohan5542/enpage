import assert from 'node:assert/strict';

/**
 * Phase 0 TDD Specification for Enpage Firestore Security Rules.
 * Run against Firebase Rules Emulator (`@firebase/rules-unit-testing`) when emulator is active:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Privilege escalation on user creation (role: admin)',
    op: 'create',
    path: '/users/u1',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: {
      uid: 'u1',
      email: 'u1@example.com',
      displayName: 'User One',
      username: 'user-one',
      selectedPlan: 'starter',
      role: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Ghost/shadow field injection on public creator',
    op: 'create',
    path: '/creators/user-one',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: {
      ownerUid: 'u1',
      slug: 'user-one',
      published: true,
      name: 'Studio One',
      verifiedBadge: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Private PII email written into public creator document',
    op: 'create',
    path: '/creators/user-one',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: {
      ownerUid: 'u1',
      slug: 'user-one',
      published: true,
      name: 'Studio One',
      email: 'private@example.com',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Cross-owner hijack on existing creator document',
    op: 'update',
    path: '/creators/other-slug',
    auth: { uid: 'attacker', token: { email_verified: true } },
    data: { ownerUid: 'attacker', name: 'Hijacked Studio' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Client-spoofed timestamp on creator creation',
    op: 'create',
    path: '/creators/user-one',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: {
      ownerUid: 'u1',
      slug: 'user-one',
      published: true,
      name: 'Studio One',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Invalid document ID poisoning on creator slug',
    op: 'create',
    path: '/creators/INVALID_UPPER_Slug_!!!',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: { ownerUid: 'u1', slug: 'INVALID_UPPER_Slug_!!!', published: true, name: 'Bad' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Unverified email user write rejection',
    op: 'create',
    path: '/users/u2',
    auth: { uid: 'u2', token: { email_verified: false } },
    data: {
      uid: 'u2',
      email: 'u2@example.com',
      displayName: 'Unverified',
      username: 'unverified-u2',
      selectedPlan: 'starter',
      role: 'creator',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Unscoped list query on /creators collection',
    op: 'list',
    path: '/creators',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Lead status spoofing on visitor submission',
    op: 'create',
    path: '/creators/user-one/leads/lead_1',
    auth: null,
    data: {
      id: 'lead_1',
      name: 'Visitor',
      email: 'visitor@example.com',
      phone: '+1 555 0100',
      status: 'converted',
      source: 'direct',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Cross-user PII read on another creator lead',
    op: 'get',
    path: '/creators/user-one/leads/lead_1',
    auth: { uid: 'u2', token: { email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Terminal order mutation from refunded back to new',
    op: 'update',
    path: '/creators/user-one/orders/ord_1',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: { fulfillmentStatus: 'new', paymentState: 'preview_paid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unauthorized update on immutable visit analytics log',
    op: 'update',
    path: '/creators/user-one/visits/vw_1',
    auth: { uid: 'u1', token: { email_verified: true } },
    data: { unique: false },
    expected: 'PERMISSION_DENIED',
  },
];

assert.equal(DIRTY_DOZEN_CASES.length, 12);
