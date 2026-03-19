'use client';

/**
 * Zustand store for application tracker board state.
 *
 * Manages the kanban board's application data, loading state,
 * drawer visibility, and optimistic CRUD operations.
 *
 * Used by:
 * - Kanban board (renders columns by status)
 * - Application drawer (detail view/edit)
 * - New application dialog (create)
 */

import { create } from 'zustand';
import type { ApplicationRow } from '@/lib/db/application-repository';
import type { ApplicationStatus } from '@/lib/db/schema';
import { APPLICATION_STATUSES } from '@/lib/db/schema';
import type { CreateApplicationInput, UpdateApplicationInput } from '@/lib/db/application-schema';

export interface ApplicationStore {
  applications: ApplicationRow[];
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  drawerOpen: boolean;

  // Actions
  fetchApplications: () => Promise<void>;
  createApplication: (input: CreateApplicationInput) => Promise<ApplicationRow | null>;
  updateApplication: (id: string, updates: UpdateApplicationInput) => Promise<void>;
  deleteApplication: (id: string) => Promise<void>;
  moveApplication: (id: string, toStatus: ApplicationStatus, sortOrder: number) => Promise<void>;
  openDrawer: (id: string) => void;
  closeDrawer: () => void;

  // Computed helper
  getApplicationsByStatus: () => Record<ApplicationStatus, ApplicationRow[]>;
}

export const useApplicationStore = create<ApplicationStore>()((set, get) => ({
  applications: [],
  loading: false,
  error: null,
  selectedId: null,
  drawerOpen: false,

  fetchApplications: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/applications');
      if (!res.ok) throw new Error('Failed to fetch applications');
      const data = await res.json();
      set({ applications: data, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Unknown error',
        loading: false,
      });
    }
  },

  createApplication: async (input) => {
    const prev = get().applications;

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      if (!res.ok) throw new Error('Failed to create application');

      const created: ApplicationRow = await res.json();
      set({ applications: [created, ...prev] });
      return created;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Unknown error',
      });
      return null;
    }
  },

  updateApplication: async (id, updates) => {
    const prev = get().applications;

    // Optimistic update
    set({
      applications: prev.map((app) =>
        app.id === id ? { ...app, ...updates } : app
      ),
    });

    try {
      const res = await fetch(`/api/applications/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!res.ok) throw new Error('Failed to update application');

      const updated: ApplicationRow = await res.json();
      set({
        applications: get().applications.map((app) =>
          app.id === id ? updated : app
        ),
      });
    } catch {
      // Revert on failure
      set({ applications: prev });
      await get().fetchApplications();
    }
  },

  deleteApplication: async (id) => {
    const prev = get().applications;

    // Optimistic remove
    set({
      applications: prev.filter((app) => app.id !== id),
    });

    try {
      const res = await fetch(`/api/applications/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete application');
    } catch {
      // Revert on failure, full refetch
      set({ applications: prev });
      await get().fetchApplications();
    }
  },

  moveApplication: async (id, toStatus, sortOrder) => {
    const prev = get().applications;

    // Optimistic move
    set({
      applications: prev.map((app) =>
        app.id === id
          ? { ...app, status: toStatus, sortOrder }
          : app
      ),
    });

    try {
      const res = await fetch(`/api/applications/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: toStatus, sortOrder }),
      });

      if (!res.ok) throw new Error('Failed to move application');
    } catch {
      // Full refetch on failure
      set({ applications: prev });
      await get().fetchApplications();
    }
  },

  openDrawer: (id) => set({ selectedId: id, drawerOpen: true }),
  closeDrawer: () => set({ selectedId: null, drawerOpen: false }),

  getApplicationsByStatus: () => {
    const apps = get().applications;
    const grouped = {} as Record<ApplicationStatus, ApplicationRow[]>;

    for (const status of APPLICATION_STATUSES) {
      grouped[status] = apps
        .filter((app) => app.status === status)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }

    return grouped;
  },
}));
