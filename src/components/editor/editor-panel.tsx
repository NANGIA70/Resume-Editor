'use client';

/**
 * EditorPanel component
 *
 * Left panel containing the resume form and template selector.
 * Embeds existing Phase 1 components. Plan 02-03 will refactor
 * the form into section-type-specific components.
 */

import { ResumeForm } from '@/components/resume-form';
import { TemplateSelector } from '@/components/template-selector';

export function EditorPanel() {
  return (
    <div className="h-full overflow-auto p-4" data-testid="editor-panel">
      <div className="space-y-6">
        <TemplateSelector />
        <ResumeForm />
      </div>
    </div>
  );
}
