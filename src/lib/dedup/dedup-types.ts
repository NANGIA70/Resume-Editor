/**
 * Dedup detection types for the experience bank.
 *
 * Used by:
 * - dedup-service.ts — detection algorithm
 * - /api/bank/dedup — scan endpoint
 * - /api/bank/merge — merge endpoint
 * - dedup-store.ts — client state
 */
import type { ExperienceBankEntry } from '@/types/experience-bank';

/** A matched pair of similar bullets between two entries */
export interface BulletMatch {
  bulletA: { id: string; text: string };
  bulletB: { id: string; text: string };
  score: number;
}

/** A pair of entries detected as near-duplicates */
export interface DuplicatePair {
  entryA: ExperienceBankEntry;
  entryB: ExperienceBankEntry;
  entryScore: number;
  bulletMatches: BulletMatch[];
}

/** Per-bullet merge decision */
export type MergeDecision = 'keep-left' | 'keep-right' | 'keep-both' | 'merge';

/** Action for a single bullet match during merge */
export interface BulletMergeAction {
  bulletMatchIndex: number;
  decision: MergeDecision;
  mergedText?: string;
}

/** Request body for the merge endpoint */
export interface MergeRequest {
  entryAId: string;
  entryBId: string;
  keepFieldsFrom: 'A' | 'B';
  bulletActions: BulletMergeAction[];
  unmatchedKeep: 'all' | 'left-only' | 'right-only';
}
