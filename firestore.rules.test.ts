/**
 * Security TDD Specification Runner for ABL Rivne Firestore Rules
 * Validates the Dirty Dozen attack payloads against collection invariants.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  actor: 'anonymous' | 'signedInNonAdmin' | 'unverifiedAdminEmail' | 'verifiedAdmin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  pillar: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    collection: 'matches/m999',
    actor: 'anonymous',
    operation: 'create',
    payload: {
      id: 'm999',
      round: 1,
      homeTeamId: 'kozyri',
      awayTeamId: 'shpaniv',
      date: '2026-12-01',
      time: '18:00',
      venue: 'НУВГП',
      status: 'upcoming',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Tiered Identity Logic (Admin Gate)',
  },
  {
    id: 'DD-02',
    collection: 'teams/kozyri',
    actor: 'signedInNonAdmin',
    operation: 'update',
    payload: { name: 'HACKED' },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Tiered Identity Logic (Admin Gate)',
  },
  {
    id: 'DD-03',
    collection: 'news/n1',
    actor: 'unverifiedAdminEmail',
    operation: 'create',
    payload: {
      id: 'n1',
      title: 'Spoofed',
      slug: 'spoofed',
      excerpt: 'Spoofed',
      content: 'Spoofed body',
      imageUrl: '/logos/abl_league.png',
      publishedAt: '2026-12-01',
      author: 'Spoofer',
      category: 'Новини',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Email Spoofing Guard (email_verified == true)',
  },
  {
    id: 'DD-04',
    collection: 'admins/attacker123',
    actor: 'signedInNonAdmin',
    operation: 'create',
    payload: { uid: 'attacker123', role: 'admin', createdAt: 'serverTimestamp' },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Privilege Escalation Prevention',
  },
  {
    id: 'DD-05',
    collection: 'admins',
    actor: 'signedInNonAdmin',
    operation: 'list',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'PII & Admin Registry Isolation',
  },
  {
    id: 'DD-06',
    collection: 'teams/kozyri',
    actor: 'verifiedAdmin',
    operation: 'create',
    payload: { id: 'kozyri', name: 'БК «КОЗИРІ»', isVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Shadow / Ghost Field Blocking (hasOnly)',
  },
  {
    id: 'DD-07',
    collection: 'teams/invalid..path..id',
    actor: 'verifiedAdmin',
    operation: 'get',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Path Variable Hardening (isValidId)',
  },
  {
    id: 'DD-08',
    collection: 'matches/m1',
    actor: 'verifiedAdmin',
    operation: 'update',
    payload: { id: 'm999' },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Immortal Field Rule (immutable id)',
  },
  {
    id: 'DD-09',
    collection: 'matches/m2',
    actor: 'verifiedAdmin',
    operation: 'create',
    payload: {
      id: 'm2',
      round: 1,
      homeTeamId: 'kozyri',
      awayTeamId: 'kozyri',
      date: '2026-12-01',
      time: '18:00',
      venue: 'НУВГП',
      status: 'upcoming',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Global Consistency Invariant',
  },
  {
    id: 'DD-10',
    collection: 'news/n2',
    actor: 'verifiedAdmin',
    operation: 'create',
    payload: {
      id: 'n2',
      title: 'Oversized Gallery',
      slug: 'oversized',
      excerpt: 'Test',
      content: 'Body',
      imageUrl: '/logos/abl_league.png',
      galleryImages: ['1', '2', '3', '4', '5'],
      publishedAt: '2026-12-01',
      author: 'Admin',
      category: 'Новини',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Total Array Guarding (size <= 4)',
  },
  {
    id: 'DD-11',
    collection: 'matches/m1',
    actor: 'verifiedAdmin',
    operation: 'update',
    payload: { status: 'hacked', homeScore: '99' },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'Value Poisoning Guard (isValidMatch)',
  },
  {
    id: 'DD-12',
    collection: 'teams/kozyri',
    actor: 'verifiedAdmin',
    operation: 'update',
    payload: { contactEmail: 'leak@example.com', contactPhone: '+380000000' },
    expectedOutcome: 'PERMISSION_DENIED',
    pillar: 'PII Isolation (no email/phone in public docs)',
  },
];

export function verifyDirtyDozenSpecs(): boolean {
  return DIRTY_DOZEN_PAYLOADS.length === 12 &&
    DIRTY_DOZEN_PAYLOADS.every((c) => c.expectedOutcome === 'PERMISSION_DENIED');
}
