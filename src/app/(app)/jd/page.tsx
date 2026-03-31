'use client';

/**
 * /jd route - Job Description input and tailoring trigger page.
 *
 * Flow:
 * 1. User pastes JD text and fills label -> clicks "Save & Analyze"
 * 2. Keywords appear as editable tags below the form
 * 3. Intensity selector appears below keywords
 * 4. "Start Tailoring" button navigates to editor with state set
 *
 * Also shows previously saved JDs for re-use.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Sparkles, FileText } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { JDInputForm } from '@/components/jd/jd-input-form';
import { KeywordTagEditor } from '@/components/jd/keyword-tag-editor';
import { IntensitySelector } from '@/components/jd/intensity-selector';
import { DeepAnalysisToggle } from '@/components/jd/deep-analysis-toggle';
import { SavedJDList } from '@/components/jd/saved-jd-list';
import { CoverLetterDialog } from '@/components/jd/cover-letter-dialog';
import { CoverLetterPreview } from '@/components/jd/cover-letter-preview';
import { useLoadJds, useDeleteJd } from '@/hooks/use-jd-api';
import type { JobDescription, IntensityLevel } from '@/types/job-description';
import type { CoverLetterResult } from '@/lib/ai/cover-letter-service';

export default function JDPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { jds, isLoading, refresh } = useLoadJds();
  const { deleteJd, isDeleting } = useDeleteJd();

  // Current JD state (set after save & analyze or loading a saved JD)
  const [currentJd, setCurrentJd] = useState<JobDescription | null>(null);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<IntensityLevel>('keyword');
  const [deepAnalysis, setDeepAnalysis] = useState(false);

  // Cover letter state
  const [showCoverLetterDialog, setShowCoverLetterDialog] = useState(false);
  const [coverLetterResult, setCoverLetterResult] = useState<CoverLetterResult | null>(null);
  const [clCompanyName, setClCompanyName] = useState('');
  const [clRecipientName, setClRecipientName] = useState('Hiring Manager');
  const [clUserPhone, setClUserPhone] = useState('');
  const [clUserLinkedin, setClUserLinkedin] = useState('');

  // Form initial values (set when loading a saved JD)
  const [formKey, setFormKey] = useState(0);
  const [formInitial, setFormInitial] = useState<{
    label: string;
    content: string;
    companyName?: string;
    roleTitle?: string;
    url?: string;
  } | undefined>(undefined);

  // When a JD is created/analyzed, populate the keywords and current JD
  const handleJdCreated = useCallback(
    (jd: JobDescription) => {
      console.log('[jd-page] JD created:', jd.id, 'analysis:', !!jd.analysis, 'keywords:', jd.keywords?.length ?? 0);
      setCurrentJd(jd);
      // Use keywords from analysis or JD keywords field
      const extractedKeywords = jd.keywords ?? jd.analysis?.keywords ?? [];
      setKeywords(extractedKeywords);
      // Refresh saved JD list
      refresh();
      // Scroll to keywords section after a brief render delay
      setTimeout(() => {
        document.getElementById('keywords-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    },
    [refresh]
  );

  // Load a saved JD — fetch fresh from API to get latest keyword edits
  const handleLoadJd = useCallback(async (jd: JobDescription) => {
    try {
      const res = await fetch(`/api/jd/${jd.id}`);
      const freshJd: JobDescription = res.ok ? await res.json() : jd;

      setCurrentJd(freshJd);
      const extractedKeywords = freshJd.keywords ?? freshJd.analysis?.keywords ?? [];
      setKeywords(extractedKeywords);
      setFormInitial({
        label: freshJd.label,
        content: freshJd.content,
        companyName: freshJd.companyName ?? undefined,
        roleTitle: freshJd.roleTitle ?? undefined,
        url: freshJd.url ?? undefined,
      });
      setFormKey((k) => k + 1);

      // Scroll to keywords if they exist
      setTimeout(() => {
        document.getElementById('keywords-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      // Fallback to cached data
      setCurrentJd(jd);
      setKeywords(jd.keywords ?? jd.analysis?.keywords ?? []);
      setFormInitial({
        label: jd.label,
        content: jd.content,
        companyName: jd.companyName ?? undefined,
        roleTitle: jd.roleTitle ?? undefined,
        url: jd.url ?? undefined,
      });
      setFormKey((k) => k + 1);
    }
  }, []);

  // Delete (archive) a saved JD
  const handleDeleteJd = useCallback(
    async (id: string) => {
      const success = await deleteJd(id);
      if (success) {
        refresh();
        // If the deleted JD is the current one, clear state
        if (currentJd?.id === id) {
          setCurrentJd(null);
          setKeywords([]);
        }
      }
    },
    [deleteJd, refresh, currentJd]
  );

  // Handle keyword changes from the tag editor — persist to DB
  const saveKeywordsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleKeywordsChange = useCallback((newKeywords: string[]) => {
    setKeywords(newKeywords);

    // Debounce-save to the database (500ms after last change)
    if (saveKeywordsTimer.current) clearTimeout(saveKeywordsTimer.current);
    if (currentJd) {
      saveKeywordsTimer.current = setTimeout(async () => {
        try {
          await fetch(`/api/jd/${currentJd.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keywords: newKeywords }),
          });
          console.log('[jd-page] Keywords saved to DB');
        } catch (err) {
          console.error('[jd-page] Failed to save keywords:', err);
        }
      }, 500);
    }
  }, [currentJd]);

  // Start tailoring: set state and navigate to editor with the most recent resume
  const handleStartTailoring = useCallback(async () => {
    if (!currentJd) return;

    // Store JD tailoring state in sessionStorage for the editor to pick up.
    const tailoringState = {
      jdId: currentJd.id,
      jdLabel: currentJd.label,
      jdContent: currentJd.content,
      keywords,
      intensity,
      analysis: currentJd.analysis,
      deepAnalysis,
      companyName: currentJd.companyName ?? '',
      roleTitle: currentJd.roleTitle ?? '',
    };
    sessionStorage.setItem(
      'pendingTailoring',
      JSON.stringify(tailoringState)
    );

    // Navigate to the most recently edited resume, or /resumes if none exist
    try {
      const res = await fetch('/api/resumes');
      if (res.ok) {
        const resumes = await res.json();
        if (resumes.length > 0) {
          router.push(`/editor/${resumes[0].id}`);
          return;
        }
      }
    } catch {
      // Fall through to /resumes
    }
    router.push('/resumes');
  }, [currentJd, keywords, intensity, deepAnalysis, router]);

  const isReadyToTailor = currentJd !== null && currentJd.analysis !== null;

  // Filter out archived JDs from the saved list
  const activeJds = jds.filter((jd) => !jd.archived);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-border bg-card">
        <div className="flex items-center gap-3 px-4 py-3">
          <h1 className="text-xl font-bold text-foreground">
            Job Description
          </h1>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left column: Form + keyword editor + intensity selector */}
          <div className="space-y-6 lg:col-span-2">
            {/* JD Input Form */}
            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                Paste Job Description
              </h2>
              <JDInputForm
                key={formKey}
                onCreated={handleJdCreated}
                initialValues={formInitial}
              />
            </section>

            {/* Keywords (shown after analysis) */}
            {currentJd && keywords.length > 0 && (
              <section id="keywords-section">
                <h2 className="mb-3 text-lg font-semibold text-foreground">
                  Extracted Keywords
                </h2>
                <p className="mb-2 text-xs text-muted-foreground">
                  Review and edit the keywords extracted from the job description. Add missing keywords or remove irrelevant ones.
                </p>
                <KeywordTagEditor
                  keywords={keywords}
                  onKeywordsChange={handleKeywordsChange}
                />
              </section>
            )}

            {/* Deep Analysis Toggle (shown after analysis) */}
            {currentJd && currentJd.analysis && (
              <section>
                <DeepAnalysisToggle
                  enabled={deepAnalysis}
                  onChange={setDeepAnalysis}
                />
              </section>
            )}

            {/* Intensity Selector (shown after analysis) */}
            {currentJd && currentJd.analysis && (
              <section>
                <h2 className="mb-3 text-lg font-semibold text-foreground">
                  Tailoring Intensity
                </h2>
                <p className="mb-2 text-xs text-muted-foreground">
                  Choose how aggressively to tailor your resume to this job description.
                </p>
                <IntensitySelector
                  selected={intensity}
                  onSelect={setIntensity}
                />
              </section>
            )}

            {/* Action Buttons */}
            {isReadyToTailor && (
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  size="lg"
                  className="gap-2"
                  onClick={() => setShowCoverLetterDialog(true)}
                  data-testid="generate-cover-letter-btn"
                >
                  <FileText className="h-4 w-4" />
                  Generate Cover Letter
                </Button>
                <Button
                  onClick={handleStartTailoring}
                  size="lg"
                  className="gap-2"
                  data-testid="start-tailoring-btn"
                >
                  <Sparkles className="h-4 w-4" />
                  Start Tailoring
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Right column: Saved JDs */}
          <div>
            <h2 className="mb-3 text-lg font-semibold text-foreground">
              Saved Descriptions
            </h2>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : (
              <SavedJDList
                jds={activeJds}
                onLoad={handleLoadJd}
                onDelete={handleDeleteJd}
                isDeleting={isDeleting}
              />
            )}
          </div>
        </div>
        </div>
      </main>

      {/* Cover Letter Dialog */}
      {currentJd && (
        <CoverLetterDialog
          open={showCoverLetterDialog}
          onOpenChange={setShowCoverLetterDialog}
          jd={currentJd}
          onGenerated={(result, meta) => {
            setCoverLetterResult(result);
            // Track the values used during generation for preview rebuild
            setClCompanyName(meta.companyName);
            setClRecipientName(meta.recipientName);
            setClUserPhone(meta.userPhone);
            setClUserLinkedin(meta.userLinkedin);
          }}
        />
      )}

      {/* Cover Letter Preview (full-screen overlay) */}
      {coverLetterResult && (
        <CoverLetterPreview
          result={coverLetterResult}
          userName={session?.user?.name ?? 'Applicant'}
          userEmail={session?.user?.email ?? ''}
          userPhone={clUserPhone}
          userLinkedin={clUserLinkedin}
          companyName={clCompanyName || currentJd?.companyName || ''}
          recipientName={clRecipientName}
          onClose={() => setCoverLetterResult(null)}
        />
      )}
    </div>
  );
}
