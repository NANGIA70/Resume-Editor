'use client';

import { useState, useEffect, useCallback } from 'react';
import { Settings } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ProfileSection } from '@/components/settings/profile-section';
import { ApiKeySection } from '@/components/settings/api-key-section';
import { AppearanceSection } from '@/components/settings/appearance-section';
import { DefaultsSection } from '@/components/settings/defaults-section';

interface SettingsData {
  themePreference: string | null;
  defaultTemplate: string | null;
  defaultIntensity: string | null;
  maskedApiKey: string | null;
  hasApiKey: boolean;
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="rounded-xl ring-1 ring-foreground/10 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5 rounded" />
            <Skeleton className="h-5 w-24" />
          </div>
          <Skeleton className="h-4 w-48" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
          <Skeleton className="h-8 w-28" />
        </div>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) throw new Error('Failed to load settings');
      const data = await res.json();
      setSettings(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return (
    <div className="flex flex-1 justify-center overflow-y-auto">
      <div className="w-full max-w-2xl px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <Settings className="h-6 w-6 text-muted-foreground" />
            <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your account and preferences.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <SettingsSkeleton />
        ) : (
          <div className="space-y-6">
            <ProfileSection onUpdate={fetchSettings} />

            <Separator />

            <ApiKeySection
              maskedApiKey={settings?.maskedApiKey ?? null}
              hasApiKey={settings?.hasApiKey ?? false}
              onUpdate={fetchSettings}
            />

            <Separator />

            <AppearanceSection
              currentTheme={settings?.themePreference ?? null}
              onUpdate={fetchSettings}
            />

            <Separator />

            <DefaultsSection
              defaultTemplate={settings?.defaultTemplate ?? null}
              defaultIntensity={settings?.defaultIntensity ?? null}
              onUpdate={fetchSettings}
            />
          </div>
        )}
      </div>
    </div>
  );
}
