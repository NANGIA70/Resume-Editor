'use client';

/**
 * GettingStarted component
 *
 * Choice-based onboarding screen shown to first-time visitors.
 * Presents 3 options:
 *   1. Upload .tex file -- parses LaTeX into editor, compiles from raw LaTeX
 *   2. Upload LaTeX zip project -- extracts main .tex, same flow
 *   3. Start from templates -- goes to editor with sample resume / template selector
 *
 * Also includes a subtle "Already have a PDF?" link for the legacy upload path.
 * Once a choice is made, onboardingComplete is set and persisted so this screen
 * does not reappear.
 */

import { useState } from 'react';
import { FileCode, FolderArchive, LayoutTemplate } from 'lucide-react';
import { useResumeStore } from '@/lib/store/resume-store';
import { ResumeDropzone } from '@/components/upload/resume-dropzone';
import { OptionCard } from './option-card';

type OnboardingOption = 'tex' | 'zip' | 'templates' | 'pdf' | null;

const TEX_ACCEPT: Record<string, string[]> = {
  'application/x-tex': ['.tex'],
  'text/x-tex': ['.tex'],
  'text/plain': ['.tex'],
};

const ZIP_ACCEPT: Record<string, string[]> = {
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
};

const PDF_ACCEPT: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
};

export function GettingStarted() {
  const setOnboardingComplete = useResumeStore((s) => s.setOnboardingComplete);
  const [selectedOption, setSelectedOption] = useState<OnboardingOption>(null);

  const handleTemplatesClick = () => {
    setOnboardingComplete(true);
  };

  const handleUploadComplete = () => {
    setOnboardingComplete(true);
  };

  const handleOptionClick = (option: OnboardingOption) => {
    // Toggle off if clicking the same option
    setSelectedOption((prev) => (prev === option ? null : option));
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12"
      data-testid="getting-started"
    >
      <div className="w-full max-w-4xl space-y-8">
        {/* Heading */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome to ResumeForge
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            How would you like to get started?
          </p>
        </div>

        {/* Option cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <OptionCard
            testId="option-tex"
            icon={<FileCode className="h-6 w-6" />}
            title="Upload .tex File"
            description="Have a LaTeX resume? Upload your .tex file. We'll parse the structure for editing and compile from your original LaTeX."
            onClick={() => handleOptionClick('tex')}
          />
          <OptionCard
            testId="option-zip"
            icon={<FolderArchive className="h-6 w-6" />}
            title="Upload LaTeX Project"
            description="Have a complete LaTeX project with custom classes or styles? Upload your zip file."
            badge="Advanced"
            badgeVariant="secondary"
            onClick={() => handleOptionClick('zip')}
          />
          <OptionCard
            testId="option-templates"
            icon={<LayoutTemplate className="h-6 w-6" />}
            title="Start from Templates"
            description="Choose from our professional ATS-friendly templates and build your resume from scratch."
            badge="Recommended"
            onClick={handleTemplatesClick}
          />
        </div>

        {/* Dropzone area -- shown when an upload option is selected */}
        {selectedOption === 'tex' && (
          <div className="mx-auto max-w-xl" data-testid="tex-dropzone-area">
            <ResumeDropzone
              accept={TEX_ACCEPT}
              onComplete={handleUploadComplete}
            />
          </div>
        )}

        {selectedOption === 'zip' && (
          <div className="mx-auto max-w-xl" data-testid="zip-dropzone-area">
            <ResumeDropzone
              accept={ZIP_ACCEPT}
              onComplete={handleUploadComplete}
            />
          </div>
        )}

        {selectedOption === 'pdf' && (
          <div className="mx-auto max-w-xl" data-testid="pdf-dropzone-area">
            <ResumeDropzone
              accept={PDF_ACCEPT}
              onComplete={handleUploadComplete}
            />
          </div>
        )}

        {/* PDF link */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => handleOptionClick('pdf')}
            className="text-sm text-muted-foreground/70 underline underline-offset-2 transition-colors hover:text-foreground"
            data-testid="pdf-link"
          >
            Already have a PDF resume?
          </button>
        </div>
      </div>
    </div>
  );
}
