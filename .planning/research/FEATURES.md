# Feature Research

**Domain:** Resume tailoring platform -- v2 product expansion (auth, dashboard, multi-resume, kanban tracker, premium UI, settings, experience dedup)
**Researched:** 2026-03-16
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete for a multi-user SaaS tool.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Email + password auth** | Every SaaS requires account creation; users expect it | MEDIUM | Auth.js v5 (NextAuth) with credentials provider. Requires password hashing (bcrypt), email validation, session management. Must add `users`, `accounts`, `sessions` tables to SQLite/Drizzle schema |
| **Google OAuth login** | Hybrid auth (social + email) converts 8.5% more users than single-method. Google is the dominant OAuth provider for professional tools | MEDIUM | Auth.js Google provider. Requires Google Cloud Console project, OAuth consent screen, client ID/secret. Token refresh handling included in Auth.js |
| **Session persistence** | Users expect to stay logged in across browser sessions | LOW | Auth.js JWT strategy (stateless, no session table needed for basic usage) or database sessions. JWT is simpler with SQLite |
| **Protected routes** | Authenticated pages must redirect to login when unauthenticated | LOW | Next.js middleware + Auth.js `auth()` helper. Wrap all routes except landing page and auth pages |
| **Dashboard home screen** | Every multi-feature SaaS has a hub page; users expect an overview upon login | HIGH | Stats cards (resume count, application count, avg match score), quick actions ("New Resume", "New Application"), and application pipeline summary. Requires aggregation queries across resumes, applications, and tailoring history |
| **Resume card grid (Resume Bank)** | Users managing multiple resumes expect visual cards with name, date, and status. Teal, Huntr, and all competitors offer this | MEDIUM | Card layout showing resume name, last edited date, ATS score badge. Actions per card: Edit, Duplicate, Delete, Tailor for JD. Requires `resumes` table in DB -- currently the single resume lives in Zustand client state only |
| **Create/upload additional resumes** | Multi-resume management requires creating new resumes without losing existing ones | MEDIUM | Extend existing onboarding flow (upload .tex/.zip/PDF or start from template) to save each resume to DB per user. The upload/parse pipeline already exists and works; needs a DB persistence layer wrapping it |
| **Application tracker with kanban columns** | Visual pipeline is the expected UX for job application tracking. Teal, Huntr, ApplyArc, and Built In all use kanban as their primary view | HIGH | Columns: Saved, Applied, Phone Screen, Onsite, Offer, Rejected. Drag-and-drop between columns using `@dnd-kit` (already installed and used extensively in the editor). Requires `applications` table with status enum, linked resume ID, linked JD ID, company name, role title, notes, and timestamps |
| **Application card with essential info** | Each kanban card needs company, role, status, and score at a glance. Industry standard from Teal/Huntr | MEDIUM | Card component showing company name, role title, match score badge, last activity date. Click to expand full details panel |
| **Dark mode** | 82% of mobile users use dark mode; table stakes for modern SaaS since 2024. Without it, the app feels outdated compared to competitors | HIGH | Full theme system using Tailwind CSS `dark:` variant + CSS custom properties. Must audit every existing component (editor, experience bank, JD page, all modals/dialogs). shadcn/ui has built-in dark mode support via `next-themes`. Requires systematic color token replacement across the entire component library |
| **Light mode (default)** | Must work alongside dark mode; some users and many document-editing contexts prefer light backgrounds | LOW | Already the current state. Ensure it remains polished and intentional after dark mode additions. Not just "the default" but a designed theme |
| **System theme detection** | Users expect "follow system" as a third option alongside explicit light/dark | LOW | `next-themes` provides this out of the box with the `system` setting and `useTheme` hook |
| **Theme toggle** | Visible, accessible toggle for switching between dark/light/system themes | LOW | Button in header/sidebar nav with sun/moon/monitor icon. `next-themes` `useTheme` hook handles the logic. Must be accessible (keyboard navigable, labeled) |
| **Settings page: profile** | Users expect to see and edit their account info (name, email, avatar) | LOW | Form with name, email display (readonly if OAuth), optional avatar. Link to password change if using email auth |
| **Settings page: API key** | App uses Claude API via user-provided key. Users need a place to enter/update it | MEDIUM | Encrypted storage of API key in DB (AES-256 or similar, not plaintext). Show masked key (`sk-...****`), allow update/revoke. Currently the key is likely in `.env` -- must migrate to per-user encrypted storage |
| **Settings page: theme preference** | Users expect to control dark/light/system preference and have it persist | LOW | Stored in localStorage via `next-themes` + optional DB sync for cross-device consistency |
| **Settings page: defaults** | Power users want to set default template and tailoring intensity | LOW | Store in user profile row. Default template ID and default tailoring intensity level |
| **Landing page with CTA** | Public-facing apps need a marketing page before the auth wall. First impression for new visitors | MEDIUM | Hero section with clear value proposition, before/after resume visual or interactive demo, "Get Started" CTA leading to auth. Must be visually premium. Dark mode compatible from day one. Should load fast (no auth-dependent data) |
| **Navigation structure** | Multi-page app with 5+ sections needs persistent nav. Current ad-hoc header links do not scale | MEDIUM | Sidebar nav (persistent left) with items: Dashboard, Resumes, Applications, Experience Bank, Settings. Active state indicators, user avatar at bottom, collapse to icons on mobile. Replaces current header-based navigation |
| **Logout** | Users expect to sign out | LOW | Auth.js `signOut()`. Clear session, redirect to landing page |

