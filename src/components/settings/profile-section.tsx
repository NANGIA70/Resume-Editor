'use client';

import { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface ProfileSectionProps {
  onUpdate: () => void;
}

export function ProfileSection({ onUpdate }: ProfileSectionProps) {
  const { data: session } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name ?? '');
      setEmail(session.user.email ?? '');
      setOriginalName(session.user.name ?? '');
      setOriginalEmail(session.user.email ?? '');
    }
  }, [session]);

  const hasChanges = name !== originalName || email !== originalEmail;
  const nameChanged = name !== originalName;
  const emailChanged = email !== originalEmail;

  async function handleSave() {
    if (!hasChanges) return;
    setSaving(true);
    setFeedback(null);

    try {
      // Save name if changed
      if (nameChanged && name.trim()) {
        const res = await fetch('/api/settings/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim() }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? 'Failed to update name');
        }
        setOriginalName(name.trim());
      }

      // Initiate email change if changed (via Better Auth client-side)
      if (emailChanged && email.trim()) {
        const res = await fetch('/api/auth/change-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            newEmail: email.trim(),
            callbackURL: '/settings',
          }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.message ?? 'Failed to initiate email change');
        }
        setFeedback({
          type: 'success',
          message: nameChanged
            ? `Name updated. Verification email sent to ${email.trim()}. Your email will update once verified.`
            : `Verification email sent to ${email.trim()}. Your email will update once verified.`,
        });
        setSaving(false);
        onUpdate();
        return;
      }

      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
      onUpdate();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update profile',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <User className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Profile</CardTitle>
        </div>
        <CardDescription>Manage your display name and email address.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="profile-name">Name</Label>
          <Input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFeedback(null);
            }}
            placeholder="Your display name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-email">Email</Label>
          <Input
            id="profile-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFeedback(null);
            }}
            placeholder="your@email.com"
          />
          {emailChanged && (
            <p className="text-xs text-muted-foreground">
              Changing your email will require verification at the new address.
            </p>
          )}
        </div>

        {feedback && (
          <p
            className={
              feedback.type === 'success'
                ? 'text-sm text-emerald-600 dark:text-emerald-400'
                : 'text-sm text-destructive'
            }
          >
            {feedback.message}
          </p>
        )}

        <Button onClick={handleSave} disabled={!hasChanges || saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </CardContent>
    </Card>
  );
}
