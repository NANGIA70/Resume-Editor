'use client';

/**
 * SkillsEntryForm component
 *
 * Form for skills section entries.
 * Shows category name and comma-separated skills only.
 * No organization, location, dates, or bullets.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeSection, ResumeEntry } from '@/types/resume';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface SkillsEntryFormProps {
  section: ResumeSection;
  entry: ResumeEntry;
}

export function SkillsEntryForm({ section, entry }: SkillsEntryFormProps) {
  const updateEntry = useResumeStore((s) => s.updateEntry);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${entry.id}-category`}>Category</Label>
        <Input
          id={`${entry.id}-category`}
          value={entry.title}
          placeholder="e.g., Languages, Frameworks, Tools"
          onChange={(e) => updateEntry(section.id, entry.id, { title: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${entry.id}-skills`}>Skills (comma-separated)</Label>
        <Input
          id={`${entry.id}-skills`}
          value={entry.skills.join(', ')}
          placeholder="e.g., TypeScript, Python, Go"
          onChange={(e) =>
            updateEntry(section.id, entry.id, {
              skills: e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
      </div>
    </div>
  );
}
