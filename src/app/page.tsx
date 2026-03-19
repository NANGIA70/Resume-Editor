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
  Upload,
  FileText,
  Wand2,
} from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';

/* ========================================================================== */
/*  Before/After Resume Visual                                                 */
/*  The centrepiece -- shows real resume content, not abstract bars.           */
/* ========================================================================== */

function ResumeBeforeAfter() {
  return (
    <div className="relative mx-auto grid max-w-5xl gap-6 lg:grid-cols-2 lg:gap-10">
      {/* Ambient glow behind the cards */}
      <div
        className="pointer-events-none absolute -inset-20 -z-10 opacity-15 blur-[100px] dark:opacity-30"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 50%, var(--brand-glow), transparent)',
        }}
      />

      {/* Transformation arrow between cards (desktop) */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:flex">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-brand/30 bg-background shadow-lg shadow-brand-glow">
          <ArrowRight className="h-5 w-5 text-brand" />
        </div>
      </div>

      {/* ---------- BEFORE ---------- */}
      <div
        className="animate-slide-in-left group relative overflow-hidden rounded-2xl border border-border/40 bg-muted/30 backdrop-blur-sm transition-all duration-500 hover:-translate-y-1 hover:border-border/60 hover:shadow-xl dark:bg-card/20 dark:backdrop-blur-xl"
        style={{ animationDelay: '0.6s' }}
      >
        {/* Subtle noise texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.02] dark:opacity-[0.04]"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")',
          }}
        />

        <div className="relative p-6 sm:p-8">
          {/* Badge */}
          <div className="mb-5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/20 bg-destructive/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-destructive dark:border-destructive/30 dark:bg-destructive/10">
              <AlertCircle className="h-3 w-3" aria-hidden="true" /> Before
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
              <TrendingUp className="h-3 w-3" aria-hidden="true" /> 38% match
            </div>
            <span className="text-[10px] text-muted-foreground/40">
              No keyword alignment. Low ATS score.
            </span>
          </div>
        </div>
      </div>

      {/* Mobile transformation arrow */}
      <div className="flex items-center justify-center lg:hidden">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-brand/30 bg-background shadow-md shadow-brand-glow">
          <ArrowRight className="h-4 w-4 rotate-90 text-brand" />
        </div>
      </div>

      {/* ---------- AFTER ---------- */}
      <div
        className="animate-slide-in-right group relative overflow-hidden rounded-2xl border border-brand/25 bg-brand-subtle backdrop-blur-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-glow dark:backdrop-blur-xl"
        style={{ animationDelay: '0.8s' }}
      >
        {/* Accent glow top-right */}
        <div className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full bg-brand/10 opacity-60 blur-3xl dark:bg-brand/20 dark:opacity-40" />

        <div className="relative p-6 sm:p-8">
          {/* Badge */}
          <div className="mb-5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-muted px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-brand-text">
              <Check className="h-3 w-3" aria-hidden="true" /> After
            </span>
            <span className="text-[11px] font-medium text-muted-foreground/50">
              Tailored for role
            </span>
          </div>

          {/* Resume content */}
          <div className="space-y-4 font-mono text-[11px] leading-relaxed sm:text-xs">
            {/* Name */}
            <div className="border-b border-brand/15 pb-3">
              <div className="text-sm font-semibold text-foreground/90">
                Alex Johnson
              </div>
              <div className="mt-0.5 text-muted-foreground/70">
                Senior Frontend Engineer
              </div>
            </div>

            {/* Experience section */}
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-brand-text">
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
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    <span>
                      Led migration of{' '}
                      <mark className="rounded-sm bg-brand-muted px-0.5 font-medium text-foreground/90">
                        React
                      </mark>{' '}
                      monolith to micro-frontends, reducing bundle size by{' '}
                      <span className="font-medium text-foreground/80">42%</span>
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    <span>
                      Improved{' '}
                      <mark className="rounded-sm bg-brand-muted px-0.5 font-medium text-foreground/90">
                        Core Web Vitals
                      </mark>{' '}
                      LCP from 4.2s to 1.1s across 3M+ monthly users
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    <span>
                      Mentored{' '}
                      <span className="font-medium text-foreground/80">4 engineers</span>
                      ; established{' '}
                      <mark className="rounded-sm bg-brand-muted px-0.5 font-medium text-foreground/90">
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
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-brand-text">
                Skills
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['React', 'TypeScript', 'Next.js', 'Node.js', 'AWS', 'CI/CD'].map(
                  (skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-brand-muted px-1.5 py-0.5 text-[10px] font-medium text-brand-text"
                    >
                      {skill}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Footer score */}
          <div className="mt-6 flex items-center gap-2.5 border-t border-brand/15 pt-4">
            <div className="flex h-6 items-center gap-1 rounded-md bg-success-muted px-2 text-[10px] font-semibold text-success-text">
              <Zap className="h-3 w-3" aria-hidden="true" /> 94% match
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
  },
  {
    icon: BookOpen,
    title: 'Experience Bank',
    description:
      'Store every bullet, achievement, and metric across your career. Pull the perfect ones into any resume with one click.',
  },
  {
    icon: BarChart3,
    title: 'ATS Scoring',
    description:
      'Real-time scoring shows exactly how well your resume matches each role. Optimize before you hit apply.',
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    description:
      'Kanban pipeline tracks every application from saved to offer. Your entire job search, organized in one place.',
  },
];