### Differentiators (Competitive Advantage)

Features that set ResumeForge apart from Teal, Huntr, and ApplyArc. Not required for launch, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Activity feed on dashboard** | Most resume builders show static card grids. A chronological activity feed ("Tailored resume for Google SWE 2h ago", "Match score improved to 87%", "Moved application to Interview stage") makes the dashboard feel alive and actionable. Teal does not have this | MEDIUM | Requires activity logging -- write events to an `activity_log` table on key actions (resume create/edit, tailor, application status change, score improvement). Display as reverse-chronological feed with relative timestamps and action icons |
| **Application pipeline summary on dashboard** | Visual count of applications per stage (Saved: 5, Applied: 12, Interview: 3, Offer: 1) at a glance. Horizontal pipeline bar or badge row. Teal shows this but most resume-focused tools do not | LOW | Aggregate query on applications table grouped by status. Simple UI component. Low cost, high visual impact |
| **Resume tabs in editor** | Quick-switch between open resumes without leaving the editor context. Browser-tab metaphor. No competitor does this well -- they all navigate away to a list view | MEDIUM | Tab bar component above editor. Load/save resume state on tab switch. Need unsaved-changes warning dialog. Memory management if multiple large resumes are loaded simultaneously |
| **Experience bank dedup + bullet merging** | When users parse multiple resumes over time, the same experience entry appears with slightly different bullet wording. Auto-detecting near-duplicates and offering intelligent merge saves tedious manual cleanup. Completely unique to ResumeForge -- no competitor has an experience bank, let alone dedup | HIGH | Semantic similarity detection: fuzzy matching on title+organization+date range for entry-level dedup, plus string distance (Levenshtein) or AI embedding similarity for bullet-level dedup. Merge UI showing side-by-side comparison with "keep left / keep right / keep both / merge" options. Could use Claude API for intelligent merge suggestions when bullets are semantically similar but worded differently |
| **Match score on application cards** | Showing the ATS match score directly on kanban cards lets users visually prioritize which applications need resume improvement. Competitors show scores only inside the resume builder, not on the tracker | LOW | Scoring infrastructure already exists. Store the match score on the application record when a tailored resume is linked, and render a small badge on the kanban card |
| **"Tailor for JD" quick action from Resume Bank** | One-click from a resume card directly into the tailoring flow with that resume pre-loaded. Reduces navigation friction (currently: go to JD page, paste JD, then tailor against the single loaded resume) | LOW | Button on resume card that navigates to `/jd?resumeId=xyz`. Existing tailoring flow picks up the selected resume from the URL param and loads it |
| **Stats cards with trends** | Dashboard showing not just current counts but directional trends ("+3 applications this week", "avg score up 5 points since last month") creates motivational momentum | MEDIUM | Requires date-based aggregate queries comparing current period to previous period. Weekly or monthly granularity sufficient |
| **Application notes and status timeline** | Per-application notes (interview prep, contact info, salary data) with a chronological timeline of all status changes. Huntr and Teal both offer this | MEDIUM | Notes text field on application record + `application_events` table logging every status change with timestamp and optional note. Timeline UI within application detail/drawer view |
| **Empty state guidance** | When dashboard, resume bank, or applications board is empty, show contextual CTAs ("Upload your first resume", "Start tracking applications") with illustrations instead of blank screens. Proven to improve activation rates by 25-40% | LOW | Conditional rendering with SVG illustration + prominent CTA button. One empty state component per major section. Low effort, high polish impact |
| **Keyboard shortcuts / command palette** | Quick navigation (Cmd+K), editor shortcuts, kanban movement. Developer-focused audience particularly values keyboard-driven workflows | MEDIUM | Command palette component (shadcn/ui has `cmdk` integration). Register shortcuts for common actions (new resume, new application, toggle theme, search). Can be added incrementally after core features stabilize |
| **Password reset via email** | Standard auth feature for email+password users. Users forget passwords | MEDIUM | Token-based email reset flow. Requires transactional email service (Resend is lightweight and dev-friendly). Can defer to v2.1 if Google OAuth is positioned as primary auth method |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems for this specific project scope.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Real-time collaboration / resume sharing** | Users want to share resumes with mentors or career coaches for feedback | Massive architectural complexity (WebSocket sync, conflict resolution, permissions, real-time cursors). Not core value for a resume tailoring tool. Would require moving from SQLite to a database that supports concurrent writes well | Export/download PDF for sharing. Add lightweight "share read-only link" (generate a UUID URL to a static snapshot) as a future v3 feature |
| **Chrome extension for job saving** | Teal's most praised feature; saves jobs from LinkedIn/Indeed with one click | Requires building and maintaining a browser extension across Chrome/Firefox, content script injection on frequently-changing job board DOMs, separate Chrome Web Store review process. Extremely high maintenance for the value delivered | Manual JD paste (already built). AI can auto-extract company name and role title from pasted JD content. Add URL field on application card for reference |
| **Email notifications / follow-up reminders** | "Follow up within 7 days" reminders are a top feature in dedicated trackers like Huntr | Requires email infrastructure (SMTP/API delivery, bounce handling, CAN-SPAM unsubscribe compliance, scheduling). For a tool expanding from personal use to small user base, the complexity-to-value ratio is poor | In-app indicators on dashboard: "Stale applications" highlight on kanban cards (e.g., amber badge for "Applied 14+ days ago, no update"). Visual urgency without email infrastructure |
| **Calendar integration** | Users want interview dates synced to Google Calendar automatically | OAuth scope expansion beyond profile, Google Calendar API integration, timezone edge cases, recurring events, permission revocation handling. Very high effort for a secondary feature | Date fields on application cards. Users manage their own calendar. Defer to v3+ only if user demand is strong |
| **Custom kanban columns** | Power users want to rename, reorder, or add their own pipeline stages | Complicates data model significantly (dynamic column enum vs. fixed), breaks aggregate queries on dashboard, makes pipeline summary unreliable, and introduces column-ordering persistence per user | Fixed 6 columns covering the standard job search pipeline: Saved, Applied, Phone Screen, Onsite, Offer, Rejected. These cover 99% of real workflows. If a stage doesn't apply, users skip it |
| **Resume template marketplace** | Users want dozens of template options, especially visually distinctive ones | Template creation and curation is a content problem, not a software problem. Each new template must support dark mode, WCAG accessibility, and LaTeX compilation correctly. Maintenance scales linearly with template count | Ship with 3-5 polished, ATS-optimized templates. Support raw LaTeX for users who want fully custom formatting (already built in v1). Expand templates slowly based on real user requests |
| **Social login beyond Google (GitHub, LinkedIn, Apple)** | More login options seem better for conversion | Each OAuth provider adds configuration, maintenance, token refresh logic, and edge cases. LinkedIn OAuth requires LinkedIn Business page and is notoriously unreliable. Apple requires Apple Developer Program membership ($99/yr) | Email + Google covers 95%+ of the target professional audience. Add more providers only if data shows abandonment at auth |
| **Offline mode / PWA** | Users want to edit resumes without internet | Service worker complexity, sync conflict resolution when reconnecting, LaTeX compilation requires server-side pdflatex. The app is inherently online: AI features, PDF compilation, and data persistence all require network | Fast initial load, responsive UI. Graceful degradation when offline (show cached data, queue edits, show "reconnecting" state). Not a full offline mode |
| **Billing / payment system** | Natural next step for a SaaS product | Explicitly out of scope per PROJECT.md until public launch. Stripe integration adds PCI DSS awareness requirements, webhook handling, plan management UI, invoice generation, refund flows | Free for now. Architect user model to support future plan tiers (add nullable `plan` and `planExpiresAt` fields to users table) but do not implement any billing logic |
| **AI chatbot for iterative refinement** | Conversational "make it more technical" commands | Already explicitly out of scope in PROJECT.md. Would require fundamentally different prompt engineering, conversation state management, and a chat UI alongside the existing editor. The structured intensity-level + accept/reject inline diff approach is a superior UX for systematic resume editing | Current 4-intensity tailoring with per-suggestion accept/reject remains the core interaction model |

