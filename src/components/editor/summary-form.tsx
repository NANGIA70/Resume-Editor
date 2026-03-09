'use client';

/**
 * SummaryForm component
 *
 * Renders the professional summary textarea using shadcn/ui components.
 * Reads from and writes to the Zustand resume store.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

export function SummaryForm() {
  const summary = useResumeStore((s) => s.document.metadata.summary);
  const updateMetadata = useResumeStore((s) => s.updateMetadata);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Professional Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <Textarea
          value={summary ?? ''}
          onChange={(e) => updateMetadata({ summary: e.target.value })}
          placeholder="Brief professional summary..."
          rows={3}
        />
      </CardContent>
    </Card>
  );
}
