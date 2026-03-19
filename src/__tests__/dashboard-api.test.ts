/**
 * Dashboard Data Aggregation Tests
 *
 * Tests the getDashboardData function against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 * Validates resume counts, application counts by status, avg match score,
 * recent items, and API key existence.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { nanoid } from 'nanoid';
import { initDb, closeDb, getDb } from '@/lib/db/index';
import { resumes, applications } from '@/lib/db/schema';
import { getDashboardData } from '@/lib/db/dashboard-data';
import { settingsRepository } from '@/lib/db/settings-repository';
import { encryptApiKey } from '@/lib/crypto/api-key-encryption';

const USER_A = 'dashboard-user-a';
const USER_B = 'dashboard-user-b';
const TEST_ENCRYPTION_KEY = 'test-encryption-key-for-dashboard-32chars!!';

function makeResume(userId: string, overrides?: Partial<{ name: string; updatedAt: string }>) {
  const now = overrides?.updatedAt ?? new Date().toISOString();
  return {
    id: nanoid(),
    userId,
    name: overrides?.name ?? 'Test Resume',
    documentJson: '{}',
    createdAt: now,
    updatedAt: now,
  };
}

function makeApplication(
  userId: string,
  overrides?: Partial<{
    companyName: string;
    roleTitle: string;
    status: string;
    matchScore: number | null;
    updatedAt: string;
  }>
) {
  const now = overrides?.updatedAt ?? new Date().toISOString();
  return {
    id: nanoid(),
    userId,
    companyName: overrides?.companyName ?? 'Acme Corp',
    roleTitle: overrides?.roleTitle ?? 'Engineer',
    status: overrides?.status ?? 'saved',
    matchScore: overrides?.matchScore ?? null,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  };
}

describe('getDashboardData', () => {
  let originalEncKey: string | undefined;

  beforeEach(() => {
    initDb(':memory:');
    originalEncKey = process.env.SERVER_ENCRYPTION_KEY;
    process.env.SERVER_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
  });

  afterEach(() => {
    closeDb();
    if (originalEncKey !== undefined) {
      process.env.SERVER_ENCRYPTION_KEY = originalEncKey;
    } else {
      delete process.env.SERVER_ENCRYPTION_KEY;
    }
  });

  it('returns correct resume count for user', async () => {
    const db = getDb();
    await db.insert(resumes).values(makeResume(USER_A, { name: 'Resume 1' }));
    await db.insert(resumes).values(makeResume(USER_A, { name: 'Resume 2' }));
    await db.insert(resumes).values(makeResume(USER_A, { name: 'Resume 3' }));

    const data = await getDashboardData(USER_A);
    expect(data.resumeCount).toBe(3);
  });

  it('returns application counts grouped by status', async () => {
    const db = getDb();
    await db.insert(applications).values(makeApplication(USER_A, { status: 'saved' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'saved' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'applied' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'phone_screen' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'rejected' }));

    const data = await getDashboardData(USER_A);

    expect(data.applicationCounts.saved).toBe(2);
    expect(data.applicationCounts.applied).toBe(1);
    expect(data.applicationCounts.phone_screen).toBe(1);
    expect(data.applicationCounts.rejected).toBe(1);
  });

  it('returns activeApplications count (total minus rejected)', async () => {
    const db = getDb();
    await db.insert(applications).values(makeApplication(USER_A, { status: 'saved' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'applied' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'rejected' }));
    await db.insert(applications).values(makeApplication(USER_A, { status: 'rejected' }));

    const data = await getDashboardData(USER_A);
    expect(data.activeApplications).toBe(2); // 4 total - 2 rejected
  });

  it('returns avg match score rounded to integer', async () => {
    const db = getDb();
    await db.insert(applications).values(makeApplication(USER_A, { matchScore: 80 }));
    await db.insert(applications).values(makeApplication(USER_A, { matchScore: 90 }));
    await db.insert(applications).values(makeApplication(USER_A, { matchScore: 73 }));

    const data = await getDashboardData(USER_A);
    // avg(80, 90, 73) = 81
    expect(data.avgMatchScore).toBe(81);
  });

  it('returns 0 for avg match score when no data', async () => {
    const data = await getDashboardData(USER_A);
    expect(data.avgMatchScore).toBe(0);
  });

  it('returns 0 for avg match score when all matchScore are null', async () => {
    const db = getDb();
    await db.insert(applications).values(makeApplication(USER_A, { matchScore: null }));
    await db.insert(applications).values(makeApplication(USER_A, { matchScore: null }));

    const data = await getDashboardData(USER_A);
    expect(data.avgMatchScore).toBe(0);
  });

  it('returns 5 most recent resumes ordered by updatedAt desc', async () => {
    const db = getDb();
    // Insert 7 resumes with different timestamps
    for (let i = 1; i <= 7; i++) {
      await db.insert(resumes).values(
        makeResume(USER_A, {
          name: `Resume ${i}`,
          updatedAt: `2026-03-${String(i).padStart(2, '0')}T00:00:00.000Z`,
        })
      );
    }

    const data = await getDashboardData(USER_A);

    expect(data.recentResumes).toHaveLength(5);
    expect(data.recentResumes[0].name).toBe('Resume 7'); // Most recent
    expect(data.recentResumes[4].name).toBe('Resume 3'); // 5th most recent
  });

  it('returns 5 most recent applications ordered by updatedAt desc', async () => {
    const db = getDb();
    for (let i = 1; i <= 7; i++) {
      await db.insert(applications).values(
        makeApplication(USER_A, {
          companyName: `Company ${i}`,
          updatedAt: `2026-03-${String(i).padStart(2, '0')}T00:00:00.000Z`,
        })
      );
    }

    const data = await getDashboardData(USER_A);

    expect(data.recentApplications).toHaveLength(5);
    expect(data.recentApplications[0].companyName).toBe('Company 7');
    expect(data.recentApplications[4].companyName).toBe('Company 3');
  });

  it('returns hasApiKey boolean', async () => {
    // No API key set
    const data1 = await getDashboardData(USER_A);
    expect(data1.hasApiKey).toBe(false);

    // Set API key
    const encrypted = encryptApiKey('sk-ant-test-key-1234567890');
    await settingsRepository.upsert(USER_A, { encryptedApiKey: encrypted });

    const data2 = await getDashboardData(USER_A);
    expect(data2.hasApiKey).toBe(true);
  });

  it('dashboard data is userId-scoped (user A does not see user B data)', async () => {
    const db = getDb();
    await db.insert(resumes).values(makeResume(USER_A, { name: 'A Resume' }));
    await db.insert(resumes).values(makeResume(USER_B, { name: 'B Resume' }));
    await db.insert(applications).values(makeApplication(USER_A, { companyName: 'A Corp' }));
    await db.insert(applications).values(makeApplication(USER_B, { companyName: 'B Corp' }));
    await db.insert(applications).values(makeApplication(USER_B, { companyName: 'B Corp 2' }));

    const dataA = await getDashboardData(USER_A);
    const dataB = await getDashboardData(USER_B);

    expect(dataA.resumeCount).toBe(1);
    expect(dataB.resumeCount).toBe(1);
    expect(dataA.recentResumes[0].name).toBe('A Resume');
    expect(dataB.recentResumes[0].name).toBe('B Resume');
    expect(dataA.recentApplications).toHaveLength(1);
    expect(dataB.recentApplications).toHaveLength(2);
  });

  it('returns empty data for user with no entries', async () => {
    const data = await getDashboardData(USER_A);

    expect(data.resumeCount).toBe(0);
    expect(data.applicationCounts).toEqual({});
    expect(data.activeApplications).toBe(0);
    expect(data.avgMatchScore).toBe(0);
    expect(data.recentResumes).toEqual([]);
    expect(data.recentApplications).toEqual([]);
    expect(data.hasApiKey).toBe(false);
  });
});
