'use client';

/**
 * Zustand store for dedup detection state.
 *
 * Manages duplicate pair scanning, counts, and resolution tracking.
 * Ephemeral (not persisted) — resets on page reload.
 *
 * Used by:
 * - app-sidebar.tsx (badge count)
 * - Future dedup review UI (pair list, merge actions)
 */

import { create } from 'zustand';
import type { DuplicatePair } from '@/lib/dedup/dedup-types';

export interface DedupStore {
  duplicatePairs: DuplicatePair[];
  duplicateCount: number;
  isScanning: boolean;
  scanError: string | null;
  lastScanAt: string | null;

  // Actions
  scanForDuplicates: () => Promise<void>;
  resolvePair: (index: number) => void;
  clearScan: () => void;
}

export const useDedupStore = create<DedupStore>((set, get) => ({
  duplicatePairs: [],
  duplicateCount: 0,
  isScanning: false,
  scanError: null,
  lastScanAt: null,

  scanForDuplicates: async () => {
    set({ isScanning: true, scanError: null });

    try {
      const res = await fetch('/api/bank/dedup', { method: 'POST' });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Scan failed' }));
        set({ isScanning: false, scanError: data.error ?? 'Scan failed' });
        return;
      }

      const data = await res.json();
      // Filter out previously dismissed pairs
      const dismissed: string[] = JSON.parse(
        typeof window !== 'undefined'
          ? localStorage.getItem('dedup-dismissed') ?? '[]'
          : '[]'
      );
      const pairs = (data.pairs ?? []).filter((p: DuplicatePair) => {
        const key = [p.entryA.id, p.entryB.id].sort().join(':');
        return !dismissed.includes(key);
      });
      set({
        duplicatePairs: pairs,
        duplicateCount: pairs.length,
        isScanning: false,
        lastScanAt: new Date().toISOString(),
      });
    } catch (err) {
      set({
        isScanning: false,
        scanError: err instanceof Error ? err.message : 'Scan failed',
      });
    }
  },

  resolvePair: (index: number) => {
    const { duplicatePairs } = get();
    if (index < 0 || index >= duplicatePairs.length) return;

    const updated = [...duplicatePairs];
    updated.splice(index, 1);
    set({ duplicatePairs: updated, duplicateCount: updated.length });
  },

  clearScan: () => {
    set({
      duplicatePairs: [],
      duplicateCount: 0,
      scanError: null,
      lastScanAt: null,
    });
  },
}));
