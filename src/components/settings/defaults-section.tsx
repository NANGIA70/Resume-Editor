'use client';

import { useState, useEffect } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const templateOptions = [
  { value: 'classic', label: 'Classic' },
  { value: 'modern', label: 'Modern' },
  { value: 'minimal', label: 'Minimal' },
];

const intensityOptions = [
  { value: 'keyword', label: 'Keyword Alignment' },
  { value: 'minor', label: 'Minor Tweaks' },
  { value: 'balanced', label: 'Balanced Restructure' },
  { value: 'restart', label: 'Complete Restart' },
];

interface DefaultsSectionProps {
  defaultTemplate: string | null;
  defaultIntensity: string | null;
  onUpdate: () => void;
}

export function DefaultsSection({
  defaultTemplate,
  defaultIntensity,
  onUpdate,
}: DefaultsSectionProps) {
  const [template, setTemplate] = useState<string>(defaultTemplate ?? '');
  const [intensity, setIntensity] = useState<string>(defaultIntensity ?? '');
  const [originalTemplate, setOriginalTemplate] = useState<string>(defaultTemplate ?? '');
  const [originalIntensity, setOriginalIntensity] = useState<string>(defaultIntensity ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setTemplate(defaultTemplate ?? '');
    setIntensity(defaultIntensity ?? '');
    setOriginalTemplate(defaultTemplate ?? '');
    setOriginalIntensity(defaultIntensity ?? '');
  }, [defaultTemplate, defaultIntensity]);

  const hasChanges = template !== originalTemplate || intensity !== originalIntensity;

  async function handleSave() {
    if (!hasChanges) return;
    setSaving(true);
    setFeedback(null);

    try {
      const body: Record<string, string> = {};
      if (template !== originalTemplate && template) body.defaultTemplate = template;
      if (intensity !== originalIntensity && intensity) body.defaultIntensity = intensity;

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Failed to update defaults');
      }

      setOriginalTemplate(template);
      setOriginalIntensity(intensity);
      setFeedback({ type: 'success', message: 'Defaults updated successfully.' });
      onUpdate();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update defaults',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Defaults</CardTitle>
        </div>
        <CardDescription>Set your preferred template and tailoring intensity for new resumes.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Default Template</Label>
          <Select
            value={template}
            onValueChange={(val) => {
              setTemplate(val ?? '');
              setFeedback(null);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="None selected" />
            </SelectTrigger>
            <SelectContent>
              {templateOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Default Tailoring Intensity</Label>
          <Select
            value={intensity}
            onValueChange={(val) => {
              setIntensity(val ?? '');
              setFeedback(null);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="None selected" />
            </SelectTrigger>
            <SelectContent>
              {intensityOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {feedback && (
          <p
            className={
              feedback.type === 'success'
                ? 'text-sm text-emerald-600 dark:text-emerald-400'
                : 'text-sm text-destructive'
            }
          >
            {feedback.message}
          </p>
        )}

        <Button onClick={handleSave} disabled={!hasChanges || saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </CardContent>
    </Card>
  );
}
