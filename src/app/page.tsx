'use client';

import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  BarChart3,
  Briefcase,
  ArrowRight,
  Check,
  X,
  Zap,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';

/* ---------- Before/After resume visual ---------- */

function ResumeBeforeAfter() {
  return (
    <div className="relative mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      {/* Glow backdrop */}
      <div
        className="pointer-events-none absolute -inset-12 -z-10 opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 50%, oklch(0.546 0.245 262.881 / 0.35), transparent)',
        }}
      />

      {/* Before */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-destructive/30 px-2.5 py-0.5 text-xs font-medium text-destructive">
          <X className="h-3 w-3" /> Before
        </span>
        <div className="mt-3 space-y-3">
          <div className="h-3 w-3/4 rounded bg-muted-foreground/15" />
          <div className="h-2.5 w-full rounded bg-muted-foreground/10" />
          <div className="h-2.5 w-5/6 rounded bg-muted-foreground/10" />
          <div className="mt-4 h-2.5 w-2/3 rounded bg-muted-foreground/10" />
          <div className="h-2.5 w-full rounded bg-muted-foreground/10" />
          <div className="h-2.5 w-4/5 rounded bg-muted-foreground/10" />
          <div className="mt-4 h-2.5 w-1/2 rounded bg-muted-foreground/10" />
          <div className="h-2.5 w-full rounded bg-muted-foreground/10" />
        </div>
        <p className="mt-5 text-xs text-muted-foreground">
          Generic resume. No keyword alignment. Low ATS score.
        </p>
      </div>

      {/* After */}
      <div className="relative overflow-hidden rounded-xl border bg-card/50 p-6 backdrop-blur-sm" style={{ borderColor: 'oklch(0.546 0.245 262.881 / 0.4)' }}>
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: 'oklch(0.546 0.245 262.881 / 0.15)', color: 'oklch(0.809 0.105 251.813)' }}>
          <Check className="h-3 w-3" /> After
        </span>
        <div className="mt-3 space-y-3">
          <div className="h-3 w-3/4 rounded bg-muted-foreground/15" />
          <div className="h-2.5 w-full rounded" style={{ background: 'oklch(0.546 0.245 262.881 / 0.18)' }} />
          <div className="h-2.5 w-5/6 rounded" style={{ background: 'oklch(0.546 0.245 262.881 / 0.18)' }} />
          <div className="mt-4 h-2.5 w-2/3 rounded bg-muted-foreground/10" />
          <div className="h-2.5 w-full rounded" style={{ background: 'oklch(0.488 0.243 264.376 / 0.18)' }} />
          <div className="h-2.5 w-4/5 rounded" style={{ background: 'oklch(0.488 0.243 264.376 / 0.18)' }} />
          <div className="mt-4 h-2.5 w-1/2 rounded bg-muted-foreground/10" />
          <div className="h-2.5 w-full rounded" style={{ background: 'oklch(0.546 0.245 262.881 / 0.18)' }} />
        </div>
        <div className="mt-5 flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: 'oklch(0.546 0.245 262.881 / 0.15)', color: 'oklch(0.809 0.105 251.813)' }}>
            <Zap className="h-3 w-3" /> 94% ATS
          </div>
          <p className="text-xs text-muted-foreground">
            Tailored. Keywords matched. Interview-ready.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Feature cards data ---------- */

const features = [
  {
    icon: Sparkles,
    title: 'AI Tailoring',
    description:
      'Paste a job description and watch your resume transform. AI rewrites bullets to match the role while keeping your authentic voice.',
  },
  {
    icon: BookOpen,
    title: 'Experience Bank',
    description:
      'Store every bullet point, achievement, and metric you have ever earned. Pull the perfect ones into any resume instantly.',
  },
  {
    icon: BarChart3,
    title: 'ATS Scoring',
    description:
      'Real-time scoring tells you exactly how well your resume matches each role. Optimize before you apply.',
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    description:
      'Track every application from saved to offer. Kanban pipeline keeps your entire job search organized in one place.',
  },
];

/* ---------- Landing page ---------- */

