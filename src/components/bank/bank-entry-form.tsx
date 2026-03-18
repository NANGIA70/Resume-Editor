'use client';

/**
 * Create/edit form for experience bank entries.
 * Uses native HTML form elements for reliable controlled behavior.
 */

import { useState } from 'react';
import { nanoid } from 'nanoid';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import type {
  ExperienceBankEntry,
  ExperienceBankCategory,
  ExperienceBankBullet,
} from '@/types/experience-bank';

const CATEGORY_OPTIONS: { label: string; value: ExperienceBankCategory }[] = [
  { label: 'Job', value: 'job' },
  { label: 'Project', value: 'project' },
  { label: 'Education', value: 'education' },
  { label: 'Certification', value: 'certification' },
  { label: 'Skill', value: 'skill' },
  { label: 'Award', value: 'award' },
  { label: 'Volunteer', value: 'volunteer' },
  { label: 'Publication', value: 'publication' },
];

interface BankEntryFormProps {
  entry?: ExperienceBankEntry;
  onSave: (data: BankEntryFormData) => void;
  onCancel: () => void;
}

export interface BankEntryFormData {
  category: ExperienceBankCategory;
  title: string;
  organization?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  description?: string;
  bullets: ExperienceBankBullet[];
  skills: string[];
}

export function BankEntryForm({ entry, onSave, onCancel }: BankEntryFormProps) {
  const [category, setCategory] = useState<ExperienceBankCategory>(
    entry?.category ?? 'job'
  );
  const [title, setTitle] = useState(entry?.title ?? '');
  const [organization, setOrganization] = useState(entry?.organization ?? '');
  const [location, setLocation] = useState(entry?.location ?? '');
  const [startDate, setStartDate] = useState(entry?.startDate ?? '');
  const [endDate, setEndDate] = useState(entry?.endDate ?? '');
  const [url, setUrl] = useState(entry?.url ?? '');
  const [description, setDescription] = useState(entry?.description ?? '');
  const [bullets, setBullets] = useState<ExperienceBankBullet[]>(
    entry?.bullets ?? []
  );
  const [skillsText, setSkillsText] = useState(
    entry?.skills?.join(', ') ?? ''
  );
  const [titleError, setTitleError] = useState('');

  function handleAddBullet() {
    setBullets([...bullets, { id: nanoid(), text: '', skills: [] }]);
  }

  function handleRemoveBullet(bulletId: string) {
    setBullets(bullets.filter((b) => b.id !== bulletId));
  }

  function handleBulletChange(bulletId: string, text: string) {
    setBullets(
      bullets.map((b) => (b.id === bulletId ? { ...b, text } : b))
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!title.trim()) {
      setTitleError('Title is required');
      return;
    }

    setTitleError('');

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      category,
      title: title.trim(),
      organization: organization.trim() || undefined,
      location: location.trim() || undefined,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
      url: url.trim() || undefined,
      description: description.trim() || undefined,
      bullets: bullets.filter((b) => b.text.trim()),
      skills,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="bank-entry-form">
      {/* Category */}
      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as ExperienceBankCategory)}
          className="flex h-8 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 outline-none"
          data-testid="category-select"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Title */}
      <div className="space-y-1.5">
        <Label htmlFor="title">Title *</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError('');
          }}
          placeholder="e.g., Senior Software Engineer"
          data-testid="title-input"
          aria-invalid={!!titleError}
        />
        {titleError && (
          <p className="text-xs text-destructive" data-testid="title-error">
            {titleError}
          </p>
        )}
      </div>

      {/* Organization */}
      <div className="space-y-1.5">
        <Label htmlFor="organization">Organization</Label>
        <Input
          id="organization"
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
          placeholder="e.g., Google"
          data-testid="organization-input"
        />
      </div>

      {/* Location */}
      <div className="space-y-1.5">
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g., San Francisco, CA"
          data-testid="location-input"
        />
      </div>

      {/* Date range */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            placeholder="YYYY-MM"
            data-testid="start-date-input"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            placeholder="YYYY-MM or Present"
            data-testid="end-date-input"
          />
        </div>
      </div>

      {/* URL */}
      <div className="space-y-1.5">
        <Label htmlFor="url">URL</Label>
        <Input
          id="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          data-testid="url-input"
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of the role or project..."
          rows={3}
          data-testid="description-input"
        />
      </div>

      {/* Bullets */}
      <div className="space-y-1.5">
        <Label>Bullet Points</Label>
        <div className="space-y-2">
          {bullets.map((bullet, idx) => (
            <div key={bullet.id} className="flex items-start gap-2">
              <Input
                value={bullet.text}
                onChange={(e) => handleBulletChange(bullet.id, e.target.value)}
                placeholder={`Bullet ${idx + 1}`}
                className="flex-1"
                data-testid={`bullet-input-${idx}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => handleRemoveBullet(bullet.id)}
                data-testid={`remove-bullet-${idx}`}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddBullet}
            data-testid="add-bullet-btn"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Bullet
          </Button>
        </div>
      </div>

      {/* Skills */}
      <div className="space-y-1.5">
        <Label htmlFor="skills">Skills (comma-separated)</Label>
        <Input
          id="skills"
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="e.g., React, TypeScript, Node.js"
          data-testid="skills-input"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-2">
        <Button type="submit" data-testid="save-btn">
          {entry ? 'Update Entry' : 'Create Entry'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          data-testid="cancel-btn"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
