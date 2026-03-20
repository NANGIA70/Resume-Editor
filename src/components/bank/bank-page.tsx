'use client';

/**
 * Main experience bank management page component.
 *
 * Fetches all entries from the API, displays them with category tabs,
 * provides CRUD operations, and includes a Duplicates tab for reviewing
 * and resolving near-duplicate entries via side-by-side merge UI.
 */

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BankCategoryTabs } from './bank-category-tabs';
import { BankEntryList } from './bank-entry-list';
import { BankEntryForm, type BankEntryFormData } from './bank-entry-form';
import { DedupReviewPanel } from './dedup-review-panel';
import { useDedupStore } from '@/lib/store/dedup-store';
import type {
  ExperienceBankEntry,
  ExperienceBankCategory,
} from '@/types/experience-bank';

type ActiveView = 'entries' | 'duplicates';

export function BankPage() {
  const searchParams = useSearchParams();

  const [entries, setEntries] = useState<ExperienceBankEntry[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [editingEntry, setEditingEntry] = useState<ExperienceBankEntry | null>(
    null
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    searchParams.get('tab') === 'duplicates' ? 'duplicates' : 'entries'
  );

  // Dedup store
  const duplicatePairs = useDedupStore((s) => s.duplicatePairs);
  const duplicateCount = useDedupStore((s) => s.duplicateCount);
  const isScanning = useDedupStore((s) => s.isScanning);
  const scanError = useDedupStore((s) => s.scanError);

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

  function handleScanForDuplicates() {
    useDedupStore.getState().scanForDuplicates();
  }

  function handlePairResolved() {
    // Refetch entries to reflect merged results
    fetchEntries();
  }

  return (
    <div className="space-y-4" data-testid="bank-page">
      {/* Error display */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400" data-testid="bank-error">
          {error}
        </div>
      )}

      {/* View switcher: Entries | Duplicates */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeView === 'entries'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
          onClick={() => setActiveView('entries')}
          data-testid="view-entries"
        >
          Entries
        </button>
        <button
          type="button"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeView === 'duplicates'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
          onClick={() => setActiveView('duplicates')}
          data-testid="view-duplicates"
        >
          Duplicates
          {duplicateCount > 0 && (
            <Badge
              variant="secondary"
              className="ml-0.5 h-4 px-1.5 text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
            >
              {duplicateCount}
            </Badge>
          )}
        </button>
      </div>

      {/* Entries view */}
      {activeView === 'entries' && (
        <>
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
        </>
      )}

      {/* Duplicates view */}
      {activeView === 'duplicates' && (
        <div className="space-y-4">
          {/* Action bar */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {duplicateCount} duplicate {duplicateCount === 1 ? 'pair' : 'pairs'} found
            </p>
            <Button
              variant="outline"
              onClick={handleScanForDuplicates}
              disabled={isScanning}
              data-testid="scan-duplicates-btn"
            >
              {isScanning ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-1" />
              )}
              {isScanning ? 'Scanning...' : 'Scan for Duplicates'}
            </Button>
          </div>

          {/* Scan error */}
          {scanError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
              {scanError}
            </div>
          )}

          {/* Scanning state */}
          {isScanning && (
            <div className="flex items-center justify-center gap-2 py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Scanning for duplicates...
              </span>
            </div>
          )}

          {/* Empty state */}
          {!isScanning && duplicatePairs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center" data-testid="dedup-empty">
              <div className="rounded-full bg-green-100 p-3 mb-3 dark:bg-green-900/30">
                <Search className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No duplicates found
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Your experience bank is clean! Click "Scan for Duplicates" to check again.
              </p>
            </div>
          )}

          {/* Duplicate pairs list */}
          {!isScanning && duplicatePairs.length > 0 && (
            <div className="space-y-4">
              {duplicatePairs.map((pair, index) => (
                <DedupReviewPanel
                  key={`${pair.entryA.id}-${pair.entryB.id}`}
                  pair={pair}
                  pairIndex={index}
                  onResolved={handlePairResolved}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