## Feature Dependencies

```
[Auth (email + Google OAuth)]
    |
    +--requires--> [Users + accounts + sessions DB tables]
    |                   |
    |                   +--enables--> [Resume Bank (multi-resume, per-user)]
    |                   |                 |
    |                   |                 +--enables--> [Resume tabs in editor]
    |                   |                 |
    |                   |                 +--enables--> ["Tailor for JD" quick action per resume]
    |                   |                 |
    |                   |                 +--enables--> [Experience bank dedup] (needs multiple parsed resumes)
    |                   |
    |                   +--enables--> [Application Tracker (kanban)]
    |                   |                 |
    |                   |                 +--requires--> [JD Bank (already exists in v1)]
    |                   |                 |
    |                   |                 +--requires--> [Resume Bank] (link resume variant to application)
    |                   |
    |                   +--enables--> [Dashboard]
    |                   |                 |
    |                   |                 +--requires--> [Resume Bank] (resume count, avg scores)
    |                   |                 |
    |                   |                 +--requires--> [Application Tracker] (pipeline stage counts)
    |                   |                 |
    |                   |                 +--enhanced-by--> [Activity feed] (activity_log table)
    |                   |
    |                   +--enables--> [Settings page] (per-user preferences)
    |                   |
    |                   +--enables--> [API key per-user encrypted storage]
    |
    +--independent--> [Landing page] (no auth required; sits before auth wall)

[Dark/Light mode + theme system]
    |
    +--independent--> (can be built in parallel with any feature)
    +--requires--> [ThemeProvider wrapping root layout]
    +--requires--> [Audit + update all existing v1 components for dark: classes]
    +--enhanced-by--> [Settings: theme preference persistence]

[Navigation structure (sidebar)]
    |
    +--requires--> [Auth] (show/hide nav based on auth state, display user info)
    +--required-by--> [Dashboard, Resume Bank, Applications, Experience Bank, Settings]
    +--should-be-built-alongside--> [Dark/Light mode] (nav is visible on every page)
```

