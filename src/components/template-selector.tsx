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
      <h2 className="mb-3 text-lg font-semibold text-gray-900">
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
                  ? 'border-blue-600 bg-blue-50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3
                  className={`text-sm font-semibold ${
                    isSelected ? 'text-blue-700' : 'text-gray-900'
                  }`}
                >
                  {tmpl.name}
                </h3>
                {isSelected && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-medium text-white">
                    Selected
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-500">{tmpl.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
