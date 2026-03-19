'use client';

/**
 * Zustand store for editor tab state.
 *
 * Manages multiple open resume tabs in the editor. NOT persisted —
 * tabs are ephemeral per session. On browser refresh, only the
 * current URL's resume is loaded (the URL is the source of truth).
 *
 * Used by:
 * - EditorTabs component (renders tab bar)
 * - Editor page (opens tab on mount, handles tab switch/close)
 * - Resumes page (Cmd+Click pre-registers a tab)
 */

import { create } from 'zustand';

export interface EditorTab {
  id: string;
  name: string;
}

export interface EditorTabsStore {
  tabs: EditorTab[];
  activeTabId: string | null;
  openTab: (id: string, name: string) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTabName: (id: string, name: string) => void;
}

export const useEditorTabsStore = create<EditorTabsStore>()((set) => ({
  tabs: [],
  activeTabId: null,

  openTab: (id, name) =>
    set((state) => {
      // If tab already exists, just activate it
      const existing = state.tabs.find((t) => t.id === id);
      if (existing) {
        return { activeTabId: id };
      }
      // Otherwise add new tab and activate
      return {
        tabs: [...state.tabs, { id, name }],
        activeTabId: id,
      };
    }),

  closeTab: (id) =>
    set((state) => {
      const remaining = state.tabs.filter((t) => t.id !== id);

      // If closing the active tab, activate the last remaining tab
      if (state.activeTabId === id) {
        const newActive =
          remaining.length > 0 ? remaining[remaining.length - 1].id : null;
        return { tabs: remaining, activeTabId: newActive };
      }

      return { tabs: remaining };
    }),

  setActiveTab: (id) => set({ activeTabId: id }),

  updateTabName: (id, name) =>
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === id ? { ...t, name } : t)),
    })),
}));
