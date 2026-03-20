'use client';

/**
 * DeepAnalysisStepper - Progress indicator showing the 6-step pipeline.
 *
 * Steps:
 * 1. Recruiter screening (Sonnet)
 * 2. Hiring Manager evaluating (Sonnet)
 * 3. Domain Expert assessing (Sonnet)
 * 4. ATS analyzing keywords (Sonnet)
 * 5. Judge resolving & generating (Opus) -- pauses for gap review between 4 and 5
 * 6. Finalizing suggestions
 *
 * Steps 1-4 run in parallel. Between 4 and 5, the gap report is shown.
 * Step 5 is the big Opus call. Step 6 is suggestion processing.
 */

import { Loader2, CheckCircle2, Circle, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DeepAnalysisProgress } from '@/lib/store/tailoring-store';

export interface DeepAnalysisStepperProps {
  /** Progress state for each pipeline step */
  progress: DeepAnalysisProgress;
  /** Whether we are paused waiting for gap review (between steps 4 and 5) */
  isWaitingForGapReview?: boolean;
}

interface StepConfig {
  key: keyof DeepAnalysisProgress;
  activeLabel: string;
  doneLabel: string;
}

const steps: StepConfig[] = [
  { key: 'recruiter', activeLabel: 'Recruiter screening...', doneLabel: 'Recruiter complete' },
  { key: 'hiringManager', activeLabel: 'Hiring Manager evaluating...', doneLabel: 'Hiring Manager complete' },
  { key: 'domainExpert', activeLabel: 'Domain Expert assessing...', doneLabel: 'Domain Expert complete' },
  { key: 'ats', activeLabel: 'ATS analyzing keywords...', doneLabel: 'ATS complete' },
  { key: 'judge', activeLabel: 'Judge resolving & generating...', doneLabel: 'Judge complete' },
  { key: 'finalizing', activeLabel: 'Finalizing suggestions...', doneLabel: 'Suggestions ready' },
];

export function DeepAnalysisStepper({
  progress,
  isWaitingForGapReview = false,
}: DeepAnalysisStepperProps) {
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
        const isPersonaStep = index < 4;
        const isJudgeStep = index === 4;
        const isFinalizingStep = index === 5;

        let isActive = false;
        let isPaused = false;
        let notStarted = false;

        if (isPersonaStep) {
          // Persona steps are active from the start until done
          isActive = !isDone;
        } else if (isJudgeStep) {
          if (allPersonasDone && isWaitingForGapReview) {
            // Between personas and judge: show paused state
            isPaused = true;
          } else if (allPersonasDone && progress.gapReview && !isDone) {
            // Gap review done, judge is running
            isActive = true;
          } else {
            notStarted = !isDone;
          }
        } else if (isFinalizingStep) {
          if (progress.judge && !isDone) {
            isActive = true;
          } else {
            notStarted = !isDone;
          }
        }

        return (
          <div
            key={step.key}
            className="flex items-center gap-2"
            data-testid={`step-${step.key}`}
          >
            {/* Icon */}
            {isDone ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
            ) : isPaused ? (
              <Pause className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
            ) : isActive ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-muted-foreground/40" />
            )}

            {/* Label */}
            <span
              className={cn(
                'text-sm',
                isDone && 'text-foreground',
                isPaused && 'text-amber-600 dark:text-amber-400',
                isActive && 'text-foreground',
                notStarted && !isPaused && 'text-muted-foreground/60'
              )}
            >
              {isDone
                ? step.doneLabel
                : isPaused
                  ? 'Waiting for gap review...'
                  : step.activeLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}