/* ========================================================================== */
/*  Landing Page                                                               */
/* ========================================================================== */

export default function LandingPage() {
  return (
    <div className="relative min-h-svh bg-background text-foreground">
      {/* ---- Atmospheric background layers ---- */}

      {/* Fine dot grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.025] dark:opacity-[0.05]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 0.5px, transparent 0.5px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Warm tint for light mode */}
      <div className="pointer-events-none fixed inset-0 bg-[#f8f7f4]/60 dark:bg-transparent" />

      {/* Noise texture overlay */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.015] dark:opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 512 512\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.65\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
        }}
      />

      {/* ================================================================== */}
      {/*  NAVIGATION                                                         */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-50 border-b border-border/30 bg-background/60 backdrop-blur-2xl backdrop-saturate-150">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
          >
            <LogoMark className="h-6 w-6" />
            <span className="font-display text-lg font-normal tracking-tight italic">
              ResumeForge
            </span>
          </Link>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="#features"
              className="hidden rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hidden rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground md:inline-block"
            >
              How It Works
            </a>
            <ThemeToggle className="h-8 w-8" />
            <Link
              href="/auth"
              className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Sign In
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-4 py-1.5 text-sm font-medium text-brand-foreground shadow-sm shadow-brand/20 transition-all hover:shadow-md hover:shadow-brand/30 hover:brightness-110 active:translate-y-px"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </nav>
      </header>

      {/* ================================================================== */}
      {/*  HERO SECTION                                                       */}
      {/* ================================================================== */}
      <section className="relative overflow-hidden">
        {/* Hero gradient glow */}
        <div
          className="animate-glow-pulse pointer-events-none absolute top-0 left-1/2 -z-10 h-[800px] w-[1200px] -translate-x-1/2"
          style={{
            background:
              'radial-gradient(ellipse at center, var(--brand-glow), transparent 70%)',
          }}
        />

        {/* Secondary accent glow */}
        <div className="pointer-events-none absolute -top-40 -right-40 -z-10 h-[600px] w-[600px] rounded-full opacity-[0.07] blur-[120px] dark:opacity-15 bg-brand" />

        <div className="mx-auto max-w-6xl px-5 pt-24 pb-16 sm:px-8 sm:pt-36 sm:pb-24">
          {/* Pill badge */}
          <div
            className="animate-fade-in-up mb-10 flex justify-center"
            style={{ animationDelay: '0.05s' }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-subtle px-4 py-1.5 text-xs font-medium text-brand-text backdrop-blur-sm transition-colors hover:border-brand/40">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-muted">
                <Sparkles className="h-3 w-3 text-brand-text" />
              </span>
              AI-powered resume tailoring
            </span>
          </div>

          {/* Headline -- editorial serif, large, expressive */}
          <h1
            className="animate-fade-in-up mx-auto max-w-4xl text-center font-display text-5xl leading-[1.1] tracking-tight sm:text-6xl md:text-7xl"
            style={{ animationDelay: '0.15s' }}
          >
            Your resume,{' '}
            <span className="bg-gradient-to-r from-brand via-chart-2 to-chart-1 bg-clip-text text-transparent">
              reforged
            </span>
            <br className="hidden sm:block" />
            {' '}for every opportunity
          </h1>

          {/* Subheadline */}
          <p
            className="animate-fade-in-up mx-auto mt-7 max-w-xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg"
            style={{ animationDelay: '0.25s' }}
          >
            Paste any job description. Get a tailored resume in seconds --
            with the right keywords, quantified impact, and a higher ATS score.
          </p>

          {/* Hero CTAs */}
          <div
            className="animate-fade-in-up mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
            style={{ animationDelay: '0.35s' }}
          >
            <Link
              href="/auth"
              className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-medium text-brand-foreground shadow-lg shadow-brand/25 transition-all duration-300 hover:shadow-xl hover:shadow-brand/35 hover:brightness-110 active:translate-y-px"
            >
              Start Tailoring -- Free
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border/60 bg-background/80 px-6 text-sm font-medium transition-all duration-300 hover:border-border hover:bg-accent dark:border-input dark:bg-input/20 dark:hover:bg-input/40"
            >
              See How It Works
            </a>
          </div>

          {/* Before / After visual */}
          <div className="mt-24 sm:mt-28">
            <ResumeBeforeAfter />
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  SOCIAL PROOF STRIP                                                  */}
      {/* ================================================================== */}
      <section className="border-y border-border/20">
        <div className="mx-auto grid max-w-4xl grid-cols-1 divide-y divide-border/20 px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
          {[
            { icon: Target, value: '10,000+', label: 'ATS-optimized resumes' },
            { icon: TrendingUp, value: '+47%', label: 'Average match improvement' },
            { icon: Zap, value: '<30s', label: 'Time to tailor' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center gap-1 py-8 text-center"
            >
              <stat.icon className="mb-1 h-4 w-4 text-brand/50" aria-hidden="true" />
              <span className="font-display text-2xl tracking-tight text-foreground sm:text-3xl">
                {stat.value}
              </span>
              <span className="text-sm text-muted-foreground">{stat.label}</span>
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
              'radial-gradient(ellipse 80% 60% at 50% 0%, var(--brand-subtle), transparent)',
          }}
        />

        <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-36">
          <div className="mx-auto mb-16 max-w-lg text-center">
            <h2 className="font-display text-3xl tracking-tight sm:text-4xl">
              Everything you need to land the interview
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              From tailoring to tracking, ResumeForge handles the entire
              application workflow.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                className="group relative overflow-hidden rounded-2xl border border-border/30 bg-card/40 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lg hover:shadow-brand-glow dark:bg-card/20 sm:p-9"
                style={{ animationDelay: `${0.1 * i}s` }}
              >
                {/* Gradient background on hover */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-subtle/0 to-brand-subtle/0 transition-all duration-500 group-hover:from-brand-subtle group-hover:to-brand-subtle/50" />

                <div className="relative">
                  {/* Icon */}
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-muted transition-colors duration-300 group-hover:bg-brand/20">
                    <feature.icon className="h-5 w-5 text-brand-text transition-colors duration-300" aria-hidden="true" />
                  </div>

                  <h3 className="font-display text-lg tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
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
      <section id="how-it-works" className="border-t border-border/20">
        <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-36">
          <div className="mx-auto mb-16 max-w-lg text-center">
            <h2 className="font-display text-3xl tracking-tight sm:text-4xl">
              Three steps. One perfect resume.
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              No more manual keyword stuffing. Let AI handle the heavy lifting.
            </p>
          </div>

          <div className="grid gap-12 sm:grid-cols-3 sm:gap-8">
            {[
              {
                step: '01',
                icon: Upload,
                title: 'Upload your resume',
                description:
                  'Import your existing resume or build one from scratch. Every bullet is stored in your experience bank.',
              },
              {
                step: '02',
                icon: FileText,
                title: 'Paste the job description',
                description:
                  'Drop in any JD. Our AI identifies required skills, keywords, and qualifications instantly.',
              },
              {
                step: '03',
                icon: Wand2,
                title: 'Get a tailored version',
                description:
                  'Review AI-suggested rewrites with keyword highlights and ATS scoring. Accept, edit, or regenerate.',
              },
            ].map((item, i) => (
              <div key={item.step} className="relative text-center sm:text-left">
                {/* Connector line between steps (desktop) */}
                {i < 2 && (
                  <div className="pointer-events-none absolute top-6 left-[calc(50%+2rem)] hidden h-px w-[calc(100%-4rem)] bg-gradient-to-r from-brand/25 to-brand/5 sm:block" />
                )}

                {/* Step number + icon */}
                <div className="mb-5 flex flex-col items-center gap-3 sm:flex-row">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-muted">
                    <item.icon className="h-5 w-5 text-brand-text" aria-hidden="true" />
                  </div>
                  <span className="font-display text-4xl tracking-tighter text-brand/15 sm:text-5xl">
                    {item.step}
                  </span>
                </div>

                <h3 className="font-display text-lg tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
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
      <section className="border-t border-border/20">
        <div className="relative mx-auto max-w-6xl px-5 py-28 text-center sm:px-8 sm:py-36">
          {/* Background glow */}
          <div
            className="animate-glow-pulse pointer-events-none absolute inset-0 -z-10 opacity-10 blur-[120px] dark:opacity-20"
            style={{
              background:
                'radial-gradient(ellipse 50% 70% at 50% 50%, var(--brand-glow), transparent)',
            }}
          />

          <h2 className="font-display text-3xl tracking-tight sm:text-4xl md:text-5xl">
            Ready to stand out?
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base text-muted-foreground sm:text-lg">
            Join thousands of job seekers who tailor every application.
            Free to start, no credit card required.
          </p>
          <div className="mt-10">
            <Link
              href="/auth"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-8 text-sm font-medium text-brand-foreground shadow-lg shadow-brand/25 transition-all duration-300 hover:shadow-xl hover:shadow-brand/35 hover:brightness-110 active:translate-y-px"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FOOTER                                                              */}
      {/* ================================================================== */}
      <footer className="border-t border-border/20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-8 sm:px-8">
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <LogoMark className="h-4 w-4" />
            <span>&copy; {new Date().getFullYear()} ResumeForge</span>
          </div>
          <div className="text-xs text-muted-foreground/50">
            All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
