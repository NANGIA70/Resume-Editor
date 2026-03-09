'use client';

/**
 * CustomEntryForm component
 *
 * Fallback form for custom, awards, and publications section entries.
 * Shows all generic fields: title, organization, location, dates, and bullets.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeSection, ResumeEntry } from '@/types/resume';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface CustomEntryFormProps {
  section: ResumeSection;
  entry: ResumeEntry;
}

export function CustomEntryForm({ section, entry }: CustomEntryFormProps) {
  const updateEntry = useResumeStore((s) => s.updateEntry);
  const addBullet = useResumeStore((s) => s.addBullet);
  const removeBullet = useResumeStore((s) => s.removeBullet);
  const updateBullet = useResumeStore((s) => s.updateBullet);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-title`}>Title</Label>
          <Input
            id={`${entry.id}-title`}
            value={entry.title}
            onChange={(e) => updateEntry(section.id, entry.id, { title: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-org`}>Organization</Label>
          <Input
            id={`${entry.id}-org`}
            value={entry.organization ?? ''}
            onChange={(e) => updateEntry(section.id, entry.id, { organization: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${entry.id}-location`}>Location</Label>
          <Input
            id={`${entry.id}-location`}
            value={entry.location ?? ''}
            onChange={(e) => updateEntry(section.id, entry.id, { location: e.target.value })}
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
      </div>

      {/* Bullet Points */}
      <div className="space-y-2">
        <Label>Details</Label>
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
          + Add Detail
        </Button>
      </div>
    </div>
  );
}
