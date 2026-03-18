'use client';

import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  BarChart3,
  Briefcase,
  ArrowRight,
  Check,
  AlertCircle,
  Zap,
  Target,
  TrendingUp,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';

/* ========================================================================== */
/*  Before/After Resume Visual                                                 */
/*  Shows actual resume-like content, not abstract placeholder bars.           */
/* ========================================================================== */

function ResumeBeforeAfter() {
  return (
    <div className="relative mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
      {/* Ambient glow behind the cards */}
      <div
        className="pointer-events-none absolute -inset-16 -z-10 opacity-30 blur-[80px]"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 50%, oklch(0.546 0.245 262.881 / 0.4), transparent)',
        }}
      />

      {/* ---------- BEFORE ---------- */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/40 bg-card/30 backdrop-blur-xl transition-all duration-500 hover:border-border/60">
        {/* Subtle noise texture */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.015] dark:opacity-[0.03]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")' }} />

        <div className="relative p-6 sm:p-8">
          {/* Badge */}
          <div className="mb-5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/20 bg-destructive/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-destructive dark:border-destructive/30 dark:bg-destructive/10">
              <AlertCircle className="h-3 w-3" /> Before
            </span>
            <span className="text-[11px] font-medium text-muted-foreground/50">
              Generic resume
            </span>
          </div>

          {/* Resume content */}
          <div className="space-y-4 font-mono text-[11px] leading-relaxed sm:text-xs">
            {/* Name */}
            <div className="border-b border-border/30 pb-3">
              <div className="text-sm font-semibold text-foreground/60">
                Alex Johnson
              </div>
              <div className="mt-0.5 text-muted-foreground/50">
                Software Engineer
              </div>
            </div>

            {/* Experience section */}
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                Experience
              </div>
              <div className="space-y-2.5">
                <div className="text-muted-foreground/60">
                  <span className="text-foreground/50">Senior Developer</span>
                  <span className="mx-1.5 text-muted-foreground/30">|</span>
                  <span>TechCorp Inc.</span>
                </div>
                <ul className="space-y-1.5 text-muted-foreground/50">
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/20" />
                    Worked on various web applications using React
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/20" />
                    Helped improve site performance
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/20" />
                    Participated in code reviews and team meetings
                  </li>
                </ul>
              </div>
            </div>

            {/* Skills section */}
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                Skills
              </div>
              <div className="text-muted-foreground/50">
                JavaScript, React, HTML, CSS, Node.js, Git
              </div>
            </div>
          </div>

          {/* Footer verdict */}
          <div className="mt-6 flex items-center gap-2 border-t border-border/20 pt-4">
            <div className="flex h-6 items-center gap-1 rounded-md bg-destructive/8 px-2 text-[10px] font-semibold text-destructive dark:bg-destructive/15">
              <TrendingUp className="h-3 w-3" /> 38% match
            </div>
            <span className="text-[10px] text-muted-foreground/40">
              No keyword alignment. Low ATS score.
            </span>
          </div>
        </div>
      </div>

      {/* ---------- AFTER ---------- */}
      <div
        className="group relative overflow-hidden rounded-2xl border backdrop-blur-xl transition-all duration-500 hover:shadow-lg hover:shadow-[oklch(0.546_0.245_262.881_/_0.08)]"
        style={{
          borderColor: 'oklch(0.546 0.245 262.881 / 0.25)',
          background:
            'linear-gradient(135deg, oklch(0.546 0.245 262.881 / 0.03), oklch(0.488 0.243 264.376 / 0.02))',
        }}
      >
        {/* Accent glow top-right */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full opacity-20 blur-3xl"
          style={{ background: 'oklch(0.546 0.245 262.881 / 0.5)' }}
        />

        <div className="relative p-6 sm:p-8">
          {/* Badge */}
          <div className="mb-5 flex items-center justify-between">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider"
              style={{
                background: 'oklch(0.546 0.245 262.881 / 0.12)',
                color: 'oklch(0.75 0.12 255)',
              }}
            >
              <Check className="h-3 w-3" /> After
            </span>
            <span className="text-[11px] font-medium text-muted-foreground/50">
              Tailored for role
            </span>
          </div>

          {/* Resume content */}
          <div className="space-y-4 font-mono text-[11px] leading-relaxed sm:text-xs">
            {/* Name */}
            <div className="border-b pb-3" style={{ borderColor: 'oklch(0.546 0.245 262.881 / 0.15)' }}>
              <div className="text-sm font-semibold text-foreground/90">
                Alex Johnson
              </div>
              <div className="mt-0.5 text-muted-foreground/70">
                Senior Frontend Engineer
              </div>
            </div>

            {/* Experience section */}
            <div>
              <div
                className="mb-2 text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: 'oklch(0.65 0.15 258)' }}
              >
                Experience
              </div>
              <div className="space-y-2.5">
                <div className="text-muted-foreground/80">
                  <span className="text-foreground/80">Senior Developer</span>
                  <span className="mx-1.5 text-muted-foreground/30">|</span>
                  <span>TechCorp Inc.</span>
                </div>
                <ul className="space-y-1.5 text-muted-foreground/70">
                  <li className="flex gap-2">
                    <span
                      className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                      style={{ background: 'oklch(0.546 0.245 262.881)' }}
                    />
                    <span>
                      Led migration of{' '}
                      <mark
                        className="rounded-sm bg-transparent px-0.5 font-medium text-foreground/90"
                        style={{ background: 'oklch(0.546 0.245 262.881 / 0.15)' }}
                      >
                        React
                      </mark>{' '}
                      monolith to micro-frontends, reducing bundle size by{' '}
                      <span className="font-medium text-foreground/80">42%</span>
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span
                      className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                      style={{ background: 'oklch(0.546 0.245 262.881)' }}
                    />
                    <span>
                      Improved{' '}
                      <mark
                        className="rounded-sm bg-transparent px-0.5 font-medium text-foreground/90"
                        style={{ background: 'oklch(0.546 0.245 262.881 / 0.15)' }}
                      >
                        Core Web Vitals
                      </mark>{' '}
                      LCP from 4.2s to 1.1s across 3M+ monthly users
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span
                      className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                      style={{ background: 'oklch(0.546 0.245 262.881)' }}
                    />
                    <span>
                      Mentored{' '}
                      <span className="font-medium text-foreground/80">4 engineers</span>
                      ; established{' '}
                      <mark
                        className="rounded-sm bg-transparent px-0.5 font-medium text-foreground/90"
                        style={{ background: 'oklch(0.488 0.243 264.376 / 0.15)' }}
                      >
                        code review
                      </mark>{' '}
                      standards adopted org-wide
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Skills section */}
            <div>
              <div
                className="mb-2 text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: 'oklch(0.65 0.15 258)' }}
              >
                Skills
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['React', 'TypeScript', 'Next.js', 'Node.js', 'AWS', 'CI/CD'].map(
                  (skill) => (
                    <span
                      key={skill}
                      className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                      style={{
                        background: 'oklch(0.546 0.245 262.881 / 0.08)',
                        color: 'oklch(0.75 0.12 255)',
                      }}
                    >
                      {skill}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Footer score */}
          <div className="mt-6 flex items-center gap-2.5 border-t pt-4" style={{ borderColor: 'oklch(0.546 0.245 262.881 / 0.15)' }}>
            <div
              className="flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-semibold"
              style={{
                background: 'oklch(0.546 0.245 262.881 / 0.15)',
                color: 'oklch(0.75 0.12 255)',
              }}
            >
              <Zap className="h-3 w-3" /> 94% match
            </div>
            <span className="text-[10px] text-muted-foreground/60">
              Keywords matched. Quantified impact. Interview-ready.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Feature Cards                                                              */
/* ========================================================================== */

const features = [
  {
    icon: Sparkles,
    title: 'AI Tailoring',
    description:
      'Paste a job description and watch your resume transform. AI rewrites bullets to match the role while preserving your authentic voice.',
    gradient: 'from-blue-500/10 to-violet-500/10',
  },
  {
    icon: BookOpen,
    title: 'Experience Bank',
    description:
      'Store every bullet, achievement, and metric across your career. Pull the perfect ones into any resume with one click.',
    gradient: 'from-violet-500/10 to-purple-500/10',
  },
  {
    icon: BarChart3,
    title: 'ATS Scoring',
    description:
      'Real-time scoring shows exactly how well your resume matches each role. Optimize before you hit apply.',
    gradient: 'from-indigo-500/10 to-blue-500/10',
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    description:
      'Kanban pipeline tracks every application from saved to offer. Your entire job search, organized in one place.',
    gradient: 'from-purple-500/10 to-indigo-500/10',
  },
];

/* ========================================================================== */
/*  Logo Mark                                                                  */
/* ========================================================================== */

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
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
  );
}

