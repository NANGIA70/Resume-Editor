'use client';

/**
 * PostTailorPrompt component
 *
 * Shown after tailoring completes (all suggestions applied or skipped).
 * Offers two actions:
 * 1. "Generate Cover Letter" -- opens the CL dialog pre-filled with the child resume
 * 2. "Track this application" -- creates an application auto-linked to child resume + JD
 *
 * Uses the tailoring store's childResumeId and currentJd to wire everything together.
 * Smart gap disclosure: the cover letter prompt uses the TAILORED child resume,
 * so gaps reflect post-tailoring state only.
 */

import { useState, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { FileText, Briefcase, X, Loader2 } from 'lucide-react';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { Button } from '@/components/ui/button';
import { CreateApplicationDialog } from '@/components/applications/create-application-dialog';
import { CoverLetterDialog } from '@/components/jd/cover-letter-dialog';
import { CoverLetterPreview } from '@/components/jd/cover-letter-preview';
import type { CoverLetterResult } from '@/lib/ai/cover-letter-service';
import type { JobDescription } from '@/types/job-description';

interface PostTailorPromptProps {
  resumeId: string;
}

export function PostTailorPrompt({ resumeId }: PostTailorPromptProps) {
  const { data: session } = useSession();
  const suggestions = useTailoringStore((s) => s.suggestions);
  const suggestionDecisions = useTailoringStore((s) => s.suggestionDecisions);
  const isTailoring = useTailoringStore((s) => s.isTailoring);
  const currentJd = useTailoringStore((s) => s.currentJd);
  const childResumeId = useTailoringStore((s) => s.childResumeId);
  const matchScore = useTailoringStore((s) => s.matchScore);

  const [dismissed, setDismissed] = useState(false);
  const [clDialogOpen, setClDialogOpen] = useState(false);
  const [appDialogOpen, setAppDialogOpen] = useState(false);

  // Cover letter preview state
  const [clResult, setClResult] = useState<CoverLetterResult | null>(null);
  const [clMeta, setClMeta] = useState<{
    companyName: string;
    recipientName: string;
    userPhone: string;
    userLinkedin: string;
  } | null>(null);

  // Check if all suggestions have been decided (no pending left)
  const allDecided =
    suggestions.length > 0 &&
    !isTailoring &&
    Object.values(suggestionDecisions).every((d) => d !== 'pending');

  const handleCLGenerated = useCallback(
    (
      result: CoverLetterResult,
      meta: { companyName: string; recipientName: string; userPhone: string; userLinkedin: string },
    ) => {
      setClResult(result);
      setClMeta(meta);
    },
    [],
  );

  // Don't show if: still tailoring, no suggestions, not all decided, or dismissed
  if (!allDecided || dismissed || !currentJd) return null;

  // Use child resume ID (from clone-on-tailor) or fallback to current resume
  const effectiveResumeId = childResumeId ?? resumeId;

  // Build a JD object for the CL dialog
  const jdForDialog: JobDescription = {
    id: currentJd.id,
    label: currentJd.label ?? '',
    content: currentJd.content,
    keywords: currentJd.keywords ?? null,
    analysis: currentJd.analysis ?? null,
    companyName: currentJd.companyName ?? null,
    roleTitle: currentJd.roleTitle ?? null,
    url: null,
    createdAt: currentJd.createdAt ?? '',
    updatedAt: currentJd.updatedAt ?? '',
    archived: false,
  };

  return (
    <>
      <div className="animate-in slide-in-from-bottom-2 fade-in border-t bg-card px-4 py-3 duration-300">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <FileText className="h-4 w-4 text-green-700 dark:text-green-400" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground">
              Resume tailored successfully!
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Generate a matching cover letter or track this application.
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => setClDialogOpen(true)}
                className="gap-1.5"
              >
                <FileText className="h-3.5 w-3.5" />
                Generate Cover Letter
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAppDialogOpen(true)}
                className="gap-1.5"
              >
                <Briefcase className="h-3.5 w-3.5" />
                Track Application
              </Button>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss"
            className="shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Cover Letter Dialog -- pre-selects the child (tailored) resume */}
      <CoverLetterDialog
        open={clDialogOpen}
        onOpenChange={setClDialogOpen}
        jd={jdForDialog}
        onGenerated={handleCLGenerated}
        preSelectedResumeId={effectiveResumeId}
      />

      {/* Cover Letter Preview (after generation) */}
      {clResult && clMeta && (
        <CoverLetterPreview
          result={clResult}
          userName={session?.user?.name ?? 'Applicant'}
          userEmail={session?.user?.email ?? ''}
          userPhone={clMeta.userPhone}
          userLinkedin={clMeta.userLinkedin}
          companyName={clMeta.companyName}
          recipientName={clMeta.recipientName}
          onClose={() => setClResult(null)}
        />
      )}

      {/* Create Application Dialog -- auto-links child resume + JD */}
      <CreateApplicationDialog
        open={appDialogOpen}
        onOpenChange={setAppDialogOpen}
        defaultStatus="applied"
        prefill={{
          companyName: currentJd.companyName ?? undefined,
          roleTitle: currentJd.roleTitle ?? undefined,
          resumeId: effectiveResumeId,
          jdId: currentJd.id ?? undefined,
          matchScore: matchScore?.overall ?? undefined,
        }}
      />
    </>
  );
}
