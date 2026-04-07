'use client';

/**
 * Dynamic editor page: /editor/[id]
 *
 * Loads a specific resume from the database via GET /api/resumes/[id],
 * populates the Zustand store, and renders the editor with auto-save.
 *
 * Uses React use() to unwrap the Next.js 16 async params promise
 * in a client component (see 08-RESEARCH.md Pitfall 5).
 */

import { use, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, FileText, ArrowLeft } from 'lucide-react';
import { useResumeStore } from '@/lib/store/resume-store';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { useAutoSave } from '@/lib/hooks/use-auto-save';
import { useLatexSync } from '@/lib/hooks/use-latex-sync';
import { useEditorTabsStore } from '@/lib/store/editor-tabs-store';
import { SaveIndicator } from '@/components/editor/save-indicator';
import { LatexSyncIndicator } from '@/components/editor/latex-sync-indicator';
import { EditorTabs } from '@/components/editor/editor-tabs';
import { EditorLayout } from '@/components/editor/editor-layout';
import { ParentBreadcrumb } from '@/components/editor/parent-breadcrumb';
import { PostTailorPrompt } from '@/components/editor/post-tailor-prompt';
import { BankSeedDialog } from '@/components/bank/bank-seed-dialog';

/** Start the tailoring flow (deep analysis or standard) after JD context is set. */
function startTailoringFlow(
  state: Record<string, unknown>,
  tailoringStore: ReturnType<typeof useTailoringStore.getState>,
  resumeDoc: ReturnType<typeof useResumeStore.getState>['document']
) {
  // --- Deep Analysis flow (replaces standard tailoring when ON) ---
  if (state.deepAnalysis) {
    tailoringStore.setDeepAnalysisEnabled(true);
    tailoringStore.setIsRunningDeepAnalysis(true);
    tailoringStore.setIsTailoring(true);
    tailoringStore.setTailoringError(null);
    tailoringStore.resetDeepAnalysisProgress();

    fetch('/api/deep-analysis/gap-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeDocument: resumeDoc,
        jdContent: state.jdContent,
        jdAnalysis: state.analysis,
        bankEntries: [],
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || `Persona analysis failed (${res.status})`);
        }
        return res.json();
      })
      .then((result) => {
        tailoringStore.setDeepAnalysisProgress('recruiter', true);
        tailoringStore.setDeepAnalysisProgress('hiringManager', true);
        tailoringStore.setDeepAnalysisProgress('domainExpert', true);
        tailoringStore.setDeepAnalysisProgress('ats', true);
        tailoringStore.setPersonaReviews(result.reviews);
        tailoringStore.setGapReport(result.gapReport);
      })
      .catch((err) => {
        tailoringStore.setTailoringError(err.message || 'Deep analysis failed');
        tailoringStore.setIsRunningDeepAnalysis(false);
        tailoringStore.setIsTailoring(false);
      });

    return;
  }

  // --- Standard tailoring flow (Deep Analysis OFF) ---
  tailoringStore.setIsTailoring(true);
  tailoringStore.setTailoringError(null);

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

      tailoringStore.setTailoringResult(tailoringResult);
      tailoringStore.setIsTailoring(false);
    })
    .catch((err) => {
      tailoringStore.setTailoringError(err.message || 'Tailoring failed');
      tailoringStore.setIsTailoring(false);
    });
}

