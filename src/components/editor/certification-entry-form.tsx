'use client';

/**
 * CertificationEntryForm component
 *
 * Form for certification section entries.
 * Shows certification name, issuer, date obtained, and URL.
 * No bullets, no start date.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeSection, ResumeEntry } from '@/types/resume';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface CertificationEntryFormProps {
  section: ResumeSection;
  entry: ResumeEntry;
}

export function CertificationEntryForm({ section, entry }: CertificationEntryFormProps) {
  const updateEntry = useResumeStore((s) => s.updateEntry);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-name`}>Certification Name</Label>
          <Input
            id={`${entry.id}-name`}
            value={entry.title}
            onChange={(e) => updateEntry(section.id, entry.id, { title: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-issuer`}>Issuer</Label>
          <Input
            id={`${entry.id}-issuer`}
            value={entry.organization ?? ''}
            onChange={(e) => updateEntry(section.id, entry.id, { organization: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-date`}>Date Obtained</Label>
          <Input
            id={`${entry.id}-date`}
            value={entry.endDate ?? ''}
            placeholder="YYYY-MM"
            onChange={(e) => updateEntry(section.id, entry.id, { endDate: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-url`}>URL</Label>
          <Input
            id={`${entry.id}-url`}
            type="url"
            value={entry.url ?? ''}
            placeholder="https://..."
            onChange={(e) => updateEntry(section.id, entry.id, { url: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
