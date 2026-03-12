'use client';

/**
 * Main page: ResumeForge
 *
 * First-time visitors see a choice-based onboarding screen.
 * After completing onboarding, the split-pane editor layout is shown.
 * The "Upload Resume" button in the header supports importing additional
 * resumes at any time.
 */

import { useState, useEffect, useRef } from 'react';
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
  const tailoringTriggered = useRef(false);

  // Pick up pending tailoring from sessionStorage (set by /jd page)
  useEffect(() => {
    if (tailoringTriggered.current) return;
    const pending = sessionStorage.getItem('pendingTailoring');
    if (!pending) return;

    tailoringTriggered.current = true;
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

    fetch('/api/tailor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        document: resumeDoc,
        jdContent: state.jdContent,
        keywords: state.keywords,
        intensity: state.intensity,
        analysis: state.analysis,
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
        console.log('[page] Tailoring complete:', result.suggestions?.length, 'suggestions');
        tailoringStore.setTailoringResult({
          suggestions: result.suggestions || [],
          swapSuggestions: result.swapSuggestions || [],
          matchScore: result.matchScore || { score: 0, hardSkills: { score: 0, matched: [], missing: [] }, softSkills: { score: 0, matched: [], missing: [] }, keywords: { score: 0, matched: [], missing: [] }, structure: { score: 0, details: [] } },
          warnings: result.warnings || [],
        });
        tailoringStore.setIsTailoring(false);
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
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold text-gray-900">ResumeForge</h1>
          <div className="flex items-center gap-3">
            {error && (
              <span className="text-xs text-red-600">{error}</span>
            )}
            <Link
              href="/jd"
              className="flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors"
              data-testid="tailor-resume-link"
            >
              <FileText className="h-4 w-4" />
              Tailor Resume
            </Link>
            <Link
              href="/bank"
              className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              data-testid="experience-bank-link"
            >
              <BookOpen className="h-4 w-4" />
              Experience Bank
            </Link>
            <button
              type="button"
              onClick={() => setOnboardingComplete(false)}
              className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              data-testid="import-resume-btn"
            >
              <Upload className="h-4 w-4" />
              Import Resume
            </button>
            <button
              type="button"
              onClick={resetToSample}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Reset to Sample
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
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
