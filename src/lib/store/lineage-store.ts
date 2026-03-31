'use client';

/**
 * Zustand store for lineage tree data.
 *
 * Manages resume tree state for the /lineage page.
 * Ephemeral (not persisted) -- resets on page reload.
 *
 * Used by:
 * - lineage/page.tsx (full tree view)
 * - lineage-tree.tsx (React Flow visualization)
 */

import { create } from 'zustand';
import type { ResumeRow } from '@/lib/db/resume-repository';
import { buildTree, type TreeNode } from '@/types/lineage';

export interface LineageStore {
  resumes: ResumeRow[];
  treeNodes: TreeNode[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchTree: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const useLineageStore = create<LineageStore>((set, get) => ({
  resumes: [],
  treeNodes: [],
  loading: false,
  error: null,

  fetchTree: async () => {
    set({ loading: true, error: null });

    try {
      const res = await fetch('/api/resumes');

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Fetch failed' }));
        set({ loading: false, error: data.error ?? 'Fetch failed' });
        return;
      }

      const resumes: ResumeRow[] = await res.json();
      const treeNodes = buildTree(resumes);
      set({ resumes, treeNodes, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Fetch failed',
      });
    }
  },

  refresh: async () => {
    await get().fetchTree();
  },
}));