### Dependency Notes

- **Auth is the foundational dependency.** Every per-user feature (resume bank, applications, dashboard, settings) depends on having a user identity. Auth + DB schema must be the first thing built in v2.
- **Resume Bank requires Auth + DB migration.** Currently the single resume lives in Zustand client state. Must migrate to server-persisted, user-scoped storage. This is the biggest architectural shift from v1.
- **Application Tracker requires both Resume Bank and JD Bank.** Each application links a specific resume variant to a specific JD. Both must be persisted in DB before applications can reference them via foreign keys.
- **Dashboard requires Resume Bank + Application Tracker.** Stats and pipeline summary aggregate data from both. Building dashboard before the data sources exist would show empty states only.
- **Activity feed is an enhancement to Dashboard, not a prerequisite.** Dashboard can launch with stats + pipeline summary. Activity feed adds engagement but requires an `activity_log` table and logging instrumentation across all features.
- **Dark mode is technically independent but strategically early.** Building the theme system early means all subsequently-built v2 pages and components (dashboard, kanban, settings, nav) are theme-aware from the start. Building it late means retrofitting every new component, which is more expensive.
- **Experience dedup requires Resume Bank maturity.** Dedup becomes meaningful only after users have parsed multiple resumes and seeded the experience bank from different sources. Build after Resume Bank is stable and users are actively importing multiple resumes.
- **Navigation structure is foundational for v2 UX.** Must be built early (alongside or immediately after auth) since every new v2 page (dashboard, resume bank, applications, settings) needs consistent navigation. Current header links do not scale.

