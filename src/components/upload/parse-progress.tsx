'use client';

/**
 * ParseProgress component
 *
 * Shows a vertical list of parsing steps with status indicators.
 * Step labels adapt based on the file type being parsed.
 */

import { Check, Loader2, Circle, X } from 'lucide-react';

export type ParseStep =
  | 'uploading'
  | 'extracting'
  | 'analyzing'
  | 'building'
  | 'complete'
  | 'error';

interface ParseProgressProps {
  step: ParseStep;
  error?: string;
  fileType?: 'pdf' | 'tex' | 'zip';
}

function getSteps(fileType?: string): { key: ParseStep; label: string }[] {
  const extractLabel =
    fileType === 'tex'
      ? 'Parsing LaTeX source...'
      : fileType === 'zip'
        ? 'Extracting LaTeX project...'
        : 'Extracting text from PDF...';

  return [
    { key: 'uploading', label: 'Uploading file...' },
    { key: 'extracting', label: extractLabel },
    { key: 'analyzing', label: 'Analyzing resume structure...' },
    { key: 'building', label: 'Building document...' },
  ];
}

function getStepStatus(
  stepKey: ParseStep,
  currentStep: ParseStep,
  steps: { key: ParseStep }[]
): 'completed' | 'current' | 'pending' | 'error' {
  const stepOrder = steps.map((s) => s.key);
  const stepIndex = stepOrder.indexOf(stepKey);
  const currentIndex =
    currentStep === 'complete'
      ? stepOrder.length
      : stepOrder.indexOf(currentStep);

  if (currentStep === 'complete') return 'completed';
  if (currentStep === 'error') {
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'error';
    return 'pending';
  }
  if (stepIndex < currentIndex) return 'completed';
  if (stepIndex === currentIndex) return 'current';
  return 'pending';
}

export function ParseProgress({ step, error, fileType }: ParseProgressProps) {
  const steps = getSteps(fileType);

  return (
    <div className="space-y-3 py-2" data-testid="parse-progress">
      {steps.map((s) => {
        const status = getStepStatus(s.key, step, steps);

        return (
          <div key={s.key} className="flex items-center gap-3">
            <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center">
              {status === 'completed' && (
                <Check className="h-4 w-4 text-green-600" data-testid={`step-${s.key}-complete`} />
              )}
              {status === 'current' && (
                <Loader2 className="h-4 w-4 animate-spin text-primary" data-testid={`step-${s.key}-loading`} />
              )}
              {status === 'pending' && (
                <Circle className="h-3 w-3 text-muted-foreground/50" data-testid={`step-${s.key}-pending`} />
              )}
              {status === 'error' && (
                <X className="h-4 w-4 text-red-600" data-testid={`step-${s.key}-error`} />
              )}
            </div>
            <span
              className={`text-sm ${
                status === 'completed'
                  ? 'text-green-700 dark:text-green-400'
                  : status === 'current'
                    ? 'font-medium text-primary'
                    : status === 'error'
                      ? 'font-medium text-red-700 dark:text-red-400'
                      : 'text-muted-foreground/70'
              }`}
            >
              {s.label}
            </span>
          </div>
        );
      })}

      {error && (
        <div className="mt-2 rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-700 dark:text-red-400" data-testid="parse-error-message">
          {error}
        </div>
      )}
    </div>
  );
}
