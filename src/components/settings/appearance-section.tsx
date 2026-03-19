'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor, Palette } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const themeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

interface AppearanceSectionProps {
  currentTheme: string | null;
  onUpdate: () => void;
}

export function AppearanceSection({ currentTheme, onUpdate }: AppearanceSectionProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [activeTheme, setActiveTheme] = useState<string>(currentTheme ?? 'system');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize from DB value (currentTheme prop) or fall back to next-themes
  useEffect(() => {
    if (currentTheme) {
      setActiveTheme(currentTheme);
    } else if (theme) {
      setActiveTheme(theme);
    }
  }, [currentTheme, theme]);

  async function handleThemeChange(value: string) {
    setActiveTheme(value);
    setTheme(value); // Instant visual feedback via next-themes
    setFeedback(null);

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themePreference: value }),
      });

      if (!res.ok) {
        throw new Error('Failed to save theme preference');
      }

      onUpdate();
    } catch {
      setFeedback({ type: 'error', message: 'Failed to save theme preference.' });
    }
  }

  if (!mounted) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Appearance</CardTitle>
          </div>
          <CardDescription>Choose your preferred theme.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            {themeOptions.map((opt) => (
              <div
                key={opt.value}
                className="flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground"
              >
                <opt.icon className="h-4 w-4" />
                <span>{opt.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Appearance</CardTitle>
        </div>
        <CardDescription>Choose your preferred theme.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {themeOptions.map((opt) => {
            const isActive = activeTheme === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => handleThemeChange(opt.value)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <opt.icon className="h-4 w-4" />
                <span>{opt.label}</span>
              </button>
            );
          })}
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
      </CardContent>
    </Card>
  );
}
