'use client';

/**
 * JDInputForm - Form for pasting/typing job description content.
 *
 * Collects JD text, label, and optional metadata (company, role title, URL).
 * On submit, saves the JD and triggers analysis via Claude Haiku.
 */

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useCreateJd } from '@/hooks/use-jd-api';
import type { JobDescription } from '@/types/job-description';

export interface JDInputFormProps {
  /** Callback when JD is created and analyzed successfully */
  onCreated: (jd: JobDescription) => void;
  /** Pre-populated form values (when loading a saved JD) */
  initialValues?: {
    label: string;
    content: string;
    companyName?: string;
    roleTitle?: string;
    url?: string;
  };
}

export function JDInputForm({ onCreated, initialValues }: JDInputFormProps) {
  const [label, setLabel] = useState(initialValues?.label ?? '');
  const [content, setContent] = useState(initialValues?.content ?? '');
  const [companyName, setCompanyName] = useState(
    initialValues?.companyName ?? ''
  );
  const [roleTitle, setRoleTitle] = useState(initialValues?.roleTitle ?? '');
  const [url, setUrl] = useState(initialValues?.url ?? '');
  const [showOptional, setShowOptional] = useState(
    !!(initialValues?.companyName || initialValues?.roleTitle || initialValues?.url)
  );

  const { createJd, isCreating, error } = useCreateJd();

  const isValid = label.trim().length > 0 && content.trim().length >= 10;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;

    const result = await createJd({
      label: label.trim(),
      content: content.trim(),
      companyName: companyName.trim() || undefined,
      roleTitle: roleTitle.trim() || undefined,
      url: url.trim() || undefined,
    });

    if (result) {
      onCreated(result);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="jd-input-form">
      {/* Label */}
      <div className="space-y-1.5">
        <Label htmlFor="jd-label">Label *</Label>
        <Input
          id="jd-label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder='e.g., "Senior SWE at Stripe"'
          required
          data-testid="jd-label-input"
        />
      </div>

      {/* JD Content */}
      <div className="space-y-1.5">
        <Label htmlFor="jd-content">Job Description *</Label>
        <Textarea
          id="jd-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste or type the full job description here..."
          className="min-h-[200px]"
          required
          data-testid="jd-content-input"
        />
        {content.length > 0 && content.length < 10 && (
          <p className="text-xs text-muted-foreground">
            Minimum 10 characters required
          </p>
        )}
      </div>

      {/* Optional fields toggle */}
      {!showOptional && (
        <button
          type="button"
          onClick={() => setShowOptional(true)}
          className="text-xs text-blue-600 hover:underline dark:text-blue-400"
        >
          + Add company, role title, or URL
        </button>
      )}

      {showOptional && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="jd-company">Company</Label>
            <Input
              id="jd-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., Stripe"
              data-testid="jd-company-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="jd-role">Role Title</Label>
            <Input
              id="jd-role"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g., Senior Software Engineer"
              data-testid="jd-role-input"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="jd-url">Posting URL</Label>
            <Input
              id="jd-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              type="url"
              data-testid="jd-url-input"
            />
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {/* Submit */}
      <Button
        type="submit"
        disabled={!isValid || isCreating}
        className="w-full sm:w-auto"
        data-testid="save-analyze-btn"
      >
        {isCreating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Analyzing...
          </>
        ) : (
          'Save & Analyze'
        )}
      </Button>
    </form>
  );
}
