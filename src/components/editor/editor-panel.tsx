'use client';

/**
 * EditorPanel component
 *
 * Left panel containing the resume editor with section-type-specific
 * form components. Composes EditorToolbar, MetadataForm, SummaryForm,
 * and SectionList alongside the TemplateSelector.
 */

import { TemplateSelector } from '@/components/template-selector';
import { EditorToolbar } from './editor-toolbar';
import { MetadataForm } from './metadata-form';
import { SummaryForm } from './summary-form';
import { SectionList } from './section-list';

export function EditorPanel() {
  return (
    <div className="flex h-full flex-col" data-testid="editor-panel">
      <EditorToolbar />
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