export default function LandingPage() {
  return (
    <div className="relative min-h-svh bg-background text-foreground">
      {/* ---------- NAV ---------- */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2L2 7l10 5 10-5-10-5z"
                style={{ fill: 'oklch(0.546 0.245 262.881)' }}
              />
              <path
                d="M2 17l10 5 10-5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: 'oklch(0.623 0.214 259.815)' }}
              />
              <path
                d="M2 12l10 5 10-5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: 'oklch(0.488 0.243 264.376)' }}
              />
            </svg>
            <span className="text-base font-semibold tracking-tight">
              ResumeForge
            </span>
          </Link>

          {/* Right controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            <a
              href="#features"
              className="hidden px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
            >
              Features
            </a>
            <ThemeToggle className="h-8 w-8" />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/auth">Sign In</Link>
            </Button>
            <Button
              size="sm"
              asChild
              className="relative overflow-hidden"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
                color: 'oklch(0.985 0 0)',
              }}
            >
              <Link href="/auth">
                Get Started
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </nav>
      </header>

      {/* ---------- HERO ---------- */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[600px] w-[900px] -translate-x-1/2 opacity-20 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, oklch(0.546 0.245 262.881 / 0.5), transparent 70%)',
          }}
        />

        <div className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-20">
          {/* Badge */}
          <div className="mb-6 flex justify-center animate-fade-in">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              <Sparkles className="h-3 w-3" style={{ color: 'oklch(0.623 0.214 259.815)' }} />
              AI-powered resume tailoring
            </span>
          </div>

          {/* Headline */}
          <h1 className="mx-auto max-w-3xl text-center text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl animate-fade-in-up">
            Stop sending{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, oklch(0.809 0.105 251.813), oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
              }}
            >
              the same resume
            </span>{' '}
            to every job
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-5 max-w-xl text-center text-base text-muted-foreground sm:text-lg animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            ResumeForge tailors your resume to each job description in seconds.
            Higher ATS scores. More interviews. Less guesswork.
          </p>

          {/* Hero CTA */}
          <div className="mt-8 flex justify-center gap-3 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <Button
              size="lg"
              asChild
              className="relative overflow-hidden text-sm font-medium"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
                color: 'oklch(0.985 0 0)',
              }}
            >
              <Link href="/auth">
                Get Started
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild className="text-sm">
              <a href="#features">See how it works</a>
            </Button>
          </div>

          {/* Before / After visual */}
          <div className="mt-16 animate-fade-in-up" style={{ animationDelay: '350ms' }}>
            <ResumeBeforeAfter />
          </div>
        </div>
      </section>

      {/* ---------- FEATURES ---------- */}
      <section id="features" className="border-t border-border/50 bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
            Everything you need to land the interview
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-sm text-muted-foreground sm:text-base">
            From tailoring to tracking, ResumeForge handles the entire
            job application workflow.
          </p>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative overflow-hidden rounded-xl border border-border/60 bg-card/60 p-6 backdrop-blur-sm transition-colors hover:border-border"
              >
                <div
                  className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{
                    background: 'oklch(0.546 0.245 262.881 / 0.12)',
                  }}
                >
                  <feature.icon
                    className="h-5 w-5"
                    style={{ color: 'oklch(0.623 0.214 259.815)' }}
                  />
                </div>
                <h3 className="text-sm font-semibold">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FINAL CTA ---------- */}
      <section className="border-t border-border/50">
        <div className="relative mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28">
          {/* Background glow */}
          <div
            className="pointer-events-none absolute inset-0 -z-10 opacity-15 blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse 50% 60% at 50% 50%, oklch(0.488 0.243 264.376 / 0.5), transparent)',
            }}
          />

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to stand out?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
            Join thousands of job seekers who tailor every application.
            Free to start, no credit card required.
          </p>
          <div className="mt-8">
            <Button
              size="lg"
              asChild
              className="relative overflow-hidden text-sm font-medium"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
                color: 'oklch(0.985 0 0)',
              }}
            >
              <Link href="/auth">
                Get Started
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className="border-t border-border/50 bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
          &copy; {new Date().getFullYear()} ResumeForge. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
