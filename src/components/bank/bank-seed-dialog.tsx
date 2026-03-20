'use client';

/**
 * Dialog for importing parsed resume entries into the experience bank.
 * Shown after the user accepts a parsed resume. Allows selecting which
 * entries to import and calls /api/bank/seed to bulk-create them.
 */

import { useState, useMemo } from 'react';
import { nanoid } from 'nanoid';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useDedupStore } from '@/lib/store/dedup-store';
import type { ResumeDocument, ResumeSectionType } from '@/types/resume';
import type { ExperienceBankCategory } from '@/types/experience-bank';

interface BankSeedDialogProps {
  document: ResumeDocument;
  open: boolean;
  onClose: () => void;
}

/** Map ResumeSectionType to ExperienceBankCategory */
const SECTION_TO_CATEGORY: Record<ResumeSectionType, ExperienceBankCategory> = {
  experience: 'job',
  education: 'education',
  skills: 'skill',
  projects: 'project',
  certifications: 'certification',
  awards: 'award',
  volunteer: 'volunteer',
  publications: 'publication',
  custom: 'job',
};

interface SeedableEntry {
  key: string;
  sectionType: ResumeSectionType;
  category: ExperienceBankCategory;
  title: string;
  organization?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  bullets: { id: string; text: string; skills: string[] }[];
  skills: string[];
}

function extractSeedableEntries(doc: ResumeDocument): SeedableEntry[] {
  const entries: SeedableEntry[] = [];

  for (const section of doc.sections) {
    const category = SECTION_TO_CATEGORY[section.type] ?? 'job';

    for (const entry of section.entries) {
      entries.push({
        key: `${section.id}-${entry.id}`,
        sectionType: section.type,
        category,
        title: entry.title || `${section.title} Entry`,
        organization: entry.organization,
        location: entry.location,
        startDate: entry.startDate,
        endDate: entry.endDate,
        url: entry.url,
        bullets: entry.bullets.map((b) => ({
          id: nanoid(),
          text: b.text,
          skills: [],
        })),
        skills: entry.skills || [],
      });
    }
  }

  return entries;
}

export function BankSeedDialog({ document, open, onClose }: BankSeedDialogProps) {
  const seedable = useMemo(() => extractSeedableEntries(document), [document]);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(seedable.map((e) => e.key))
  );
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [duplicateCount, setDuplicateCount] = useState(0);

  // Group entries by section type for display — must be above early return
  const grouped = useMemo(() => {
    const groups: Record<string, SeedableEntry[]> = {};
    for (const entry of seedable) {
      const key = entry.sectionType;
      if (!groups[key]) groups[key] = [];
      groups[key].push(entry);
    }
    return groups;
  }, [seedable]);

  if (!open) return null;

  const allSelected = selected.size === seedable.length;
  const noneSelected = selected.size === 0;

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(seedable.map((e) => e.key)));
    }
  }

  function toggleEntry(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  async function handleImport() {
    const selectedEntries = seedable.filter((e) => selected.has(e.key));
    if (selectedEntries.length === 0) return;

    setImporting(true);
    setError(null);

    try {
      const payload = selectedEntries.map((entry) => ({
        category: entry.category,
        title: entry.title,
        organization: entry.organization,
        location: entry.location,
        startDate: entry.startDate,
        endDate: entry.endDate,
        url: entry.url,
        bullets: entry.bullets,
        skills: entry.skills,
        sourceResumeId: document.id,
        archived: false,
      }));

      const res = await fetch('/api/bank/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to import entries');
      }

      const data = await res.json();

      // Check for duplicates detected after seeding
      const detectedDuplicates = data.duplicateCount ?? 0;
      setDuplicateCount(detectedDuplicates);

      // Trigger a scan in the dedup store to update sidebar badge
      if (detectedDuplicates > 0) {
        useDedupStore.getState().scanForDuplicates();
      }

      setSuccess(true);

      // Auto-close after longer delay if duplicates were found (user reads the message)
      setTimeout(() => {
        onClose();
      }, detectedDuplicates > 0 ? 3000 : 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import entries');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" data-testid="bank-seed-dialog">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/10 backdrop-blur-sm" onClick={onClose} />

      {/* Dialog */}
      <div className="relative z-50 w-full max-w-lg max-h-[80vh] overflow-hidden rounded-xl bg-card shadow-lg ring-1 ring-border mx-4 flex flex-col">
        {/* Header */}
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-lg font-semibold text-foreground" data-testid="seed-dialog-title">
            Import to Experience Bank?
          </h2>
          <p className="text-sm text-muted-foreground mt-1" data-testid="seed-dialog-description">
            We found {seedable.length} {seedable.length === 1 ? 'entry' : 'entries'} in your resume.
            Would you like to save them to your experience bank?
            The bank stores your full professional inventory for AI-powered resume tailoring.
          </p>
        </div>

        {/* Select all toggle */}
        <div className="flex items-center gap-2 px-5 py-2 border-t border-b border-border">
          <Checkbox
            checked={allSelected}
            onCheckedChange={toggleSelectAll}
            data-testid="select-all-checkbox"
          />
          <button
            type="button"
            className="text-sm font-medium text-foreground"
            onClick={toggleSelectAll}
            data-testid="select-all-btn"
          >
            {allSelected ? 'Deselect All' : 'Select All'}
          </button>
          <span className="text-xs text-muted-foreground/70 ml-auto">
            {selected.size} of {seedable.length} selected
          </span>
        </div>

        {/* Entry list */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4" data-testid="seed-entry-list">
          {Object.entries(grouped).map(([sectionType, entries]) => (
            <div key={sectionType}>
              <Badge variant="outline" className="mb-2 text-xs">
                {sectionType}
              </Badge>
              <div className="space-y-1.5">
                {entries.map((entry) => (
                  <label
                    key={entry.key}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted cursor-pointer"
                    data-testid={`seed-entry-${entry.key}`}
                  >
                    <Checkbox
                      checked={selected.has(entry.key)}
                      onCheckedChange={() => toggleEntry(entry.key)}
                      data-testid={`seed-checkbox-${entry.key}`}
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-foreground truncate block">
                        {entry.title}
                      </span>
                      {entry.organization && (
                        <span className="text-xs text-muted-foreground">{entry.organization}</span>
                      )}
                    </div>
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      {entry.category}
                    </Badge>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="px-5 py-2 text-sm text-destructive" data-testid="seed-error">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="px-5 py-2 space-y-1" data-testid="seed-success">
            <p className="text-sm text-green-600">
              {selected.size} {selected.size === 1 ? 'entry' : 'entries'} imported to your experience bank!
            </p>
            {duplicateCount > 0 && (
              <p className="text-sm text-amber-600 dark:text-amber-400">
                Found {duplicateCount} potential {duplicateCount === 1 ? 'duplicate' : 'duplicates'}.{' '}
                <Link
                  href="/bank?tab=duplicates"
                  className="font-medium underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
                >
                  Review now
                </Link>
              </p>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border bg-muted rounded-b-xl">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={importing}
            data-testid="seed-skip-btn"
          >
            Skip
          </Button>
          <Button
            onClick={handleImport}
            disabled={importing || noneSelected || success}
            data-testid="seed-import-btn"
          >
            {importing ? 'Importing...' : `Import Selected (${selected.size})`}
          </Button>
        </div>
      </div>
    </div>
  );
}

export { SECTION_TO_CATEGORY, extractSeedableEntries };
