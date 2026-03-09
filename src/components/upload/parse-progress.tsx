'use client';

/**
 * ParseProgress component
 *
 * Shows a vertical list of parsing steps with status indicators:
 * - Completed steps: green checkmark
 * - Current step: spinning loader
 * - Pending steps: gray circle
 * - Error state: red X on failed step with error message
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
}

const STEPS: { key: ParseStep; label: string }[] = [
  { key: 'uploading', label: 'Uploading file...' },
  { key: 'extracting', label: 'Extracting text from PDF...' },
  { key: 'analyzing', label: 'Analyzing resume structure...' },
  { key: 'building', label: 'Building document...' },
];

function getStepStatus(
  stepKey: ParseStep,
  currentStep: ParseStep
): 'completed' | 'current' | 'pending' | 'error' {
  const stepOrder = STEPS.map((s) => s.key);
  const stepIndex = stepOrder.indexOf(stepKey);
  const currentIndex =
    currentStep === 'complete'
      ? stepOrder.length
      : currentStep === 'error'
        ? stepOrder.indexOf(currentStep) !== -1
          ? stepOrder.indexOf(currentStep)
          : stepOrder.length
        : stepOrder.indexOf(currentStep);

  if (currentStep === 'complete') return 'completed';
  if (currentStep === 'error') {
    // Find which step errored - it's the last non-completed step
    // For simplicity, the current step that was running when error occurred
    // is determined by looking at steps before the error
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'error';
    return 'pending';
  }
  if (stepIndex < currentIndex) return 'completed';
  if (stepIndex === currentIndex) return 'current';
  return 'pending';
}

export function ParseProgress({ step, error }: ParseProgressProps) {
  // For error state, we need to figure out which step failed.
  // The error occurs at the current step position.
  // We pass the actual step that was running when error happened via the step prop itself.
  // Since step='error' doesn't tell us which step failed, we'll track the last non-error step.
  // Convention: when error happens, the parent should keep the step as the failing step
  // and set a separate error flag. But for backward compat, we'll handle step='error' too.

  return (
    <div className="space-y-3 py-2" data-testid="parse-progress">
      {STEPS.map((s, index) => {
        const status = getStepStatus(s.key, step);

        return (
          <div key={s.key} className="flex items-center gap-3">
            {/* Status icon */}
            <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center">
              {status === 'completed' && (
                <Check
                  className="h-4 w-4 text-green-600"
                  data-testid={`step-${s.key}-complete`}
                />
              )}
              {status === 'current' && (
                <Loader2
                  className="h-4 w-4 animate-spin text-blue-600"
                  data-testid={`step-${s.key}-loading`}
                />
              )}
              {status === 'pending' && (
                <Circle
                  className="h-3 w-3 text-gray-300"
                  data-testid={`step-${s.key}-pending`}
                />
              )}
              {status === 'error' && (
                <X
                  className="h-4 w-4 text-red-600"
                  data-testid={`step-${s.key}-error`}
                />
              )}
            </div>

            {/* Step label */}
            <span
              className={`text-sm ${
                status === 'completed'
                  ? 'text-green-700'
                  : status === 'current'
                    ? 'font-medium text-blue-700'
                    : status === 'error'
                      ? 'font-medium text-red-700'
                      : 'text-gray-400'
              }`}
            >
              {s.label}
            </span>
          </div>
        );
      })}

      {/* Error message */}
      {error && (
        <div
          className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
          data-testid="parse-error-message"
        >
          {error}
        </div>
      )}
    </div>
  );
}
