'use client';

/**
 * NewResumeDialog component
 *
 * Modal for creating a new resume with three options:
 * 1. Upload file (PDF/LaTeX/zip/DOCX)
 * 2. Start from template (pick a template)
 * 3. Start blank (empty resume document)
 *
 * After creation, navigates to /editor/[newResumeId].
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, LayoutTemplate, FileText } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ResumeDropzone, ALL_ACCEPT } from '@/components/upload/resume-dropzone';
import { useResumeStore } from '@/lib/store/resume-store';
import { templates } from '@/lib/latex/templates/index';
import { sampleResume } from '@/lib/resume/fixtures';
import type { ResumeRow } from '@/lib/db/resume-repository';

type CreationStep = 'choose' | 'upload' | 'template';

interface NewResumeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (resume: ResumeRow) => void;
}

export function NewResumeDialog({ open, onOpenChange, onCreated }: NewResumeDialogProps) {
  const router = useRouter();
  const [step, setStep] = useState<CreationStep>('choose');
  const [creating, setCreating] = useState(false);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setStep('choose');
    }
    onOpenChange(nextOpen);
  };

  const createResume = async (data: {
    name: string;
    documentJson: string;
    templateId?: string;
  }) => {
    setCreating(true);
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        throw new Error('Failed to create resume');
      }

      const resume: ResumeRow = await res.json();
      onCreated(resume);
      handleClose(false);
      router.push(`/editor/${resume.id}`);
    } catch (err) {
      console.error('Create resume error:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleStartBlank = () => {
    const blankDoc = {
      ...sampleResume,
      id: 'temp',
      metadata: {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        location: '',
        summary: '',
      },
      sections: [],
      templateId: 'classic',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    createResume({
      name: 'Untitled Resume',
      documentJson: JSON.stringify(blankDoc),
      templateId: 'classic',
    });
  };

  const handleTemplateSelect = (templateId: string) => {
    const templateDoc = {
      ...sampleResume,
      id: 'temp',
      templateId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    createResume({
      name: `${templates[templateId]?.name ?? 'Template'} Resume`,
      documentJson: JSON.stringify(templateDoc),
      templateId,
    });
  };

  const handleUploadComplete = () => {
    // The ResumeDropzone pushes parsed data into Zustand store via startReview().
    // Read the parsed document from the store and create a DB record.
    const parsedDoc = useResumeStore.getState().document;
    const firstName = parsedDoc.metadata?.firstName || '';
    const lastName = parsedDoc.metadata?.lastName || '';
    const name = [firstName, lastName].filter(Boolean).join(' ');
    const resumeName = name ? `${name}'s Resume` : 'Uploaded Resume';

    createResume({
      name: resumeName,
      documentJson: JSON.stringify(parsedDoc),
      templateId: parsedDoc.templateId || 'classic',
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">
            Create New Resume
          </DialogTitle>
          <DialogDescription>
            Choose how you want to start your new resume.
          </DialogDescription>
        </DialogHeader>

        {step === 'choose' && (
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => setStep('upload')}
              className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Upload className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Upload file</p>
                <p className="text-xs text-muted-foreground">
                  PDF, LaTeX, Word, or ZIP
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStep('template')}
              className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <LayoutTemplate className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Start from template</p>
                <p className="text-xs text-muted-foreground">
                  Choose a professional ATS-friendly template
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleStartBlank}
              disabled={creating}
              className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm disabled:opacity-50"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {creating ? 'Creating...' : 'Start blank'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Begin with an empty resume
                </p>
              </div>
            </button>
          </div>
        )}

        {step === 'upload' && (
          <div className="space-y-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep('choose')}
              className="mb-1"
            >
              Back
            </Button>
            <ResumeDropzone
              accept={ALL_ACCEPT}
              onComplete={handleUploadComplete}
            />
          </div>
        )}

        {step === 'template' && (
          <div className="space-y-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep('choose')}
              className="mb-1"
            >
              Back
            </Button>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {Object.values(templates).map((tmpl) => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => handleTemplateSelect(tmpl.id)}
                  disabled={creating}
                  className="rounded-lg border-2 border-border bg-card p-4 text-left transition-all hover:border-primary hover:shadow-sm disabled:opacity-50"
                >
                  <h3 className="text-sm font-semibold text-foreground">
                    {tmpl.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {tmpl.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
