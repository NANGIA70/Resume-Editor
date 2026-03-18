'use client';

/**
 * TemplateSelector component
 *
 * Displays available resume templates as a card grid.
 * Highlights the currently selected template and allows switching.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import { templates } from '@/lib/latex/templates/index';

export function TemplateSelector() {
  const document = useResumeStore((s) => s.document);
  const templateId = document.templateId;
  const setTemplateId = useResumeStore((s) => s.setTemplateId);

  // Hide template selector when user has their own LaTeX (rawLatex)
  const hasRawLatex = !!(document as unknown as Record<string, unknown>).rawLatex;
  if (hasRawLatex) return null;

  const templateList = Object.values(templates);

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold text-foreground">
        Choose a Template
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {templateList.map((tmpl) => {
          const isSelected = tmpl.id === templateId;
          return (
            <button
              key={tmpl.id}
              type="button"
              onClick={() => setTemplateId(tmpl.id)}
              className={`rounded-lg border-2 p-4 text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary/10 shadow-sm'
                  : 'border-border bg-card hover:border-border hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3
                  className={`text-sm font-semibold ${
                    isSelected ? 'text-primary' : 'text-foreground'
                  }`}
                >
                  {tmpl.name}
                </h3>
                {isSelected && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                    Selected
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{tmpl.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
