'use client';

/**
 * DeepAnalysisStepper - Progress indicator showing persona completion status.
 *
 * Displays 5 steps: 4 personas + synthesis.
 * Steps 1-4 start simultaneously (parallel), step 5 starts after all complete.
 * Each step shows a spinner (in progress), checkmark (done), or circle (not started).
 */

import { Loader2, CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DeepAnalysisProgress } from '@/lib/store/tailoring-store';

export interface DeepAnalysisStepperProps {
  /** Progress state for each persona step */
  progress: DeepAnalysisProgress;
}

interface StepConfig {
  key: keyof DeepAnalysisProgress;
  activeLabel: string;
  doneLabel: string;
}

const steps: StepConfig[] = [
  { key: 'recruiter', activeLabel: 'Recruiter reviewing...', doneLabel: 'Recruiter review complete' },
  { key: 'hiringManager', activeLabel: 'Hiring Manager reviewing...', doneLabel: 'Hiring Manager review complete' },
  { key: 'domainExpert', activeLabel: 'Domain Expert reviewing...', doneLabel: 'Domain Expert review complete' },
  { key: 'ats', activeLabel: 'ATS analyzing...', doneLabel: 'ATS analysis complete' },
  { key: 'synthesis', activeLabel: 'Synthesizing suggestions...', doneLabel: 'Synthesis complete' },
];

export function DeepAnalysisStepper({ progress }: DeepAnalysisStepperProps) {
  // Determine which steps are active: personas (0-3) are active when any persona is not done,
  // synthesis (4) is active only when all personas are done but synthesis is not
  const allPersonasDone =
    progress.recruiter && progress.hiringManager && progress.domainExpert && progress.ats;

  return (
    <div
      className="space-y-2 rounded-lg border border-border bg-card p-4"
      data-testid="deep-analysis-stepper"
    >
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Deep Analysis Progress
      </p>
      {steps.map((step, index) => {
        const isDone = progress[step.key];
        const isSynthesisStep = index === 4;

        // A step is "in progress" (spinning) if:
        // - It's a persona step (0-3) that isn't done, and at least one persona has started
        // - It's the synthesis step (4), all personas are done, but synthesis isn't done
        let isActive = false;
        if (isSynthesisStep) {
          isActive = allPersonasDone && !isDone;
        } else {
          // Persona steps are active from the start until done
          isActive = !isDone;
        }

        // Not started: synthesis step when not all personas are done
        const notStarted = isSynthesisStep && !allPersonasDone && !isDone;

        return (
          <div
            key={step.key}
            className="flex items-center gap-2"
            data-testid={`step-${step.key}`}
          >
            {/* Icon */}
            {isDone ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
            ) : isActive && !notStarted ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-muted-foreground/40" />
            )}

            {/* Label */}
            <span
              className={cn(
                'text-sm',
                isDone && 'text-foreground',
                isActive && !notStarted && !isDone && 'text-foreground',
                notStarted && 'text-muted-foreground/60'
              )}
            >
              {isDone ? step.doneLabel : step.activeLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}
