'use client';

/**
 * OnboardingCards component
 *
 * Guided onboarding cards for new users. Shows encouraging prompts
 * for key setup steps. Cards disappear as each step is completed.
 * Uses Link with Tailwind classes for navigation (not Button+asChild).
 */

import Link from 'next/link';
import { FileUp, Key, Briefcase } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface OnboardingCardsProps {
  hasResume: boolean;
  hasApiKey: boolean;
  hasApplication: boolean;
}

const steps = [
  {
    key: 'resume' as const,
    icon: FileUp,
    title: 'Upload your first resume',
    description: 'Import a PDF, DOCX, or LaTeX file to get started with tailoring.',
    href: '/resumes',
    checkField: 'hasResume' as const,
  },
  {
    key: 'apiKey' as const,
    icon: Key,
    title: 'Set up your API key',
    description: 'Add a Claude API key to unlock AI-powered resume tailoring.',
    href: '/settings',
    checkField: 'hasApiKey' as const,
  },
  {
    key: 'application' as const,
    icon: Briefcase,
    title: 'Start tracking applications',
    description: 'Keep tabs on your job applications with our visual pipeline.',
    href: '/applications',
    checkField: 'hasApplication' as const,
  },
];

export function OnboardingCards({
  hasResume,
  hasApiKey,
  hasApplication,
}: OnboardingCardsProps) {
  const flags = { hasResume, hasApiKey, hasApplication };
  const visibleSteps = steps.filter((step) => !flags[step.checkField]);

  if (visibleSteps.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {visibleSteps.map((step) => (
        <Link key={step.key} href={step.href} className="group">
          <Card className="h-full transition-all hover:ring-2 hover:ring-primary/30 hover:shadow-md">
            <CardContent className="flex flex-col items-center pt-8 pb-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
                <step.icon className="h-7 w-7 text-primary" />
              </div>
              <h3 className="mt-4 font-serif text-lg font-normal text-foreground">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {step.description}
              </p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
