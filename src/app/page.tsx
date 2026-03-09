'use client';

/**
 * Main page: ResumeForge
 *
 * Split-pane editor layout with header toolbar.
 * EditorLayout renders the form on the left and preview on the right.
 * Download handler and reset remain in the header bar.
 */

import { useState } from 'react';
import { useResumeStore } from '@/lib/store/resume-store';
import { EditorLayout } from '@/components/editor/editor-layout';

export default function Home() {
  const document = useResumeStore((s) => s.document);
  const resetToSample = useResumeStore((s) => s.resetToSample);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    </div>
  );
}
