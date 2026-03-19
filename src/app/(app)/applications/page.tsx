'use client';

/**
 * Applications page
 *
 * Renders the kanban board for tracking job applications.
 * Uses dynamic import with SSR disabled to avoid @dnd-kit hydration
 * mismatch (DndContext generates auto-incrementing IDs that differ
 * between server and client renders).
 */

import dynamic from 'next/dynamic';

const KanbanBoard = dynamic(
  () =>
    import('@/components/applications/kanban-board').then((m) => ({
      default: m.KanbanBoard,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="animate-pulse h-96 rounded-lg bg-muted" />
      </div>
    ),
  }
);

export default function ApplicationsPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <KanbanBoard />
    </div>
  );
}
