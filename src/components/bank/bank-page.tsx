'use client';

/**
 * Main experience bank management page component.
 *
 * Fetches all entries from the API, displays them with category tabs,
 * and provides CRUD operations via forms and action buttons.
 */

import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BankCategoryTabs } from './bank-category-tabs';
import { BankEntryList } from './bank-entry-list';
import { BankEntryForm, type BankEntryFormData } from './bank-entry-form';
import type {
  ExperienceBankEntry,
  ExperienceBankCategory,
} from '@/types/experience-bank';

export function BankPage() {
  const [entries, setEntries] = useState<ExperienceBankEntry[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [editingEntry, setEditingEntry] = useState<ExperienceBankEntry | null>(
    null
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntries = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/bank');
      if (!res.ok) throw new Error('Failed to fetch entries');
      const data = await res.json();
      setEntries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load entries');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // Filter entries by active category (client-side)
  const filteredEntries =
    activeCategory === 'all'
      ? entries
      : entries.filter((e) => e.category === activeCategory);

  // Compute category counts for tab badges
  const counts: Record<string, number> = {};
  for (const entry of entries) {
    counts[entry.category] = (counts[entry.category] ?? 0) + 1;
  }

  async function handleCreate(data: BankEntryFormData) {
    try {
      setError(null);
      const res = await fetch('/api/bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          bullets: data.bullets ?? [],
          skills: data.skills ?? [],
          archived: false,
        }),
      });

      if (!res.ok) throw new Error('Failed to create entry');

      setShowCreateForm(false);
      await fetchEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create entry');
    }
  }

  async function handleUpdate(data: BankEntryFormData) {
    if (!editingEntry) return;

    try {
      setError(null);
      const res = await fetch(`/api/bank/${editingEntry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error('Failed to update entry');

      setEditingEntry(null);
      await fetchEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update entry');
    }
  }

  async function handleArchive(id: string) {
    try {
      setError(null);
      const res = await fetch(`/api/bank/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to archive entry');

      await fetchEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive entry');
    }
  }

  return (
    <div className="space-y-4" data-testid="bank-page">
      {/* Error display */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700" data-testid="bank-error">
          {error}
        </div>
      )}

      {/* Category tabs */}
      <BankCategoryTabs
        activeCategory={activeCategory}
        onChange={setActiveCategory}
        counts={counts}
      />

      {/* Action bar */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
        </p>
        <Button
          onClick={() => {
            setShowCreateForm(true);
            setEditingEntry(null);
          }}
          data-testid="add-entry-btn"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Entry
        </Button>
      </div>

      {/* Create form */}
      {showCreateForm && (
        <div className="rounded-lg border border-border bg-card p-4" data-testid="create-form-container">
          <h3 className="text-sm font-medium mb-3">Create New Entry</h3>
          <BankEntryForm
            onSave={handleCreate}
            onCancel={() => setShowCreateForm(false)}
          />
        </div>
      )}

      {/* Edit form */}
      {editingEntry && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4" data-testid="edit-form-container">
          <h3 className="text-sm font-medium mb-3">
            Editing: {editingEntry.title}
          </h3>
          <BankEntryForm
            entry={editingEntry}
            onSave={handleUpdate}
            onCancel={() => setEditingEntry(null)}
          />
        </div>
      )}

      {/* Entry list */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="text-sm text-muted-foreground" data-testid="bank-loading">Loading entries...</div>
        </div>
      ) : (
        <BankEntryList
          entries={filteredEntries}
          onEdit={(entry) => {
            setEditingEntry(entry);
            setShowCreateForm(false);
          }}
          onArchive={handleArchive}
        />
      )}
    </div>
  );
}
