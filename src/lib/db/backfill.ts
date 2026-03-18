/**
 * Data backfill for orphaned (pre-auth) rows.
 *
 * When auth is first enabled, existing rows in experience_bank and
 * job_descriptions will have NULL userId. This function assigns them
 * to the first user who signs up, so no data is lost.
 */
import { isNull, sql } from 'drizzle-orm';
import { getDb } from './index';
import { experienceBank, jobDescriptions } from './schema';

/**
 * Assign all rows with null userId to the given user.
 * Typically called on first signup to claim pre-auth data.
 *
 * @param userId - The user ID to assign orphaned data to
 * @returns Counts of updated rows in each table
 */
export async function backfillOrphanedData(
  userId: string
): Promise<{ bankCount: number; jdCount: number }> {
  const db = getDb();

  // Update experience_bank rows where userId is null
  const bankResult = await db
    .update(experienceBank)
    .set({ userId })
    .where(isNull(experienceBank.userId));

  // Update job_descriptions rows where userId is null
  const jdResult = await db
    .update(jobDescriptions)
    .set({ userId })
    .where(isNull(jobDescriptions.userId));

  // Extract rowsAffected from the result
  const bankCount = bankResult.changes ?? 0;
  const jdCount = jdResult.changes ?? 0;

  return { bankCount, jdCount };
}