## MVP Definition

### Launch With (v2.0 Core)

The minimum set of features needed to deliver the "complete product experience" milestone goal.

- [ ] **Auth (email + Google OAuth)** -- Gating requirement for all per-user functionality
- [ ] **Users/accounts/sessions DB schema** -- Foundation for all v2 data
- [ ] **Landing page** -- First impression; marketing + CTA before auth wall
- [ ] **Navigation structure (sidebar)** -- Every v2 page needs consistent nav
- [ ] **Dark + light mode with system detection** -- Table stakes for modern SaaS; build early so all new components are theme-aware from creation
- [ ] **Resume Bank (multi-resume card grid)** -- Core v2 value prop: migrate from single client-side resume to multi-resume DB-persisted storage with per-user scoping
- [ ] **Application Tracker (kanban board)** -- Core v2 value prop: visual job pipeline with drag-and-drop between 6 fixed stages
- [ ] **Dashboard (stats cards + pipeline summary + quick actions)** -- Home screen tying resume bank and application tracker together into a cohesive hub
- [ ] **Settings page (profile, API key, theme, defaults)** -- Users need to manage their account, enter their Claude API key, and set preferences
- [ ] **Resume tabs in editor** -- Enables the multi-resume workflow within the editor; quick-switching between open resumes

### Add After Core Stabilizes (v2.x)

Features to add once the core v2 is working, users are active, and data is accumulating.

- [ ] **Activity feed on dashboard** -- Requires activity logging infrastructure across all features; add after core features generate events to log
- [ ] **Experience bank dedup + bullet merging** -- Requires multiple resumes parsed over time; careful merge UX design needed. Most complex v2 feature
- [ ] **Application notes + status timeline** -- Enriches kanban cards after users actively track applications
- [ ] **Dashboard stats with trends** -- Meaningful only after enough data accumulates (2+ weeks of usage) to show comparisons
- [ ] **Empty state guidance** -- Polish pass: add contextual CTAs to all empty-state views
- [ ] **Keyboard shortcuts / command palette** -- Add once navigation patterns and feature set stabilize
- [ ] **Password reset via email** -- Google OAuth serves as fallback initially; add email-based reset when user base grows

### Future Consideration (v3+)

Features to defer until product-market fit is clear.

