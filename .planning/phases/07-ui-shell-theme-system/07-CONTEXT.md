# Phase 7: UI Shell & Theme System - Context

**Gathered:** 2026-03-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Landing page for unauthenticated visitors, sidebar navigation shell for all authenticated pages, dark/light mode with system detection, theme toggle, and migration of all 34 files with hardcoded colors to semantic tokens. Does NOT include building the actual dashboard, resume bank, application tracker, or settings pages (those are Phases 8-10 — this phase creates placeholder/empty-state pages for them).

</domain>

<decisions>
## Implementation Decisions

### Landing page design
- Hero section with side-by-side before/after resume visual (static or subtle animation) showing a generic resume transformed into a tailored version with highlighted improvements
- Full navigation bar at top: Logo + section links (Features, etc.) + theme toggle + "Sign In" + "Get Started" buttons
- Below hero: 3-4 feature highlight cards (AI tailoring, experience bank, ATS scoring, application tracker) → final CTA
- Dark background by default with vibrant accent pops (blue/purple). Think Linear or Vercel. Premium, modern feel
- "Get Started" CTA links to /auth

### Sidebar navigation
- Collapsible sidebar: full labels by default, collapses to icon-only rail on user action
- On mobile: hidden behind hamburger, overlay when open
- Logo mark + "ResumeForge" text at top. When collapsed, only the mark shows. Links to /dashboard
- Nav items: Dashboard, Resumes, Applications, Experience Bank, Settings — all visible and clickable
- Unbuilt pages (Dashboard, Resumes, Applications, Settings) show styled "Coming soon" empty state
- Bottom of sidebar: user avatar + name + settings gear + theme toggle (sun/moon/monitor). Logout in dropdown on avatar click
- On the /editor route: sidebar auto-collapses to icon-only rail to maximize editor real estate

### Dark mode
- Default theme: system preference (respect OS dark/light setting via next-themes)
- Three-state toggle: Light → Dark → System (cycling sun → moon → monitor icons)
- Toggle placement: sidebar footer near user avatar (in the app); nav bar on the landing page
- Migrate ALL 34 files with hardcoded colors to semantic tokens (bg-background, text-foreground, border-border, etc.) — full sweep, not incremental
- globals.css already has .dark CSS variable block — extend it with complete token set

### Route structure
- `/` → Landing page (public, unauthenticated)
- `/auth` → Login/signup (public, from Phase 6)
- `/dashboard` → Home after login (empty state placeholder for now)
- `/editor` → Resume editor (existing, moved from /)
- `/resumes` → Resume bank (empty state placeholder, Phase 8)
- `/applications` → Kanban tracker (empty state placeholder, Phase 9)
- `/bank` → Experience bank (existing, already built)
- `/jd` → JD input page (existing, already built)
- `/settings` → Settings page (empty state placeholder, Phase 10)
- After login redirect: /dashboard
- All authenticated routes get the sidebar shell layout
- Update proxy.ts: / becomes public (landing page), all other routes stay protected

### Claude's Discretion
- Exact color palette and accent colors (within dark + premium direction)
- Landing page animations and visual flourishes
- Sidebar transition animations
- Icon library choice (lucide-react, heroicons, or inline SVG)
- Empty state illustration style
- Exact semantic token mapping for the 34-file color migration
- Responsive breakpoints for sidebar collapse

</decisions>

<specifics>
## Specific Ideas

- Landing page should feel like Linear or Vercel — dark, premium, with vibrant accent pops
- Auth page already has the premium feel (Phase 6) — landing page should match that tone
- Sidebar should feel like Linear's sidebar — clean, collapsible, icon-only rail when collapsed
- Editor page auto-collapses sidebar to thin icon rail to maximize editor + preview real estate
- Before/after resume visual is the hero's proof-of-value — should be immediately compelling

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/`: 15 shadcn/ui components (button, card, tabs, accordion, etc.) — use for landing page sections and empty states
- `src/app/globals.css`: Already has `.dark` CSS variable block with OKLCH values — extend, don't replace
- `src/app/auth/page.tsx`: Premium auth page design — match its visual style for consistency
- `src/lib/auth-client.ts`: useSession hook for auth state in sidebar (show user avatar, handle logout)

### Established Patterns
- Tailwind CSS with shadcn/ui convention (bg-background, text-foreground, etc.)
- Client components with 'use client' directive for interactive features
- Next.js App Router with `src/app/` directory

### Integration Points
- `src/app/layout.tsx`: Root layout — needs ThemeProvider wrapper (next-themes) and sidebar shell for authenticated routes
- `src/app/page.tsx`: Currently the editor — move to /editor, landing page takes over /
- `src/proxy.ts`: Route protection — update PUBLIC_PATHS to include / (landing page is now public)
- `src/app/bank/page.tsx`: Experience bank page — already exists, needs sidebar shell wrapper
- `src/app/jd/page.tsx`: JD page — already exists, needs sidebar shell wrapper

</code_context>

<deferred>
## Deferred Ideas

- Grounded quantification suggestions in analysis feedback — note for Phase 11 AI Enhancement (user's idea: instead of generic "add quantification", show a concrete rewrite of the actual bullet)

</deferred>

---

*Phase: 07-ui-shell-theme-system*
*Context gathered: 2026-03-18*
