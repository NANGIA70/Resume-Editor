'use client';

/**
 * ApplicationDrawer component
 *
 * Sheet-based detail panel that slides from the right (Linear-style).
 * Reads selectedId and drawerOpen from useApplicationStore().
 * Sections: header (editable company/role), status dropdown, linked resume,
 * linked JD, match score, notes with auto-save, dates, status timeline.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ExternalLink, Loader2, Check, Plus } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useApplicationStore } from '@/lib/store/application-store';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/lib/db/schema';
import type { ApplicationEventRow } from '@/lib/db/application-repository';
import { formatRelativeDate } from '@/lib/utils';
import { StatusTimeline } from './status-timeline';

/** Convert snake_case status to display name */
function formatStatusName(status: string): string {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Match score badge with color coding (same as application-card) */
function MatchScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-xs text-muted-foreground">No score</span>;

  let colorClasses: string;
  if (score >= 80) {
    colorClasses = 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  } else if (score >= 60) {
    colorClasses = 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
  } else if (score >= 40) {
    colorClasses = 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
  } else {
    colorClasses = 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClasses}`}
    >
      {score}%
    </span>
  );
}

export function ApplicationDrawer() {
  const {
    applications,
    selectedId,
    drawerOpen,
    closeDrawer,
    updateApplication,
    moveApplication,
  } = useApplicationStore();

  const application = applications.find((a) => a.id === selectedId) ?? null;

  // Timeline events
  const [events, setEvents] = useState<ApplicationEventRow[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);

  // Inline editing state
  const [editingCompany, setEditingCompany] = useState(false);
  const [companyDraft, setCompanyDraft] = useState('');
  const [editingRole, setEditingRole] = useState(false);
  const [roleDraft, setRoleDraft] = useState('');

  // Notes auto-save
  const [notesDraft, setNotesDraft] = useState('');
  const [notesSaveStatus, setNotesSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const notesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notesInitializedRef = useRef(false);

  // Resume name + ATS score lookup
  const [resumeName, setResumeName] = useState<string | null>(null);
  const [resumeAtsScore, setResumeAtsScore] = useState<number | null>(null);

  // JD data lookup
  const [jdData, setJdData] = useState<{
    companyName: string | null;
    roleTitle: string | null;
    content: string;
  } | null>(null);
  const [jdExpanded, setJdExpanded] = useState(false);

  // Add Interview Round dialog state
  const [addRoundOpen, setAddRoundOpen] = useState(false);
  const [roundLabel, setRoundLabel] = useState('');
  const [roundDate, setRoundDate] = useState('');
  const [roundSaving, setRoundSaving] = useState(false);

  const handleAddInterviewRound = useCallback(async () => {
    if (!selectedId || !roundLabel.trim() || !roundDate) return;
    setRoundSaving(true);
    try {
      const res = await fetch(`/api/applications/${selectedId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'interview_round',
          label: roundLabel.trim(),
          occurredAt: new Date(roundDate).toISOString(),
        }),
      });
      if (res.ok) {
        // Refresh events
        const eventsRes = await fetch(`/api/applications/${selectedId}/events`);
        if (eventsRes.ok) {
          const data: ApplicationEventRow[] = await eventsRes.json();
          setEvents(data);
        }
        setAddRoundOpen(false);
        setRoundLabel('');
        setRoundDate('');
      }
    } catch {
      // Silently fail -- user can retry
    } finally {
      setRoundSaving(false);
    }
  }, [selectedId, roundLabel, roundDate]);

  // Fetch events when drawer opens / selectedId changes
  useEffect(() => {
    if (!selectedId || !drawerOpen) {
      setEvents([]);
      return;
    }

    setEventsLoading(true);
    fetch(`/api/applications/${selectedId}/events`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: ApplicationEventRow[]) => setEvents(data))
      .catch(() => setEvents([]))
      .finally(() => setEventsLoading(false));
  }, [selectedId, drawerOpen]);

  // Reset notes draft when application changes
  useEffect(() => {
    if (application) {
      setNotesDraft(application.notes ?? '');
      notesInitializedRef.current = false;
      setNotesSaveStatus('idle');
    }
  }, [application?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch resume name + ATS score when application has a resumeId
  useEffect(() => {
    if (!application?.resumeId) {
      setResumeName(null);
      setResumeAtsScore(null);
      return;
    }
    fetch(`/api/resumes/${application.resumeId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        setResumeName(data?.name ?? null);
        setResumeAtsScore(data?.atsScore ?? null);
      })
      .catch(() => {
        setResumeName(null);
        setResumeAtsScore(null);
      });
  }, [application?.resumeId]);

  // Fetch JD data when application has a jdId
  useEffect(() => {
    if (!application?.jdId) {
      setJdData(null);
      return;
    }
    fetch(`/api/jd/${application.jdId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setJdData({
            companyName: data.companyName ?? null,
            roleTitle: data.roleTitle ?? null,
            content: data.content ?? '',
          });
        } else {
          setJdData(null);
        }
      })
      .catch(() => setJdData(null));
  }, [application?.jdId]);

  // Notes auto-save with 2s debounce
  const handleNotesChange = useCallback(
    (value: string) => {
      setNotesDraft(value);

      // Skip auto-save on first render / initialization
      if (!notesInitializedRef.current) {
        notesInitializedRef.current = true;
        return;
      }

      if (notesTimerRef.current) clearTimeout(notesTimerRef.current);

      setNotesSaveStatus('saving');
      notesTimerRef.current = setTimeout(() => {
        if (selectedId) {
          updateApplication(selectedId, { notes: value }).then(() => {
            setNotesSaveStatus('saved');
            setTimeout(() => setNotesSaveStatus('idle'), 2000);
          });
        }
      }, 2000);
    },
    [selectedId, updateApplication]
  );

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    };
  }, []);

  const handleCompanySave = () => {
    if (selectedId && companyDraft.trim()) {
      updateApplication(selectedId, { companyName: companyDraft.trim() });
    }
    setEditingCompany(false);
  };

  const handleRoleSave = () => {
    if (selectedId && roleDraft.trim()) {
      updateApplication(selectedId, { roleTitle: roleDraft.trim() });
    }
    setEditingRole(false);
  };

  const handleStatusChange = (newStatus: string | null) => {
    if (!newStatus) return;
    if (selectedId && application) {
      moveApplication(selectedId, newStatus as ApplicationStatus, application.sortOrder);
      // Refresh events after a short delay for the new event to appear
      setTimeout(() => {
        fetch(`/api/applications/${selectedId}/events`)
          .then((res) => (res.ok ? res.json() : []))
          .then((data: ApplicationEventRow[]) => setEvents(data))
          .catch(() => {});
      }, 500);
    }
  };

  const handleEditEventDate = (eventId: string, newDate: string) => {
    if (!selectedId) return;
    fetch(`/api/applications/${selectedId}/events`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId, occurredAt: newDate }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(() => {
        // Refresh events
        fetch(`/api/applications/${selectedId}/events`)
          .then((res) => (res.ok ? res.json() : []))
          .then((data: ApplicationEventRow[]) => setEvents(data))
          .catch(() => {});
      })
      .catch(() => {});
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Sheet open={drawerOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <SheetContent side="right" className="sm:max-w-md overflow-y-auto">
        {application ? (
          <>
            <SheetHeader>
              {/* Editable company name */}
              {editingCompany ? (
                <Input
                  value={companyDraft}
                  onChange={(e) => setCompanyDraft(e.target.value)}
                  onBlur={handleCompanySave}
                  onKeyDown={(e) => e.key === 'Enter' && handleCompanySave()}
                  autoFocus
                  className="text-base font-medium"
                />
              ) : (
                <SheetTitle
                  className="cursor-pointer hover:text-primary transition-colors"
                  onClick={() => {
                    setCompanyDraft(application.companyName);
                    setEditingCompany(true);
                  }}
                >
                  {application.companyName}
                </SheetTitle>
              )}

              {/* Editable role title */}
              {editingRole ? (
                <Input
                  value={roleDraft}
                  onChange={(e) => setRoleDraft(e.target.value)}
                  onBlur={handleRoleSave}
                  onKeyDown={(e) => e.key === 'Enter' && handleRoleSave()}
                  autoFocus
                  className="text-sm"
                />
              ) : (
                <SheetDescription
                  className="cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => {
                    setRoleDraft(application.roleTitle);
                    setEditingRole(true);
                  }}
                >
                  {application.roleTitle}
                </SheetDescription>
              )}
            </SheetHeader>

            <div className="space-y-6 px-4 pb-4">
              {/* Status dropdown */}
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={application.status}
                  onValueChange={handleStatusChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLICATION_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {formatStatusName(status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Resume used */}
              <div className="space-y-1">
                <Label>Resume Used</Label>
                {application.resumeId ? (
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/editor/${application.resumeId}`}
                      className="flex items-center gap-1.5 text-sm text-primary hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {resumeName ?? 'View resume'}
                    </Link>
                    {resumeAtsScore !== null && (
                      <MatchScoreBadge score={resumeAtsScore} />
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No resume linked
                  </p>
                )}
              </div>

              {/* Linked JD */}
              <div className="space-y-1">
                <Label>Job Description</Label>
                {application.jdId && jdData ? (
                  <div className="space-y-1.5">
                    <p className="text-sm text-foreground">
                      {jdData.companyName ?? 'Company'} &mdash; {jdData.roleTitle ?? 'Role'}
                    </p>
                    <button
                      type="button"
                      className="text-xs text-primary hover:underline"
                      onClick={() => setJdExpanded(!jdExpanded)}
                    >
                      {jdExpanded ? 'Hide JD' : 'View full JD'}
                    </button>
                    {jdExpanded && (
                      <div className="mt-1 max-h-48 overflow-y-auto rounded border border-border bg-muted/30 p-2 text-xs text-muted-foreground whitespace-pre-wrap">
                        {jdData.content}
                      </div>
                    )}
                  </div>
                ) : application.jdId ? (
                  <p className="text-xs text-muted-foreground">
                    JD linked (loading...)
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No JD linked
                  </p>
                )}
              </div>

              {/* Match score */}
              <div className="space-y-1">
                <Label>Match Score</Label>
                <div>
                  <MatchScoreBadge score={application.matchScore} />
                </div>
              </div>

              {/* Notes with auto-save */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="drawer-notes">Notes</Label>
                  {notesSaveStatus === 'saving' && (
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Saving...
                    </span>
                  )}
                  {notesSaveStatus === 'saved' && (
                    <span className="flex items-center gap-1 text-[10px] text-green-600 dark:text-green-400">
                      <Check className="h-3 w-3" />
                      Saved
                    </span>
                  )}
                </div>
                <Textarea
                  id="drawer-notes"
                  placeholder="Add notes about this application..."
                  value={notesDraft}
                  onChange={(e) => handleNotesChange(e.target.value)}
                  rows={4}
                />
              </div>

              {/* Dates */}
              <div className="space-y-1">
                <Label>Dates</Label>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="font-medium text-foreground">Created:</span>{' '}
                    {formatDate(application.createdAt)}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">Updated:</span>{' '}
                    {formatRelativeDate(application.updatedAt)}
                  </div>
                </div>
              </div>

              {/* Status timeline */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Timeline</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setRoundLabel('');
                      setRoundDate(new Date().toISOString().slice(0, 16));
                      setAddRoundOpen(true);
                    }}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add Interview Round
                  </Button>
                </div>
                {eventsLoading ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Loading timeline...
                  </div>
                ) : (
                  <StatusTimeline
                    events={events}
                    onEditDate={handleEditEventDate}
                  />
                )}
              </div>

              {/* Add Interview Round dialog */}
              <Dialog open={addRoundOpen} onOpenChange={setAddRoundOpen}>
                <DialogContent showCloseButton={false} className="sm:max-w-sm">
                  <DialogHeader>
                    <DialogTitle>Add Interview Round</DialogTitle>
                    <DialogDescription>
                      Record an interview round or meeting in the timeline.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3 py-2">
                    <div className="space-y-1">
                      <Label htmlFor="round-label">Round Name</Label>
                      <Input
                        id="round-label"
                        placeholder="e.g. Technical Interview, System Design Round"
                        value={roundLabel}
                        onChange={(e) => setRoundLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && roundLabel.trim() && roundDate) {
                            handleAddInterviewRound();
                          }
                        }}
                        autoFocus
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="round-date">Date</Label>
                      <Input
                        id="round-date"
                        type="datetime-local"
                        value={roundDate}
                        onChange={(e) => setRoundDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setAddRoundOpen(false)}
                      disabled={roundSaving}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleAddInterviewRound}
                      disabled={!roundLabel.trim() || !roundDate || roundSaving}
                    >
                      {roundSaving ? (
                        <>
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          Adding...
                        </>
                      ) : (
                        'Add Round'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">
              No application selected
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
