'use client';

/**
 * ResumeDropzone component
 *
 * Drag-and-drop file upload for PDF resume files using react-dropzone.
 * Handles file validation (PDF only, max 10MB), uploads to /api/parse,
 * shows multi-step progress, and feeds parsed result into the store
 * for review.
 */

import { useState, useCallback } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Upload, RotateCcw } from 'lucide-react';
import { useResumeStore } from '@/lib/store/resume-store';
import { ParseProgress, type ParseStep } from './parse-progress';
import { Button } from '@/components/ui/button';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const DEFAULT_ACCEPT: Record<string, string[]> = { 'application/pdf': ['.pdf'] };

/** Accept map including all supported resume file types */
export const ALL_ACCEPT: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'application/x-tex': ['.tex'],
  'text/x-tex': ['.tex'],
  'text/plain': ['.tex'],
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};

/** Build a human-readable "Supports:" label from the accept map */
function buildSupportsLabel(accept: Record<string, string[]>): string {
  const extensions = new Set<string>();
  for (const exts of Object.values(accept)) {
    for (const ext of exts) extensions.add(ext);
  }
  const labels: string[] = [];
  if (extensions.has('.pdf')) labels.push('PDF');
  if (extensions.has('.tex')) labels.push('LaTeX (.tex)');
  if (extensions.has('.zip')) labels.push('ZIP');
  if (extensions.has('.docx')) labels.push('Word (.docx)');
  return labels.length > 0 ? labels.join(', ') + ' (max 10MB)' : 'max 10MB';
}

interface ResumeDropzoneProps {
  onComplete?: () => void;
  accept?: Record<string, string[]>;
}

export function ResumeDropzone({ onComplete, accept }: ResumeDropzoneProps) {
  const effectiveAccept = accept ?? DEFAULT_ACCEPT;
  const startReview = useResumeStore((s) => s.startReview);

  const [parseStep, setParseStep] = useState<ParseStep | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [currentFileType, setCurrentFileType] = useState<'pdf' | 'tex' | 'zip'>('pdf');

  const isParsing = parseStep !== null && parseStep !== 'complete' && parseStep !== 'error';

  const handleDrop = useCallback(
    async (acceptedFiles: File[], rejections: FileRejection[]) => {
      setFileError(null);
      setError(null);

      // Handle file rejections
      if (rejections.length > 0) {
        const rejection = rejections[0];
        const errorCode = rejection.errors[0]?.code;
        if (errorCode === 'file-too-large') {
          setFileError('File is too large. Maximum size is 10MB.');
        } else if (errorCode === 'file-invalid-type') {
          const supportedLabel = buildSupportsLabel(effectiveAccept);
          setFileError(`Invalid file type. Supported: ${supportedLabel}`);
        } else {
          setFileError(rejection.errors[0]?.message || 'Invalid file.');
        }
        return;
      }

      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];

      // Detect file type for progress labels
      const ext = file.name.toLowerCase().split('.').pop();
      setCurrentFileType(ext === 'tex' ? 'tex' : ext === 'zip' ? 'zip' : 'pdf');

      try {
        // Step 1: Uploading
        setParseStep('uploading');

        const formData = new FormData();
        formData.append('file', file);

        // Step 2: Extracting (simulate slight delay for UX)
        setParseStep('extracting');

        const response = await fetch('/api/parse', {
          method: 'POST',
          body: formData,
        });

        // Step 3: Analyzing
        setParseStep('analyzing');

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          const message =
            data?.error || `Parse failed with status ${response.status}`;
          setParseStep('error');
          setError(message);
          return;
        }

        // Step 4: Building
        setParseStep('building');

        const parsedDocument = await response.json();

        // Complete
        setParseStep('complete');
        startReview(parsedDocument);
        onComplete?.();
      } catch (err) {
        setParseStep('error');
        setError(
          err instanceof Error ? err.message : 'An unexpected error occurred'
        );
      }
    },
    [startReview, onComplete]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleDrop,
    accept: effectiveAccept,
    maxSize: MAX_FILE_SIZE,
    multiple: false,
    disabled: isParsing,
  });

  const handleRetry = () => {
    setParseStep(null);
    setError(null);
    setFileError(null);
  };

  // Show progress view when parsing
  if (parseStep && parseStep !== 'complete') {
    return (
      <div
        className="rounded-xl border border-border bg-card p-6"
        data-testid="resume-dropzone"
      >
        <ParseProgress step={parseStep} error={error ?? undefined} fileType={currentFileType} />
        {parseStep === 'error' && (
          <div className="mt-4 flex justify-center">
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Try Again
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-testid="resume-dropzone">
      <div
        {...getRootProps()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragActive
            ? 'border-primary bg-primary/10'
            : fileError
              ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20'
              : 'border-border bg-background hover:border-border hover:bg-muted'
        }`}
      >
        <input {...getInputProps()} data-testid="dropzone-input" />

        <div className="flex flex-col items-center gap-3">
          <div
            className={`rounded-full p-3 ${
              isDragActive ? 'bg-primary/15' : 'bg-muted'
            }`}
          >
            <Upload
              className={`h-6 w-6 ${
                isDragActive ? 'text-primary' : 'text-muted-foreground'
              }`}
            />
          </div>

          {isDragActive ? (
            <p className="text-sm font-medium text-primary">
              Drop to upload
            </p>
          ) : (
            <>
              <p className="text-sm font-medium text-foreground">
                Drag and drop your resume here or click to browse
              </p>
              <p className="text-xs text-muted-foreground" data-testid="supports-label">
                Supports: {buildSupportsLabel(effectiveAccept)}
              </p>
            </>
          )}
        </div>
      </div>

      {/* File rejection error */}
      {fileError && (
        <p
          className="mt-2 text-center text-sm text-destructive"
          data-testid="file-error"
        >
          {fileError}
        </p>
      )}
    </div>
  );
}
