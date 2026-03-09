'use client';

/**
 * ProjectEntryForm component
 *
 * Form for project section entries.
 * Shows project name, URL, dates, technologies (as comma-separated tags), and bullets.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeSection, ResumeEntry } from '@/types/resume';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface ProjectEntryFormProps {
  section: ResumeSection;
  entry: ResumeEntry;
}

export function ProjectEntryForm({ section, entry }: ProjectEntryFormProps) {
  const updateEntry = useResumeStore((s) => s.updateEntry);
  const addBullet = useResumeStore((s) => s.addBullet);
  const removeBullet = useResumeStore((s) => s.removeBullet);
  const updateBullet = useResumeStore((s) => s.updateBullet);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-name`}>Project Name</Label>
          <Input
            id={`${entry.id}-name`}
            value={entry.title}
            onChange={(e) => updateEntry(section.id, entry.id, { title: e.target.value })}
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
        <div className="flex gap-2">
          <div className="flex-1 space-y-2">
            <Label htmlFor={`${entry.id}-start`}>Start Date</Label>
            <Input
              id={`${entry.id}-start`}
              value={entry.startDate ?? ''}
              placeholder="YYYY-MM"
              onChange={(e) => updateEntry(section.id, entry.id, { startDate: e.target.value })}
            />
          </div>
          <div className="flex-1 space-y-2">
            <Label htmlFor={`${entry.id}-end`}>End Date</Label>
            <Input
              id={`${entry.id}-end`}
              value={entry.endDate ?? ''}
              placeholder="YYYY-MM or Present"
              onChange={(e) => updateEntry(section.id, entry.id, { endDate: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-tech`}>Technologies</Label>
          <Input
            id={`${entry.id}-tech`}
            value={entry.skills.join(', ')}
            placeholder="e.g., React, Node.js, PostgreSQL"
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

      {/* Bullet Points */}
      <div className="space-y-2">
        <Label>Description</Label>
        {entry.bullets.map((bullet) => (
          <div key={bullet.id} className="flex gap-2">
            <Textarea
              className="min-h-[40px] flex-1"
              value={bullet.text}
              onChange={(e) => updateBullet(section.id, entry.id, bullet.id, e.target.value)}
              rows={2}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeBullet(section.id, entry.id, bullet.id)}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => addBullet(section.id, entry.id)}
        >
          + Add Bullet
        </Button>
      </div>
    </div>
  );
}
