'use client';

/**
 * List of experience bank entry cards.
 * Sorts entries by most recently updated first.
 * Shows an empty state when no entries are present.
 */

import { BankEntryCard } from './bank-entry-card';
import type { ExperienceBankEntry } from '@/types/experience-bank';

interface BankEntryListProps {
  entries: ExperienceBankEntry[];
  onEdit: (entry: ExperienceBankEntry) => void;
  onArchive: (id: string) => void;
}

export function BankEntryList({ entries, onEdit, onArchive }: BankEntryListProps) {
  if (entries.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground"
        data-testid="bank-empty-state"
      >
        <p className="text-sm">
          No entries in this category. Import from a resume or add one manually.
        </p>
      </div>
    );
  }

  const sorted = [...entries].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return (
    <div className="space-y-2" data-testid="bank-entry-list">
      {sorted.map((entry) => (
        <BankEntryCard
          key={entry.id}
          entry={entry}
          onEdit={onEdit}
          onArchive={onArchive}
        />
      ))}
    </div>
  );
}