/* ========================================================================== */
/*  Landing Page                                                               */
/* ========================================================================== */

export default function LandingPage() {
  return (
    <div className="relative min-h-svh bg-background text-foreground">
      {/* ---- Fine grid background ---- */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.02] dark:opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M60 0H0v60' fill='none' stroke='%23888' stroke-width='0.5'/%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* ================================================================== */}
      {/*  NAVIGATION                                                         */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/70 backdrop-blur-xl backdrop-saturate-150">
        <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
          >
            <LogoMark className="h-5 w-5" />
            <span className="text-[15px] font-semibold tracking-tight">
              ResumeForge
            </span>
          </Link>

          {/* Right controls */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <a
              href="#features"
              className="hidden rounded-md px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
            >
              Features
            </a>
            <ThemeToggle className="h-8 w-8" />
            <Button
              variant="ghost"
              size="sm"
              render={<Link href="/auth" />}
              className="text-[13px] text-muted-foreground"
            >
              Sign In
            </Button>
            <Button
              size="sm"
              render={<Link href="/auth" />}
              className="relative text-[13px] font-medium text-white dark:text-white"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
                boxShadow:
                  '0 1px 2px oklch(0.488 0.243 264.376 / 0.3), inset 0 1px 0 oklch(0.7 0.15 260 / 0.2)',
              }}
            >
              Get Started
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        </nav>
      </header>

      {/* ================================================================== */}
      {/*  HERO SECTION                                                       */}
      {/* ================================================================== */}
      <section className="relative overflow-hidden">
        {/* Top radial glow */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[700px] w-[1000px] -translate-x-1/2 opacity-15 blur-[100px] dark:opacity-25"
          style={{
            background:
              'radial-gradient(ellipse at center, oklch(0.546 0.245 262.881 / 0.6), transparent 70%)',
          }}
        />

        <div className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-32 sm:pb-24">
          {/* Pill badge */}
          <div className="mb-8 flex justify-center">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-card/50 px-3.5 py-1.5 text-[12px] font-medium text-muted-foreground backdrop-blur-sm transition-colors hover:border-border/80"
            >
              <span
                className="flex h-4 w-4 items-center justify-center rounded-full"
                style={{ background: 'oklch(0.546 0.245 262.881 / 0.15)' }}
              >
                <Sparkles
                  className="h-2.5 w-2.5"
                  style={{ color: 'oklch(0.65 0.18 260)' }}
                />
              </span>
              AI-powered resume tailoring
            </span>
          </div>

          {/* Headline */}
          <h1 className="mx-auto max-w-3xl text-center text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-[3.5rem]">
            Stop sending{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, oklch(0.75 0.12 255), oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
              }}
            >
              the same resume
            </span>
            <br />
            to every job
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-xl text-center text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            ResumeForge tailors your resume to each job description in seconds.
            Higher ATS scores. More interviews. Less guesswork.
          </p>

          {/* Hero CTAs */}
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              render={<Link href="/auth" />}
              className="group relative h-10 px-5 text-[13px] font-medium text-white dark:text-white"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
                boxShadow:
                  '0 1px 3px oklch(0.488 0.243 264.376 / 0.3), 0 4px 12px oklch(0.488 0.243 264.376 / 0.15), inset 0 1px 0 oklch(0.7 0.15 260 / 0.2)',
              }}
            >
              Start Tailoring
              <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-10 px-5 text-[13px]"
              render={<a href="#features" />}
            >
              See How It Works
            </Button>
          </div>

          {/* Before / After visual */}
          <div className="mt-20 sm:mt-24">
            <ResumeBeforeAfter />
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  SOCIAL PROOF STRIP                                                  */}
      {/* ================================================================== */}
      <section className="border-y border-border/30">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-6 sm:px-6">
          {[
            { icon: Target, label: 'ATS-optimized resumes', value: '10K+' },
            { icon: TrendingUp, label: 'Average match improvement', value: '+47%' },
            { icon: Zap, label: 'Time to tailor', value: '<30s' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-2.5 text-[13px] text-muted-foreground"
            >
              <stat.icon
                className="h-4 w-4"
                style={{ color: 'oklch(0.546 0.245 262.881 / 0.6)' }}
              />
              <span className="font-semibold text-foreground/80">{stat.value}</span>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FEATURES                                                            */}
      {/* ================================================================== */}
      <section id="features" className="relative">
        {/* Subtle gradient backdrop */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-30 dark:opacity-50"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 0%, oklch(0.546 0.245 262.881 / 0.04), transparent)',
          }}
        />

        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <div className="mx-auto mb-14 max-w-lg text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Everything you need to land the interview
            </h2>
            <p className="mt-3 text-[15px] text-muted-foreground">
              From tailoring to tracking, ResumeForge handles the entire
              application workflow.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative overflow-hidden rounded-xl border border-border/40 bg-card/30 p-6 backdrop-blur-sm transition-all duration-300 hover:border-border/70 hover:bg-card/50 sm:p-8"
              >
                {/* Gradient background on hover */}
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                />

                <div className="relative">
                  {/* Icon */}
                  <div
                    className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-300"
                    style={{
                      background: 'oklch(0.546 0.245 262.881 / 0.1)',
                    }}
                  >
                    <feature.icon
                      className="h-5 w-5 transition-colors duration-300"
                      style={{ color: 'oklch(0.65 0.18 260)' }}
                    />
                  </div>

                  <h3 className="text-[15px] font-semibold tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  HOW IT WORKS                                                        */}
      {/* ================================================================== */}
      <section className="border-t border-border/30">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <div className="mx-auto mb-14 max-w-lg text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Three steps to your perfect resume
            </h2>
            <p className="mt-3 text-[15px] text-muted-foreground">
              No more manual keyword stuffing. Let AI handle the heavy lifting.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Upload your resume',
                description:
                  'Import your existing resume or build one from scratch. Every bullet is stored in your experience bank.',
              },
              {
                step: '02',
                title: 'Paste the job description',
                description:
                  'Drop in any JD. Our AI identifies required skills, keywords, and qualifications instantly.',
              },
              {
                step: '03',
                title: 'Get a tailored version',
                description:
                  'Review AI-suggested rewrites with keyword highlights and ATS scoring. Accept, edit, or regenerate.',
              },
            ].map((item, i) => (
              <div key={item.step} className="relative">
                {/* Connector line */}
                {i < 2 && (
                  <div className="pointer-events-none absolute top-8 left-[calc(100%+1rem)] hidden h-px w-[calc(100%-2rem)] sm:block" style={{ background: 'linear-gradient(to right, oklch(0.546 0.245 262.881 / 0.3), oklch(0.546 0.245 262.881 / 0.05))' }} />
                )}
                <div
                  className="mb-4 text-3xl font-bold tracking-tighter"
                  style={{ color: 'oklch(0.546 0.245 262.881 / 0.2)' }}
                >
                  {item.step}
                </div>
                <h3 className="text-[15px] font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FINAL CTA                                                           */}
      {/* ================================================================== */}
      <section className="border-t border-border/30">
        <div className="relative mx-auto max-w-6xl px-4 py-24 text-center sm:px-6 sm:py-32">
          {/* Background glow */}
          <div
            className="pointer-events-none absolute inset-0 -z-10 opacity-10 blur-[100px] dark:opacity-20"
            style={{
              background:
                'radial-gradient(ellipse 50% 70% at 50% 50%, oklch(0.488 0.243 264.376 / 0.6), transparent)',
            }}
          />

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to stand out?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-muted-foreground">
            Join thousands of job seekers who tailor every application.
            Free to start, no credit card required.
          </p>
          <div className="mt-8">
            <Button
              size="lg"
              render={<Link href="/auth" />}
              className="group relative h-10 px-6 text-[13px] font-medium text-white dark:text-white"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.546 0.245 262.881), oklch(0.488 0.243 264.376))',
                boxShadow:
                  '0 1px 3px oklch(0.488 0.243 264.376 / 0.3), 0 4px 12px oklch(0.488 0.243 264.376 / 0.15), inset 0 1px 0 oklch(0.7 0.15 260 / 0.2)',
              }}
            >
              Get Started Free
              <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FOOTER                                                              */}
      {/* ================================================================== */}
      <footer className="border-t border-border/30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <LogoMark className="h-4 w-4" />
            <span>&copy; {new Date().getFullYear()} ResumeForge</span>
          </div>
          <div className="text-[12px] text-muted-foreground/50">
            All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
