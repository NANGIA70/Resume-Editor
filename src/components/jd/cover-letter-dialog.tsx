'use client';

/**
 * Cover Letter Generation Dialog
 *
 * Triggered by "Generate Cover Letter" button on the JD page.
 * Allows the user to:
 * 1. Select format (Table or Prose)
 * 2. Enter company name, recipient name, phone, LinkedIn
 * 3. Select which resume to use
 * 4. Generate a cover letter via Claude
 *
 * The API returns structured content (not raw LaTeX) that populates the editor.
 */

import { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { JobDescription } from '@/types/job-description';
import type { CoverLetterResult } from '@/lib/ai/cover-letter-service';

interface ResumeOption {
  id: string;
  name: string;
  updatedAt: string;
}

interface CoverLetterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jd: JobDescription;
  onGenerated: (
    result: CoverLetterResult,
    meta: { companyName: string; recipientName: string; userPhone: string; userLinkedin: string },
  ) => void;
  /** Pre-select a specific resume (e.g., the tailored child resume) */
  preSelectedResumeId?: string;
}

export function CoverLetterDialog({
  open,
  onOpenChange,
  jd,
  onGenerated,
  preSelectedResumeId,
}: CoverLetterDialogProps) {
  const { data: session } = useSession();

  // Form state
  const [format, setFormat] = useState<'table' | 'prose'>('table');
  const [companyName, setCompanyName] = useState(jd.companyName ?? '');
  const [recipientName, setRecipientName] = useState('Hiring Manager');
  const [userPhone, setUserPhone] = useState('');
  const [userLinkedin, setUserLinkedin] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');

  // Data state
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [resumesLoading, setResumesLoading] = useState(false);

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Update company name when JD changes
  useEffect(() => {
    if (jd.companyName) {
      setCompanyName(jd.companyName);
    }
  }, [jd.companyName]);

  // Fetch resumes when dialog opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function fetchResumes() {
      setResumesLoading(true);
      try {
        const res = await fetch('/api/resumes');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            const sorted = (data as Array<{ id: string; name: string; updatedAt: string }>)
              .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
            setResumes(sorted.map(r => ({ id: r.id, name: r.name, updatedAt: r.updatedAt })));
            if (!selectedResumeId) {
              // Pre-select the specified resume (e.g., tailored child) or first available
              if (preSelectedResumeId && sorted.some(r => r.id === preSelectedResumeId)) {
                setSelectedResumeId(preSelectedResumeId);
              } else if (sorted.length > 0) {
                setSelectedResumeId(sorted[0].id);
              }
            }
          }
        }
      } catch (err) {
        console.error('[cover-letter-dialog] Failed to fetch resumes:', err);
      } finally {
        if (!cancelled) setResumesLoading(false);
      }
    }

    fetchResumes();
    return () => { cancelled = true; };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGenerate = useCallback(async () => {
    if (!selectedResumeId || !companyName.trim()) return;

    setGenerating(true);
    setError(null);

    try {
      // Fetch the selected resume document
      const resumeRes = await fetch(`/api/resumes/${selectedResumeId}`);
      if (!resumeRes.ok) throw new Error('Failed to load resume');
      const resumeData = await resumeRes.json();

      // Fetch bank entries (optional, best-effort)
      let bankEntries: Array<Record<string, unknown>> = [];
      try {
        const bankRes = await fetch('/api/bank');
        if (bankRes.ok) {
          bankEntries = await bankRes.json();
        }
      } catch {
        // Non-critical, continue without bank entries
      }

      // Generate cover letter
      const userName = session?.user?.name ?? 'Applicant';
      const userEmail = session?.user?.email ?? '';

      const res = await fetch('/api/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          resumeDocument: typeof resumeData.documentJson === 'string'
            ? JSON.parse(resumeData.documentJson)
            : resumeData.document ?? resumeData,
          jdContent: jd.content,
          jdAnalysis: jd.analysis,
          bankEntries,
          userName,
          userEmail,
          userPhone,
          userLinkedin,
          companyName: companyName.trim(),
          recipientName: recipientName.trim() || 'Hiring Manager',
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || `Generation failed (${res.status})`);
      }

      const result = await res.json();
      onGenerated(result as CoverLetterResult, {
        companyName: companyName.trim(),
        recipientName: recipientName.trim() || 'Hiring Manager',
        userPhone,
        userLinkedin,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }, [
    selectedResumeId, companyName, format, recipientName, userPhone, userLinkedin,
    jd, session, onGenerated, onOpenChange,
  ]);

  const canGenerate = selectedResumeId && companyName.trim() && !generating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Cover Letter</DialogTitle>
          <DialogDescription>
            AI-powered cover letter using your resume and this job description.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Format selector */}
          <div className="space-y-1.5">
            <Label htmlFor="cl-format">Format</Label>
            <Select value={format} onValueChange={(v) => { if (v) setFormat(v as 'table' | 'prose'); }}>
              <SelectTrigger className="w-full" id="cl-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="table">
                  Table Format
                </SelectItem>
                <SelectItem value="prose">
                  Standard Prose
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {format === 'table'
                ? 'Two-column mapping of job requirements to your experience. Includes honest gap disclosure.'
                : 'Traditional 4-paragraph professional cover letter.'}
            </p>
          </div>

          {/* Resume selector */}
          <div className="space-y-1.5">
            <Label htmlFor="cl-resume">Resume</Label>
            {resumesLoading ? (
              <p className="text-sm text-muted-foreground">Loading resumes...</p>
            ) : resumes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No resumes found. Create one first.</p>
            ) : (
              <Select value={selectedResumeId} onValueChange={(v) => { if (v) setSelectedResumeId(v); }}>
                <SelectTrigger className="w-full" id="cl-resume">
                  <SelectValue placeholder="Select a resume..." />
                </SelectTrigger>
                <SelectContent>
                  {resumes.map((r) => (
                    <SelectItem key={r.id} value={r.id} label={r.name}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Company name */}
          <div className="space-y-1.5">
            <Label htmlFor="cl-company">Company Name</Label>
            <Input
              id="cl-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., Google"
            />
          </div>

          {/* Recipient name */}
          <div className="space-y-1.5">
            <Label htmlFor="cl-recipient">Recipient</Label>
            <Input
              id="cl-recipient"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Hiring Manager"
            />
          </div>

          {/* Phone (optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="cl-phone">Phone (optional)</Label>
            <Input
              id="cl-phone"
              value={userPhone}
              onChange={(e) => setUserPhone(e.target.value)}
              placeholder="(555) 123-4567"
            />
          </div>

          {/* LinkedIn (optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="cl-linkedin">LinkedIn (optional)</Label>
            <Input
              id="cl-linkedin"
              value={userLinkedin}
              onChange={(e) => setUserLinkedin(e.target.value)}
              placeholder="adityanangia70"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Your name and email are pulled from your profile settings.
          </p>

          {/* Error display */}
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
