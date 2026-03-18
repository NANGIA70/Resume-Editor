'use client';

/**
 * Main page: ResumeForge
 *
 * First-time visitors see a choice-based onboarding screen.
 * After completing onboarding, the split-pane editor layout is shown.
 * The "Upload Resume" button in the header supports importing additional
 * resumes at any time.
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Upload, BookOpen, FileText } from 'lucide-react';
import { useResumeStore } from '@/lib/store/resume-store';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { EditorLayout } from '@/components/editor/editor-layout';
import { ResumeDropzone } from '@/components/upload/resume-dropzone';
import { GettingStarted } from '@/components/onboarding/getting-started';
import { BankSeedDialog } from '@/components/bank/bank-seed-dialog';

export default function Home() {
  const document = useResumeStore((s) => s.document);
  const resetToSample = useResumeStore((s) => s.resetToSample);
  const onboardingComplete = useResumeStore((s) => s.onboardingComplete);
  const setOnboardingComplete = useResumeStore((s) => s.setOnboardingComplete);
  const showSeedDialog = useResumeStore((s) => s.showSeedDialog);
  const setShowSeedDialog = useResumeStore((s) => s.setShowSeedDialog);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Pick up pending tailoring from sessionStorage (set by /jd page)
  // Runs on every mount/update — sessionStorage.removeItem ensures it only fires once per navigation
  useEffect(() => {
    const pending = sessionStorage.getItem('pendingTailoring');
    if (!pending) return;

    // Remove immediately to prevent re-triggering on re-renders
    sessionStorage.removeItem('pendingTailoring');

    const state = JSON.parse(pending);
    console.log('[page] Pending tailoring detected:', state.jdLabel, state.intensity);

    const tailoringStore = useTailoringStore.getState();
    tailoringStore.setCurrentJd({
      id: state.jdId,
      label: state.jdLabel,
      content: state.jdContent,
      keywords: state.keywords,
      analysis: state.analysis,
      companyName: null,
      roleTitle: null,
      url: null,
      createdAt: '',
      updatedAt: '',
      archived: false,
    });
    tailoringStore.setJdKeywords(state.keywords);
    if (state.analysis) tailoringStore.setJdAnalysis(state.analysis);
    tailoringStore.setIntensity(state.intensity);

    // Trigger the tailoring API call
    tailoringStore.setIsTailoring(true);
    tailoringStore.setTailoringError(null);

    const resumeDoc = useResumeStore.getState().document;

    // Capture original rawLatex before tailoring for LaTeX diff view
    const docWithLatex = resumeDoc as unknown as Record<string, unknown>;
    if (typeof docWithLatex.rawLatex === 'string') {
      tailoringStore.setOriginalRawLatex(docWithLatex.rawLatex);
    }

    fetch('/api/tailor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        document: resumeDoc,
        jdContent: state.jdContent,
        jdAnalysis: state.analysis,
        intensity: state.intensity,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || `Tailoring failed (${res.status})`);
        }
        return res.json();
      })
      .then((result) => {
        console.log('[page] Tailoring API response received');
        console.log('[page] result keys:', Object.keys(result));
        console.log('[page] suggestions count:', result.suggestions?.length);
        console.log('[page] swapSuggestions count:', result.swapSuggestions?.length);
        console.log('[page] matchScore:', JSON.stringify(result.matchScore)?.slice(0, 200));
        console.log('[page] warnings:', result.warnings);

        const emptyCategory = { score: 0, matched: 0, total: 0, details: [] };
        const defaultMatchScore = {
          overall: 0,
          breakdown: {
            hardSkills: emptyCategory,
            softSkills: emptyCategory,
            keywords: emptyCategory,
            structure: emptyCategory,
          },
        };

        const tailoringResult = {
          suggestions: result.suggestions || [],
          swapSuggestions: result.swapSuggestions || [],
          matchScore: result.matchScore || defaultMatchScore,
          warnings: result.warnings || [],
        };

        console.log('[page] Calling setTailoringResult with', tailoringResult.suggestions.length, 'suggestions');
        tailoringStore.setTailoringResult(tailoringResult);
        tailoringStore.setIsTailoring(false);

        // Verify store was updated
        const storeState = useTailoringStore.getState();
        console.log('[page] Store state after setTailoringResult:');
        console.log('[page]   suggestions:', storeState.suggestions.length);
        console.log('[page]   matchScore:', storeState.matchScore?.overall);
        console.log('[page]   decisions:', Object.keys(storeState.suggestionDecisions).length);
        console.log('[page]   jdAnalysis:', !!storeState.jdAnalysis);
      })
      .catch((err) => {
        console.error('[page] Tailoring failed:', err);
        tailoringStore.setTailoringError(err.message || 'Tailoring failed');
        tailoringStore.setIsTailoring(false);
      });
  }, []);

  async function handleDownload() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        const firstName = document.metadata.firstName || 'Resume';
        const lastName = document.metadata.lastName || '';
        a.href = url;
        a.download = `${firstName}_${lastName}_Resume.pdf`.replace(
          /\s+/g,
          '_'
        );
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to generate PDF');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred'
      );
    } finally {
      setLoading(false);
    }
  }

  // Show onboarding for first-time visitors
  if (!onboardingComplete) {
    return <GettingStarted />;
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold text-foreground">Resume Editor</h1>
          <div className="flex items-center gap-3">
            {error && (
              <span className="text-xs text-red-600 dark:text-red-400">{error}</span>
            )}
            <Link
              href="/jd"
              className="flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-4 py-2 text-sm font-medium text-brand-text hover:bg-brand/15 transition-colors"
              data-testid="tailor-resume-link"
            >
              <FileText className="h-4 w-4" />
              Tailor Resume
            </Link>
            <Link
              href="/bank"
              className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
              data-testid="experience-bank-link"
            >
              <BookOpen className="h-4 w-4" />
              Experience Bank
            </Link>
            <button
              type="button"
              onClick={() => setOnboardingComplete(false)}
              className="flex items-center gap-1.5 rounded-lg border-2 border-dashed border-muted-foreground/40 bg-background px-4 py-2 text-sm font-medium text-foreground hover:border-brand/60 hover:bg-brand/10 hover:text-brand-text transition-colors"
              data-testid="import-resume-btn"
              title="Switch resume or import a new one (.tex, .zip, or PDF)"
            >
              <Upload className="h-4 w-4" />
              Switch / Import Resume
            </button>
            <button
              type="button"
              onClick={resetToSample}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              Reset to Sample
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={loading}
              className="rounded-lg bg-brand px-6 py-2 text-sm font-medium text-brand-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            >
              {loading ? 'Generating...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </header>

      {/* Split-pane editor */}
      <EditorLayout />

      {/* Bank seed dialog - shown after accepting a parsed resume */}
      <BankSeedDialog
        document={document}
        open={showSeedDialog}
        onClose={() => setShowSeedDialog(false)}
      />
    </div>
  );
}