- [ ] **Share resume via read-only link** -- Useful but not core; add when users request sharing capability
- [ ] **In-app notification system** -- Replace stale-application visual indicators with proper notifications when complexity is warranted
- [ ] **Template expansion** -- Add templates only based on actual user requests, not speculation
- [ ] **Billing/payments (Stripe)** -- Explicitly deferred per project constraints
- [ ] **Additional OAuth providers (GitHub, LinkedIn, Apple)** -- Only if auth abandonment data shows demand
- [ ] **Mobile-responsive redesign** -- Web-first per constraints; improve mobile experience based on analytics

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority | Depends On |
|---------|------------|---------------------|----------|------------|
| Auth (email + Google OAuth) | HIGH | MEDIUM | P1 | Nothing (foundational) |
| Users/accounts/sessions DB schema | HIGH | LOW | P1 | Nothing (foundational) |
| Landing page | HIGH | MEDIUM | P1 | Nothing (independent) |
| Navigation sidebar | HIGH | MEDIUM | P1 | Auth (show user info) |
| Dark + light mode | HIGH | HIGH | P1 | Nothing (independent but build early) |
| Resume Bank (multi-resume) | HIGH | HIGH | P1 | Auth + DB schema |
| Application Tracker (kanban) | HIGH | HIGH | P1 | Auth + Resume Bank + JD Bank |
| Dashboard (stats + pipeline) | HIGH | MEDIUM | P1 | Resume Bank + Application Tracker |
| Settings page | MEDIUM | LOW | P1 | Auth |
| Resume tabs in editor | MEDIUM | MEDIUM | P1 | Resume Bank |
| Activity feed | MEDIUM | MEDIUM | P2 | Dashboard + logging infra |
| Experience bank dedup | MEDIUM | HIGH | P2 | Resume Bank (multiple resumes) |
| Application notes + timeline | MEDIUM | MEDIUM | P2 | Application Tracker |
| Password reset (email) | MEDIUM | MEDIUM | P2 | Auth + email service |
| Empty state guidance | MEDIUM | LOW | P2 | All major features (to know what states exist) |
| Stats trends | LOW | MEDIUM | P2 | Dashboard + accumulated data |
| Command palette / shortcuts | LOW | MEDIUM | P3 | Stable feature set |
| Share resume link | LOW | MEDIUM | P3 | Resume Bank |
| Template expansion | LOW | HIGH | P3 | Resume Bank + user feedback |

**Priority key:**
- P1: Must have for v2.0 launch -- these define the milestone
- P2: Should have, add in v2.x once core stabilizes and usage data accumulates
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | Teal | Huntr | ApplyArc | ResumeForge v2 (Our Approach) |
|---------|------|-------|----------|-------------------------------|
| **Auth** | Email + Google + Apple | Email + Google | Email + Google | Email + Google OAuth (sufficient for target audience) |
| **Multi-resume management** | Unlimited resumes (free tier); toggle content per version from single career history | Multiple versions; manual creation per version | Resume optimization per application | Resume Bank with visual cards; full independent editor per resume; shared content via experience bank |
| **Kanban tracker** | Basic kanban: Saved/Applied/Interview/Offer/Rejected | Clean kanban with notes, activities, and reminders | AI-enhanced kanban with 17 AI tools | 6-column kanban (Saved/Applied/Phone Screen/Onsite/Offer/Rejected); match score on cards; linked resume + JD; `@dnd-kit` drag-and-drop |
| **JD matching depth** | Keyword highlight + match score (surface-level) | Not built in to resume builder | AI job match analysis | 4-intensity AI tailoring + keyword extraction + ATS scoring + section-level deduction scoring + inline diffs. Far deeper than any competitor |
| **Dashboard** | Basic overview with resume count and job count | Application counts and basic stats | AI career coach dashboard | Stats cards + application pipeline visual + activity feed + quick actions. F-pattern information hierarchy |
| **Dark mode** | No | No | No | Full dark + light + system detection. Competitive advantage: none of these three direct competitors offer it |
| **Experience bank** | Career history stored per user but limited AI use | None | None | Dedicated experience bank with CRUD, auto-seeding from parsed resumes, AI-powered swap suggestions during tailoring, and dedup/merge across versions. Entirely unique |
| **Chrome extension** | Yes (40+ job boards) | Yes (popular feature) | Yes | No (out of scope). Manual JD paste with AI auto-extraction of company/role from content |
| **AI breadth** | Resume optimization, cover letters, interview prep, job matching | Basic AI suggestions for bullet rewriting | 17 AI tools, career coach, autofill | Focused depth: 4-intensity tailoring, inline diffs with accept/reject, explanation panels, experience bank swaps. Quality over quantity |
| **Settings** | Profile, integrations, billing | Basic profile | Profile, preferences | Profile, encrypted API key management, theme (dark/light/system), default template, default intensity |
| **Pricing** | Free tier + Teal+ ($29/mo) | Free (40 jobs) + Pro ($40/mo) | Free (10 AI/mo) + Pro ($19/mo) | Free (no billing in v2). Future tiered pricing when public launch |