export default function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const setDocument = useResumeStore((s) => s.setDocument);
  const document = useResumeStore((s) => s.document);
  const showSeedDialog = useResumeStore((s) => s.showSeedDialog);
  const setShowSeedDialog = useResumeStore((s) => s.setShowSeedDialog);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resumeName, setResumeName] = useState('');
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Parent lineage info (for breadcrumb)
  const [parentResumeId, setParentResumeId] = useState<string | null>(null);
  const [parentName, setParentName] = useState<string | null>(null);

  // Clean up empty child resume on unmount (navigate away without finishing tailoring)
  useEffect(() => {
    return () => {
      const store = useTailoringStore.getState();
      if (store.childResumeId && store.suggestions.length === 0) {
        // Fire-and-forget: delete the empty child
        fetch(`/api/resumes/${store.childResumeId}`, { method: 'DELETE' }).catch(() => {});
        useTailoringStore.setState({ childResumeId: null, childResumeName: null });
      }
    };
  }, []);

  // Hook up auto-save (watches store changes, debounces PUT to API)
  const { status: saveStatus, flush } = useAutoSave(id);

  // Hook up LaTeX sync (detects structural changes, patches rawLatex via Claude)
  const { isSyncing: isLatexSyncing } = useLatexSync(id);

  // Tab management
  const openTab = useEditorTabsStore((s) => s.openTab);
  const closeTab = useEditorTabsStore((s) => s.closeTab);
  const setActiveTab = useEditorTabsStore((s) => s.setActiveTab);
  const updateTabName = useEditorTabsStore((s) => s.updateTabName);

  // Handle tab switch: flush current resume, navigate to new tab
  const handleTabChange = useCallback(
    async (tabId: string) => {
      if (tabId === id) return; // Already on this tab
      await flush(); // Save current resume before switching
      setActiveTab(tabId);
      router.push(`/editor/${tabId}`);
    },
    [id, flush, setActiveTab, router]
  );

  // Handle tab close: flush the closing resume, close tab, navigate
  const handleTabClose = useCallback(
    async (tabId: string) => {
      // If closing the current tab, flush its data first
      if (tabId === id) {
        await flush();
      }
      closeTab(tabId);

      // Navigate to the new active tab, or /resumes if none remain
      const { activeTabId, tabs } = useEditorTabsStore.getState();
      if (activeTabId && tabs.length > 0) {
        if (tabId === id) {
          // We closed our own tab, navigate to the new active
          router.push(`/editor/${activeTabId}`);
        }
        // If we closed a different tab, stay where we are
      } else {
        // No tabs remain, go back to resumes list
        router.push('/resumes');
      }
    },
    [id, flush, closeTab, router]
  );

  // Load resume from API on mount
  useEffect(() => {
    let cancelled = false;

    async function loadResume() {
      try {
        const res = await fetch(`/api/resumes/${id}`);

        if (res.status === 404) {
          if (!cancelled) setError('Resume not found');
          if (!cancelled) setLoading(false);
          return;
        }

        if (res.status === 401) {
          router.push('/auth');
          return;
        }

        if (!res.ok) {
          if (!cancelled) setError('Failed to load resume');
          if (!cancelled) setLoading(false);
          return;
        }

        const resume = await res.json();

        if (!cancelled) {
          setDocument(JSON.parse(resume.documentJson));
          const name = resume.name || 'Untitled Resume';
          setResumeName(name);
          openTab(id, name);

          // Set parent info for breadcrumb
          if (resume.parentResumeId) {
            setParentResumeId(resume.parentResumeId);
            // Fetch parent name
            fetch(`/api/resumes/${resume.parentResumeId}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((parent) => {
                if (parent && !cancelled) {
                  setParentName(parent.name || 'Parent Resume');
                }
              })
              .catch(() => {
                if (!cancelled) setParentName('Parent Resume');
              });
          } else {
            setParentResumeId(null);
            setParentName(null);
          }

          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError('Failed to load resume');
          setLoading(false);
        }
      }
    }

    loadResume();

    return () => {
      cancelled = true;
    };
  }, [id, setDocument, router, openTab]);

  // Pick up pending tailoring from sessionStorage (set by /jd page)
  // Clone-on-tailor: creates a child resume, then navigates to it.
  // The child page picks up pendingTailoringChild and starts tailoring.
  useEffect(() => {
    if (loading) return; // Wait until resume is loaded

    const pending = sessionStorage.getItem('pendingTailoring');
    if (!pending) return;

    sessionStorage.removeItem('pendingTailoring');

    const state = JSON.parse(pending);
    const tailoringStore = useTailoringStore.getState();

    // --- Clone-on-tailor: create child resume, then navigate to it ---
    const companyName = state.companyName || '';
    const roleTitle = state.roleTitle || '';
    // Use the current resume name as root ancestor (if it has no parent, it IS the root)
    const rootAncestorName = resumeName || 'Resume';

    async function runCloneAndTailor() {
      const cloneResult = await tailoringStore.cloneForTailoring(
        id,
        state.jdId,
        companyName,
        roleTitle,
        rootAncestorName
      );

      if (cloneResult) {
        // Open child in new tab and navigate to it
        openTab(cloneResult.childId, cloneResult.childName);
        // Store tailoring state for the child to pick up
        sessionStorage.setItem(
          'pendingTailoringChild',
          JSON.stringify(state)
        );
        router.push(`/editor/${cloneResult.childId}`);
      } else {
        // Clone failed -- fall back to tailoring in place
        console.warn('[editor] Clone failed, tailoring in place');
        tailoringStore.setCurrentJd({
          id: state.jdId,
          label: state.jdLabel,
          content: state.jdContent,
          keywords: state.keywords,
          analysis: state.analysis,
          companyName: state.companyName ?? null,
          roleTitle: state.roleTitle ?? null,
          url: null,
          createdAt: '',
          updatedAt: '',
          archived: false,
        });
        tailoringStore.setJdKeywords(state.keywords);
        if (state.analysis) tailoringStore.setJdAnalysis(state.analysis);
        tailoringStore.setIntensity(state.intensity);
        const resumeDoc = useResumeStore.getState().document;
        const docWithLatex = resumeDoc as unknown as Record<string, unknown>;
        if (typeof docWithLatex.rawLatex === 'string') {
          tailoringStore.setOriginalRawLatex(docWithLatex.rawLatex);
        }
        startTailoringFlow(state, tailoringStore, resumeDoc);
      }
    }

    runCloneAndTailor();
  }, [loading, id, resumeName, openTab, router]);

  // Pick up child tailoring state after clone navigation
  useEffect(() => {
    if (loading) return;

    const childPending = sessionStorage.getItem('pendingTailoringChild');
    if (!childPending) return;

    sessionStorage.removeItem('pendingTailoringChild');

    const state = JSON.parse(childPending);
    const tailoringStore = useTailoringStore.getState();
    tailoringStore.setCurrentJd({
      id: state.jdId,
      label: state.jdLabel,
      content: state.jdContent,
      keywords: state.keywords,
      analysis: state.analysis,
      companyName: state.companyName ?? null,
      roleTitle: state.roleTitle ?? null,
      url: null,
      createdAt: '',
      updatedAt: '',
      archived: false,
    });
    tailoringStore.setJdKeywords(state.keywords);
    if (state.analysis) tailoringStore.setJdAnalysis(state.analysis);
    tailoringStore.setIntensity(state.intensity);

    const resumeDoc = useResumeStore.getState().document;
    const docWithLatex = resumeDoc as unknown as Record<string, unknown>;
    if (typeof docWithLatex.rawLatex === 'string') {
      tailoringStore.setOriginalRawLatex(docWithLatex.rawLatex);
    }

    startTailoringFlow(state, tailoringStore, resumeDoc);
  }, [loading]);

  // Save resume name on blur
  async function handleNameSave(newName: string) {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === resumeName) return;

    setResumeName(trimmed);
    updateTabName(id, trimmed);
    try {
      await fetch(`/api/resumes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
    } catch {
      // Name save failure is not critical; auto-save handles document
    }
  }

  async function handleDownload() {
    setDownloadLoading(true);
    setDownloadError(null);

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
        setDownloadError(data.error || 'Failed to generate PDF');
      }
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'An unexpected error occurred'
      );
    } finally {
      setDownloadLoading(false);
    }
  }

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-background">
        {/* Skeleton header */}
        <header className="flex-shrink-0 border-b border-border bg-card">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="h-7 w-40 animate-pulse rounded bg-muted" />
            <div className="flex items-center gap-3">
              <div className="h-9 w-28 animate-pulse rounded-lg bg-muted" />
              <div className="h-9 w-28 animate-pulse rounded-lg bg-muted" />
              <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
            </div>
          </div>
        </header>
        {/* Skeleton panels */}
        <div className="flex flex-1 min-h-0 gap-2 p-2">
          <div className="flex-1 animate-pulse rounded-lg bg-muted" />
          <div className="flex-1 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-4 bg-background">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-foreground">{error}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The resume may have been deleted or you may not have access.
          </p>
        </div>
        <Link
          href="/resumes"
          className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resumes
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/resumes"
              className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
              title="Back to Resumes"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <input
              type="text"
              value={resumeName}
              onChange={(e) => setResumeName(e.target.value)}
              onBlur={(e) => handleNameSave(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              size={Math.max(10, resumeName.length + 2)}
              className="bg-transparent text-lg font-bold text-foreground border-none outline-none focus:ring-0 w-auto"
              aria-label="Resume name"
            />
            <SaveIndicator status={saveStatus} />
            <LatexSyncIndicator syncing={isLatexSyncing} />
          </div>
          <div className="flex items-center gap-3">
            {downloadError && (
              <span className="text-xs text-destructive">{downloadError}</span>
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
              onClick={handleDownload}
              disabled={downloadLoading}
              className="rounded-lg bg-brand px-6 py-2 text-sm font-medium text-brand-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            >
              {downloadLoading ? 'Generating...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <EditorTabs onTabChange={handleTabChange} onTabClose={handleTabClose} />

      {/* Parent breadcrumb (shown for child/tailored resumes) */}
      <ParentBreadcrumb parentResumeId={parentResumeId} parentName={parentName} />

      {/* Split-pane editor */}
      <EditorLayout />

      {/* Post-tailoring prompt (CL generation + application tracking) */}
      <PostTailorPrompt resumeId={id} />

      {/* Bank seed dialog - shown after accepting a parsed resume */}
      <BankSeedDialog
        document={document}
        open={showSeedDialog}
        onClose={() => setShowSeedDialog(false)}
      />
    </div>
  );
}
