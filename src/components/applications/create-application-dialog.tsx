'use client';

/**
 * CreateApplicationDialog component
 *
 * Form dialog for creating new applications. Supports two entry points:
 * - From kanban board: defaultStatus='saved'
 * - From post-tailoring prompt: defaultStatus='applied' with prefilled data
 *
 * Fields: company name (required), role title (required), resume (optional
 * dropdown), JD (optional), notes (optional textarea).
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { useApplicationStore } from '@/lib/store/application-store';
import type { ApplicationStatus } from '@/lib/db/schema';

interface ResumeOption {
  id: string;
  name: string;
}

interface CreateApplicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultStatus?: ApplicationStatus;
  prefill?: {
    companyName?: string;
    roleTitle?: string;
    resumeId?: string;
    jdId?: string;
    matchScore?: number;
  };
}

export function CreateApplicationDialog({
  open,
  onOpenChange,
  defaultStatus = 'saved',
  prefill,
}: CreateApplicationDialogProps) {
  const createApplication = useApplicationStore((s) => s.createApplication);

  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [resumeId, setResumeId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resumes, setResumes] = useState<ResumeOption[]>([]);

  // Reset form when opening / prefill changes
  useEffect(() => {
    if (open) {
      setCompanyName(prefill?.companyName ?? '');
      setRoleTitle(prefill?.roleTitle ?? '');
      setResumeId(prefill?.resumeId ?? '');
      setNotes('');
      setSubmitting(false);
    }
  }, [open, prefill]);

  // Fetch resumes list when dialog opens
  useEffect(() => {
    if (!open) return;
    fetch('/api/resumes')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: ResumeOption[]) => setResumes(data))
      .catch(() => setResumes([]));
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !roleTitle.trim()) return;

    setSubmitting(true);
    const result = await createApplication({
      companyName: companyName.trim(),
      roleTitle: roleTitle.trim(),
      status: defaultStatus,
      resumeId: resumeId || undefined,
      jdId: prefill?.jdId || undefined,
      matchScore: prefill?.matchScore ?? undefined,
      notes: notes.trim() || undefined,
    });

    setSubmitting(false);
    if (result) {
      onOpenChange(false);
    }
  };

  const isValid = companyName.trim().length > 0 && roleTitle.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Application</DialogTitle>
          <DialogDescription>
            Track a new job application. Company and role are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="company-name">Company *</Label>
            <Input
              id="company-name"
              placeholder="e.g. Acme Corp"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role-title">Role *</Label>
            <Input
              id="role-title"
              placeholder="e.g. Software Engineer"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              required
            />
          </div>

          {resumes.length > 0 && (
            <div className="space-y-2">
              <Label>Resume (optional)</Label>
              <Select
                value={resumeId}
                onValueChange={(val) => setResumeId(val as string)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a resume" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {resumes.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="app-notes">Notes (optional)</Label>
            <Textarea
              id="app-notes"
              placeholder="Any notes about this application..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!isValid || submitting}>
              {submitting ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