**Competitive positioning:** ResumeForge does not compete on breadth of AI tools (no Chrome extension, no cover letters, no interview prep, no autofill). It competes on **depth of resume intelligence**: the experience bank, 4-intensity tailoring, inline diff annotations with accept/reject, ATS scoring with section-level deduction feedback, and explanation panels are significantly deeper than any competitor. v2 adds the **organizational and persistence layer** (auth, dashboard, multi-resume bank, kanban tracker) that transforms a powerful single-session tool into a daily-use job search platform. Dark mode support across all screens is an immediate visual differentiator against Teal, Huntr, and ApplyArc, none of which offer it.

## Sources

### Competitor Products Analyzed
- [Teal](https://www.tealhq.com/) -- All-in-one job search platform with resume builder + tracker
- [Huntr](https://huntr.co/) -- Resume tailor with inline accept/reject and job tracker
- [ApplyArc](https://applyarc.com/) -- AI-powered application tracker with 17 AI tools
- [Built In](https://builtin.com/) -- Job tracker with kanban + list views

### Market & Feature Research
- [Teal Review 2026 - Scoutify AI](https://scoutify.ai/blog/teal-review) -- Detailed feature breakdown
- [Best Resume Apps 2026 - Teal](https://www.tealhq.com/post/best-resume-apps) -- Market landscape
- [Best AI Resume Builders 2026 - Zapier](https://zapier.com/blog/best-resume-builder/) -- Feature comparison
- [Best Job Application Trackers - ApplyArc](https://applyarc.com/compare/best-job-application-trackers) -- Tracker comparison
- [Job Search Kanban Board Guide - ApplyArc](https://applyarc.com/blog/job-search-kanban-board) -- Kanban UX patterns
- [Kanban Board Features 2026 - Businessmap](https://businessmap.io/blog/best-kanban-board-features) -- Kanban best practices

### Design & UX Research
- [Dark Mode Design Trends 2025 - AlterSquare](https://altersquare.medium.com/dark-mode-design-trends-for-2025-should-your-startup-adopt-it-a7e7c8c961ab) -- Dark mode user expectations
- [Dark Mode vs Light Mode SaaS - Vivantio](https://www.vivantio.com/blog/dark-mode-vs-light-mode-for-saas/) -- Theme implementation guidance
- [SaaS Dashboard Design Trends - UITop](https://uitop.design/blog/design/top-dashboard-design-trends/) -- Dashboard patterns
- [SaaS Dashboard Design 2026 - SaaSFrame](https://www.saasframe.io/blog/the-anatomy-of-high-performance-saas-dashboard-design-2026-trends-patterns) -- Dashboard architecture
- [SaaS Settings UI Examples - SaaSFrame](https://www.saasframe.io/categories/settings) -- Settings page patterns
- [Designing Profile/Settings Pages - Medium](https://medium.com/design-bootcamp/designing-profile-account-and-setting-pages-for-better-ux-345ef4ca1490) -- Settings UX best practices

### Auth & Conversion Research
- [SaaS Authentication Strategies - BayTech](https://www.baytechconsulting.com/blog/saas-authentication-strategies-hybrid-login-security-data) -- Hybrid auth converts 8.5% more
- [SaaS Landing Page Best Practices 2026 - Fibr](https://fibr.ai/landing-page/saas-landing-pages) -- Landing page patterns
- [SaaS Landing Pages - Unbounce](https://unbounce.com/conversion-rate-optimization/the-state-of-saas-landing-pages/) -- Conversion data

---
*Feature research for: ResumeForge v2 product expansion*
*Researched: 2026-03-16*
