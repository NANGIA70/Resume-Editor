'use client';

/**
 * EditorPanel component
 *
 * Left panel containing the resume editor with section-type-specific
 * form components. Composes EditorToolbar, MetadataForm, SummaryForm,
 * and SectionList alongside the TemplateSelector.
 * When tailoring is active, TailoringToolbar appears above the editor content.
 */

import dynamic from 'next/dynamic';
import { TemplateSelector } from '@/components/template-selector';
import { ParseReviewBanner } from '@/components/upload/parse-review-banner';
import { TailoringToolbar } from '@/components/tailoring/tailoring-toolbar';
import { EditorToolbar } from './editor-toolbar';
import { MetadataForm } from './metadata-form';
import { SummaryForm } from './summary-form';

// Dynamic import with SSR disabled to prevent @dnd-kit hydration mismatch
// (DndContext generates auto-incrementing IDs that differ between server and client)
const SectionList = dynamic(() => import('./section-list').then(m => ({ default: m.SectionList })), {
  ssr: false,
  loading: () => <div className="animate-pulse h-40 rounded bg-gray-100" />,
});

export function EditorPanel() {
  return (
    <div className="flex h-full flex-col" data-testid="editor-panel">
      <EditorToolbar />
      <TailoringToolbar />
      <ParseReviewBanner />
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-6">
          <TemplateSelector />
          <MetadataForm />
          <SummaryForm />
          <SectionList />
        </div>
      </div>
    </div>
  );
}
