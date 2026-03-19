'use client';

import { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface ApiKeySectionProps {
  maskedApiKey: string | null;
  hasApiKey: boolean;
  onUpdate: () => void;
}

export function ApiKeySection({ maskedApiKey, hasApiKey, onUpdate }: ApiKeySectionProps) {
  const [editing, setEditing] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  function validateKey(value: string) {
    if (value && !value.startsWith('sk-ant-')) {
      setValidationError('API key must start with "sk-ant-"');
      return false;
    }
    setValidationError(null);
    return true;
  }

  async function handleSave() {
    if (!apiKey.trim()) return;
    if (!validateKey(apiKey.trim())) return;

    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/settings/api-key', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKey.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Failed to store API key');
      }

      setApiKey('');
      setEditing(false);
      setShowKey(false);
      setFeedback({ type: 'success', message: 'API key saved successfully.' });
      onUpdate();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to store API key',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/settings/api-key', { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Failed to remove API key');
      }

      setConfirmRemove(false);
      setFeedback({ type: 'success', message: 'API key removed.' });
      onUpdate();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to remove API key',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Claude API Key</CardTitle>
        </div>
        <CardDescription>
          Your API key is encrypted and stored securely. It is never exposed in full.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasApiKey && !editing && (
          <>
            <p className="text-sm text-amber-600 dark:text-amber-400">
              AI features require a Claude API key to function.
            </p>
            <Button variant="outline" onClick={() => setEditing(true)}>
              Add API Key
            </Button>
          </>
        )}

        {hasApiKey && !editing && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Stored Key</Label>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded-md border border-input bg-muted/50 px-3 py-1.5 text-sm font-mono text-muted-foreground">
                  {maskedApiKey ?? 'sk-ant-........'}
                </code>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(true)}>
                Update Key
              </Button>
              {!confirmRemove ? (
                <Button variant="destructive" onClick={() => setConfirmRemove(true)}>
                  Remove
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Are you sure?</span>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleRemove}
                    disabled={saving}
                  >
                    {saving ? 'Removing...' : 'Yes, Remove'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmRemove(false)}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {editing && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="api-key-input">API Key</Label>
              <div className="relative">
                <Input
                  id="api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    setFeedback(null);
                    if (validationError) validateKey(e.target.value);
                  }}
                  placeholder="sk-ant-..."
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {validationError && (
                <p className="text-sm text-destructive">{validationError}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSave} disabled={!apiKey.trim() || saving || !!validationError}>
                {saving ? 'Saving...' : 'Save Key'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(false);
                  setApiKey('');
                  setShowKey(false);
                  setValidationError(null);
                  setFeedback(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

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
      </CardContent>
    </Card>
  );
}
