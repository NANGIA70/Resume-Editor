'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  BarChart3,
  Briefcase,
  ArrowRight,
  Check,
  AlertTriangle,
  Zap,
  Target,
  TrendingUp,
  Upload,
  FileText,
  Wand2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';

/* ========================================================================== */
/*  Scroll reveal hook                                                         */
/* ========================================================================== */

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    const targets = el.querySelectorAll('.reveal-on-scroll');
    targets.forEach((t) => observer.observe(t));

    return () => observer.disconnect();
  }, []);

  return ref;
}

/* ========================================================================== */
/*  Score Ring -- animated circular progress indicator                         */
/* ========================================================================== */

function ScoreRing({
  score,
  size = 52,
  strokeWidth = 4,
  className,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const isGood = score >= 70;

  return (
    <div className={`relative inline-flex items-center justify-center ${className ?? ''}`}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border"
        />
        {/* Filled arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={isGood ? 'text-success-text' : 'text-destructive'}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
            stroke: 'currentColor',
            transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      <span className={`absolute text-xs font-semibold ${isGood ? 'text-success-text' : 'text-destructive'}`}>
        {score}%
      </span>
    </div>
  );
}

/* ========================================================================== */
/*  Resume data for before/after carousel                                     */
/* ========================================================================== */

interface ResumeExample {
  id: string;
  role: string;
  scoreBefore: number;
  scoreAfter: number;
  before: {
    name: string;
    title: string;
    company: string;
    bullets: string[];
    skills: string[];
  };
  after: {
    name: string;
    title: string;
    company: string;
    bullets: { text: string; highlights: string[] }[];
    skills: string[];
  };
}

const resumeExamples: ResumeExample[] = [
  {
    id: 'swe',
    role: 'Software Engineer',
    scoreBefore: 52,
    scoreAfter: 91,
    before: {
      name: 'Alex Johnson',
      title: 'Senior Developer',
      company: 'TechCorp Inc.',
      bullets: [
        'Built and maintained web applications using React and Node.js',
        'Improved site performance and user experience across the platform',
        'Conducted code reviews and mentored junior engineers on best practices',
      ],
      skills: ['JavaScript', 'React', 'HTML/CSS', 'Node.js', 'Git', 'SQL'],
    },
    after: {
      name: 'Alex Johnson',
      title: 'Senior Developer',
      company: 'TechCorp Inc.',
      bullets: [
        {
          text: 'Led migration of React monolith to micro-frontends, reducing bundle size by 42% and improving LCP by 3.1s',
          highlights: ['React', 'micro-frontends', 'LCP'],
        },
        {
          text: 'Improved Core Web Vitals LCP from 4.2s to 1.1s across 3M+ monthly active users',
          highlights: ['Core Web Vitals', '3M+'],
        },
        {
          text: 'Mentored 4 engineers and established code review standards adopted across 3 product teams',
          highlights: ['code review', '3 product teams'],
        },
      ],
      skills: ['React', 'TypeScript', 'Next.js', 'Node.js', 'AWS', 'CI/CD'],
    },
  },
  {
    id: 'marketing',
    role: 'Marketing Manager',
    scoreBefore: 47,
    scoreAfter: 88,
    before: {
      name: 'Sarah Chen',
      title: 'Marketing Manager',
      company: 'GrowthLab Co.',
      bullets: [
        'Managed digital marketing campaigns across multiple channels',
        'Worked with design and content teams to create marketing materials',
        'Analyzed campaign performance and reported results to leadership',
      ],
      skills: ['Marketing Strategy', 'Content', 'Analytics', 'Social Media', 'Email', 'SEO'],
    },
    after: {
      name: 'Sarah Chen',
      title: 'Marketing Manager',
      company: 'GrowthLab Co.',
      bullets: [
        {
          text: 'Drove 156% increase in MQLs by launching targeted LinkedIn and Google Ads campaigns with $240K annual budget',
          highlights: ['156% increase in MQLs', '$240K annual budget'],
        },
        {
          text: 'Partnered with product and design to ship 12 landing pages, improving conversion rate from 2.1% to 5.8%',
          highlights: ['12 landing pages', 'conversion rate', '5.8%'],
        },
        {
          text: 'Built attribution model in HubSpot that tied $1.2M in pipeline to specific content campaigns',
          highlights: ['HubSpot', '$1.2M in pipeline'],
        },
      ],
      skills: ['Growth Marketing', 'HubSpot', 'Google Ads', 'A/B Testing', 'Attribution', 'SEO'],
    },
  },
  {
    id: 'data',
    role: 'Data Scientist',
    scoreBefore: 44,
    scoreAfter: 86,
    before: {
      name: 'Raj Patel',
      title: 'Data Scientist',
      company: 'InsightAI',
      bullets: [
        'Developed machine learning models for various business applications',
        'Performed data analysis and created visualizations for stakeholders',
        'Collaborated with engineering teams to deploy models to production',
      ],
      skills: ['Python', 'Machine Learning', 'SQL', 'TensorFlow', 'Pandas', 'Tableau'],
    },
    after: {
      name: 'Raj Patel',
      title: 'Data Scientist',
      company: 'InsightAI',
      bullets: [
        {
          text: 'Built churn prediction model (XGBoost) achieving 0.92 AUC, reducing customer churn by 18% ($3.2M annual impact)',
          highlights: ['XGBoost', '0.92 AUC', '$3.2M annual impact'],
        },
        {
          text: 'Designed real-time anomaly detection pipeline processing 2M+ events/day using PySpark and Kafka',
          highlights: ['PySpark', 'Kafka', '2M+ events/day'],
        },
        {
          text: 'Delivered executive dashboards in Looker that reduced decision cycle time from 2 weeks to 3 days',
          highlights: ['Looker', '3 days'],
        },
      ],
      skills: ['Python', 'XGBoost', 'PySpark', 'Kafka', 'Looker', 'MLOps'],
    },
  },
];

/* ========================================================================== */
/*  Before/After Carousel                                                      */
/* ========================================================================== */

function TransformationCarousel() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollTo = useCallback((index: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const child = container.children[index] as HTMLElement | undefined;
    if (child) {
      container.scrollTo({ left: child.offsetLeft - container.offsetLeft, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollLeft = container.scrollLeft;
      const width = container.offsetWidth;
      const index = Math.round(scrollLeft / width);
      setActiveIndex(Math.min(index, resumeExamples.length - 1));
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Role tabs */}
      <div className="mb-8 flex items-center justify-center gap-2">
        {resumeExamples.map((example, i) => (
          <button
            key={example.id}
            onClick={() => scrollTo(i)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 ${
              activeIndex === i
                ? 'bg-brand text-brand-foreground shadow-md shadow-brand/20'
                : 'border border-border bg-card/60 text-muted-foreground hover:border-brand/30 hover:text-foreground'
            }`}
            aria-label={`View ${example.role} example`}
          >
            {example.role}
          </button>
        ))}
      </div>

      {/* Scrollable container */}
      <div className="relative">
        {/* Navigation arrows */}
        <button
          onClick={() => scrollTo(Math.max(0, activeIndex - 1))}
          className={`absolute top-1/2 -left-4 z-20 hidden -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 p-2 shadow-lg backdrop-blur-sm transition-all hover:border-brand/40 hover:shadow-brand-glow lg:flex ${activeIndex === 0 ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
          aria-label="Previous example"
        >
          <ChevronLeft className="h-5 w-5 text-foreground" />
        </button>
        <button
          onClick={() => scrollTo(Math.min(resumeExamples.length - 1, activeIndex + 1))}
          className={`absolute top-1/2 -right-4 z-20 hidden -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 p-2 shadow-lg backdrop-blur-sm transition-all hover:border-brand/40 hover:shadow-brand-glow lg:flex ${activeIndex === resumeExamples.length - 1 ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
          aria-label="Next example"
        >
          <ChevronRight className="h-5 w-5 text-foreground" />
        </button>

        <div
          ref={scrollRef}
          className="carousel-scroll flex gap-6 overflow-x-auto px-4 pb-4 lg:px-0"
        >
          {resumeExamples.map((example) => (
            <div
              key={example.id}
              className="carousel-item flex w-full min-w-full flex-col gap-4 sm:gap-6 lg:flex-row lg:gap-8"
            >
              {/* BEFORE card */}
              <div className="group relative flex-1 overflow-hidden rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm transition-all duration-500 hover:-translate-y-0.5 hover:shadow-lg dark:bg-card/30">
                <div className="relative p-5 sm:p-7">
                  {/* Header */}
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/25 bg-destructive/8 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-destructive">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Before
                    </span>
                    <ScoreRing score={example.scoreBefore} size={44} strokeWidth={3.5} />
                  </div>

                  {/* Resume content */}
                  <div className="space-y-3 font-mono text-[11px] leading-relaxed sm:text-xs">
                    <div className="border-b border-border/40 pb-2.5">
                      <div className="text-sm font-semibold text-foreground/70">
                        {example.before.name}
                      </div>
                      <div className="mt-0.5 text-muted-foreground">
                        {example.before.title}
                        <span className="mx-1.5 text-border">|</span>
                        {example.before.company}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Experience
                      </div>
                      <ul className="space-y-1.5 text-muted-foreground">
                        {example.before.bullets.map((bullet, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/30" />
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Skills
                      </div>
                      <div className="text-muted-foreground">
                        {example.before.skills.join(', ')}
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-4 border-t border-border/30 pt-3">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Generic language. No metrics. Low keyword alignment.
                    </span>
                  </div>
                </div>
              </div>

              {/* AFTER card */}
              <div className="group relative flex-1 overflow-hidden rounded-2xl border border-brand/20 bg-brand-subtle backdrop-blur-sm transition-all duration-500 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-glow dark:bg-card/30 dark:backdrop-blur-xl">
                {/* Accent glow */}
                <div className="pointer-events-none absolute -top-16 -right-16 h-32 w-32 rounded-full bg-brand/10 opacity-60 blur-3xl dark:bg-brand/20" />

                <div className="relative p-5 sm:p-7">
                  {/* Header */}
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-text">
                      <Check className="h-3 w-3" aria-hidden="true" /> After
                    </span>
                    <ScoreRing score={example.scoreAfter} size={44} strokeWidth={3.5} />
                  </div>

                  {/* Resume content */}
                  <div className="space-y-3 font-mono text-[11px] leading-relaxed sm:text-xs">
                    <div className="border-b border-brand/15 pb-2.5">
                      <div className="text-sm font-semibold text-foreground">
                        {example.after.name}
                      </div>
                      <div className="mt-0.5 text-foreground/70">
                        {example.after.title}
                        <span className="mx-1.5 text-border">|</span>
                        {example.after.company}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-text">
                        Experience
                      </div>
                      <ul className="space-y-1.5 text-foreground/80">
                        {example.after.bullets.map((bullet, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                            <span>
                              {renderHighlightedText(bullet.text, bullet.highlights)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-text">
                        Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {example.after.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-brand-muted px-1.5 py-0.5 text-[10px] font-medium text-brand-text"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-4 flex items-center gap-2 border-t border-brand/15 pt-3">
                    <Zap className="h-3 w-3 text-success-text" aria-hidden="true" />
                    <span className="text-[10px] font-medium text-foreground/70">
                      Keywords matched. Quantified impact. Interview-ready.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dots */}
      <div className="mt-6 flex items-center justify-center gap-2">
        {resumeExamples.map((_, i) => (
          <button
            key={i}
            onClick={() => scrollTo(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              activeIndex === i ? 'w-6 bg-brand' : 'w-2 bg-border hover:bg-muted-foreground/40'
            }`}
            aria-label={`Go to example ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Render text with keyword highlights using <mark> tags */
function renderHighlightedText(text: string, highlights: string[]) {
  if (highlights.length === 0) return text;

  const parts: (string | { match: string })[] = [];
  let remaining = text;

  // Sort highlights by position of first occurrence in text
  const sorted = [...highlights].sort(
    (a, b) => remaining.indexOf(a) - remaining.indexOf(b)
  );

  for (const hl of sorted) {
    const idx = remaining.indexOf(hl);
    if (idx === -1) continue;
    if (idx > 0) parts.push(remaining.slice(0, idx));
    parts.push({ match: hl });
    remaining = remaining.slice(idx + hl.length);
  }
  if (remaining) parts.push(remaining);

  return (
    <>
      {parts.map((part, i) =>
        typeof part === 'string' ? (
          <span key={i}>{part}</span>
        ) : (
          <mark
            key={i}
            className="rounded-sm bg-brand-muted px-0.5 font-medium text-foreground"
          >
            {part.match}
          </mark>
        )
      )}
    </>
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
  const featuresRef = useScrollReveal();
  const howItWorksRef = useScrollReveal();
  const ctaRef = useScrollReveal();

  return (
    <div className="relative min-h-svh bg-background text-foreground">
      {/* Atmospheric background layers */}

      {/* Fine dot grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 0.5px, transparent 0.5px)`,
          backgroundSize: '24px 24px',
        }}
      />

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
      <header className="sticky top-0 z-50 border-b border-border/30 bg-background/70 backdrop-blur-2xl backdrop-saturate-150">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
          >
            <LogoMark className="h-7 w-7" />
            <span className="font-display text-lg font-normal tracking-tight italic">
              ResumeForge
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="#features"
              className="hidden rounded-lg px-3 py-1.5 text-sm text-foreground/70 underline-offset-4 transition-colors hover:text-foreground hover:underline sm:inline-block"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hidden rounded-lg px-3 py-1.5 text-sm text-foreground/70 underline-offset-4 transition-colors hover:text-foreground hover:underline md:inline-block"
            >
              How It Works
            </a>
            <ThemeToggle className="h-8 w-8" />
            <Link
              href="/auth"
              className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm text-foreground/70 transition-colors hover:bg-accent hover:text-foreground"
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

        <div className="mx-auto max-w-6xl px-5 pt-24 pb-16 sm:px-8 sm:pt-36 sm:pb-24">
          {/* Pill badge */}
          <div
            className="animate-fade-in-up mb-10 flex justify-center"
            style={{ animationDelay: '0.05s' }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand-subtle px-4 py-1.5 text-xs font-medium text-brand-text backdrop-blur-sm">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-muted">
                <Sparkles className="h-3 w-3 text-brand-text" />
              </span>
              AI-powered resume tailoring
            </span>
          </div>

          {/* Headline */}
          <h1
            className="animate-fade-in-up mx-auto max-w-4xl text-center font-display text-5xl leading-[1.08] tracking-tight sm:text-6xl md:text-[5.5rem]"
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
            className="animate-fade-in-up mx-auto mt-7 max-w-xl text-center text-base leading-relaxed text-foreground/70 sm:text-lg"
            style={{ animationDelay: '0.25s' }}
          >
            Paste any job description. Get a tailored resume in seconds
            with the right keywords, quantified impact, and a higher ATS score.
          </p>

          {/* Hero CTA */}
          <div
            className="animate-fade-in-up mt-12 flex flex-col items-center gap-4"
            style={{ animationDelay: '0.35s' }}
          >
            <Link
              href="/auth"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-8 text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/25 transition-all duration-300 hover:shadow-xl hover:shadow-brand/35 hover:brightness-110 active:translate-y-px"
            >
              Start Tailoring for Free
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              See how it works
              <ArrowRight className="h-3 w-3" />
            </a>
          </div>

          {/* Before/After carousel */}
          <div
            className="animate-fade-in-up mt-24 sm:mt-28"
            style={{ animationDelay: '0.55s' }}
          >
            <TransformationCarousel />
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  SOCIAL PROOF STRIP                                                  */}
      {/* ================================================================== */}
      <section className="border-y border-border/30">
        <div className="mx-auto grid max-w-4xl grid-cols-1 divide-y divide-border/30 px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
          {[
            { icon: Target, value: '10,000+', label: 'ATS-optimized resumes' },
            { icon: TrendingUp, value: '+47%', label: 'Average match improvement' },
            { icon: Zap, value: '<30s', label: 'Time to tailor' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center gap-1.5 py-8 text-center"
            >
              <stat.icon className="mb-1 h-4 w-4 text-brand" aria-hidden="true" />
              <span className="font-display text-2xl tracking-tight text-foreground sm:text-3xl">
                {stat.value}
              </span>
              <span className="text-sm text-foreground/65">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FEATURES                                                            */}
      {/* ================================================================== */}
      <section id="features" className="relative" ref={featuresRef}>
        {/* Subtle gradient backdrop */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-30 dark:opacity-50"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 0%, var(--brand-subtle), transparent)',
          }}
        />

        <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-36">
          <div className="reveal-on-scroll mx-auto mb-16 max-w-lg text-center">
            <h2 className="font-display text-3xl tracking-tight sm:text-4xl md:text-5xl">
              Everything you need to land the interview
            </h2>
            <p className="mt-4 text-base leading-relaxed text-foreground/65">
              From tailoring to tracking, ResumeForge handles the entire
              application workflow.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                className="reveal-on-scroll group relative overflow-hidden rounded-2xl border border-border/40 bg-card/50 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lg hover:shadow-brand-glow dark:bg-card/20 sm:p-9"
                style={{ transitionDelay: `${0.08 * i}s` }}
              >
                {/* Hover gradient */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-subtle/0 to-brand-subtle/0 transition-all duration-500 group-hover:from-brand-subtle group-hover:to-brand-subtle/50" />

                <div className="relative">
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-muted transition-colors duration-300 group-hover:bg-brand/20">
                    <feature.icon className="h-5 w-5 text-brand-text" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">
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
      <section id="how-it-works" className="border-t border-border/30" ref={howItWorksRef}>
        <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-36">
          <div className="reveal-on-scroll mx-auto mb-16 max-w-lg text-center">
            <h2 className="font-display text-3xl tracking-tight sm:text-4xl md:text-5xl">
              Three steps to a perfect resume
            </h2>
            <p className="mt-4 text-base leading-relaxed text-foreground/65">
              No more manual keyword stuffing. Let AI handle the heavy lifting.
            </p>
          </div>

          {/* Steps as flex row with explicit connectors between them */}
          <div className="flex flex-col gap-16 sm:flex-row sm:gap-0">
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
            ].flatMap((item, i, arr) => {
              const step = (
                <div
                  key={item.step}
                  className="reveal-on-scroll flex-1 text-center sm:text-left"
                  style={{ transitionDelay: `${0.12 * i}s` }}
                >
                  {/* Step icon + number */}
                  <div className="mb-5 flex flex-col items-center gap-3 sm:flex-row">
                    <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-muted">
                      <item.icon className="h-5 w-5 text-brand-text" aria-hidden="true" />
                    </div>
                    <span className="font-display text-4xl tracking-tighter text-brand/20 sm:text-5xl">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="font-display text-xl tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-foreground/65">
                    {item.description}
                  </p>
                </div>
              );

              // Add connector dashes between steps (not after the last one)
              if (i < arr.length - 1) {
                const connector = (
                  <div
                    key={`connector-${i}`}
                    className="hidden shrink-0 items-center gap-1 self-start pt-6 sm:flex"
                    style={{ width: '2.5rem' }}
                    aria-hidden="true"
                  >
                    <div className="h-[2px] flex-1 rounded-full bg-brand/25" />
                    <div className="h-[2px] flex-1 rounded-full bg-brand/20" />
                    <div className="h-[2px] flex-1 rounded-full bg-brand/15" />
                  </div>
                );
                return [step, connector];
              }
              return [step];
            })}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FINAL CTA                                                           */}
      {/* ================================================================== */}
      <section className="border-t border-border/30" ref={ctaRef}>
        <div className="relative mx-auto max-w-6xl px-5 py-28 text-center sm:px-8 sm:py-36">
          {/* Background glow */}
          <div
            className="animate-glow-pulse pointer-events-none absolute inset-0 -z-10 opacity-10 blur-[120px] dark:opacity-20"
            style={{
              background:
                'radial-gradient(ellipse 50% 70% at 50% 50%, var(--brand-glow), transparent)',
            }}
          />

          <div className="reveal-on-scroll">
            <h2 className="font-display text-3xl tracking-tight sm:text-4xl md:text-5xl">
              Ready to stand out?
            </h2>
            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-foreground/65 sm:text-lg">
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
        </div>
      </section>

      {/* ================================================================== */}
      {/*  FOOTER                                                              */}
      {/* ================================================================== */}
      <footer className="border-t border-border/30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-8 sm:px-8">
          <div className="flex items-center gap-2.5 text-sm text-foreground/65">
            <LogoMark className="h-4 w-4" />
            <span>&copy; {new Date().getFullYear()} ResumeForge</span>
          </div>
          <div className="text-xs text-foreground/65">
            All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
