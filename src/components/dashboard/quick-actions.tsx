'use client';

/**
 * QuickActions component
 *
 * Two prominent action buttons: "New Resume" and "New Application".
 * Each manages its own dialog open state. Reuses existing dialog
 * components from resumes and applications modules.
 */

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { NewResumeDialog } from '@/components/resumes/new-resume-dialog';
import { CreateApplicationDialog } from '@/components/applications/create-application-dialog';

export function QuickActions() {
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);
  const [appDialogOpen, setAppDialogOpen] = useState(false);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button
          className="w-full justify-start"
          onClick={() => setResumeDialogOpen(true)}
        >
          <Plus className="h-4 w-4" data-icon="inline-start" />
          New Resume
        </Button>
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={() => setAppDialogOpen(true)}
        >
          <Plus className="h-4 w-4" data-icon="inline-start" />
          New Application
        </Button>
      </CardContent>

      <NewResumeDialog
        open={resumeDialogOpen}
        onOpenChange={setResumeDialogOpen}
        onCreated={() => {
          // Dialog navigates to editor on creation; no-op here
        }}
      />
      <CreateApplicationDialog
        open={appDialogOpen}
        onOpenChange={setAppDialogOpen}
      />
    </Card>
  );
}
