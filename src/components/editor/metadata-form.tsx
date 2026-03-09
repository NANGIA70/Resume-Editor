'use client';

/**
 * MetadataForm component
 *
 * Renders personal information fields (name, contact, links) using shadcn/ui
 * Input and Label components. Reads from and writes to the Zustand resume store.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function MetadataForm() {
  const metadata = useResumeStore((s) => s.document.metadata);
  const updateMetadata = useResumeStore((s) => s.updateMetadata);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="firstName">First Name</Label>
            <Input
              id="firstName"
              value={metadata.firstName}
              onChange={(e) => updateMetadata({ firstName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Last Name</Label>
            <Input
              id="lastName"
              value={metadata.lastName}
              onChange={(e) => updateMetadata({ lastName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={metadata.email}
              onChange={(e) => updateMetadata({ email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={metadata.phone ?? ''}
              onChange={(e) => updateMetadata({ phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={metadata.location ?? ''}
              onChange={(e) => updateMetadata({ location: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="linkedin">LinkedIn</Label>
            <Input
              id="linkedin"
              type="url"
              value={metadata.linkedin ?? ''}
              onChange={(e) => updateMetadata({ linkedin: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="github">GitHub</Label>
            <Input
              id="github"
              type="url"
              value={metadata.github ?? ''}
              onChange={(e) => updateMetadata({ github: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              type="url"
              value={metadata.website ?? ''}
              onChange={(e) => updateMetadata({ website: e.target.value })}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
