'use client';

/**
 * EditorPanel component
 *
 * Left panel containing the resume editor with section-type-specific
 * form components. Composes MetadataForm, SummaryForm, and SectionList
 * alongside the TemplateSelector.
 */

import { TemplateSelector } from '@/components/template-selector';
import { MetadataForm } from './metadata-form';
import { SummaryForm } from './summary-form';
import { SectionList } from './section-list';

export function EditorPanel() {
  return (
    <div className="h-full overflow-auto p-4" data-testid="editor-panel">
      <div className="space-y-6">
        <TemplateSelector />
        <MetadataForm />
        <SummaryForm />
        <SectionList />
      </div>
    </div>
  );
}
