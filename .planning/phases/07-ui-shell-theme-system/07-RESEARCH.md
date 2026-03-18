# Phase 7: UI Shell & Theme System - Research

**Researched:** 2026-03-18
**Domain:** UI layout, navigation, dark/light theming, CSS token migration
**Confidence:** HIGH

## Summary

Phase 7 transforms the application from a single-page editor into a multi-page SaaS product with three distinct zones: (1) a public landing page for unauthenticated visitors, (2) a sidebar-based navigation shell wrapping all authenticated pages, and (3) a complete dark/light/system theme system replacing 250 hardcoded color references across 41 files.

The project already has the essential CSS infrastructure in place -- `globals.css` defines both light and dark CSS variable sets in OKLCH color space, and shadcn/ui tokens (`bg-background`, `text-foreground`, `border-border`, etc.) are available. The primary work is: installing the shadcn sidebar component, wrapping authenticated routes in a shared layout with SidebarProvider, installing next-themes for theme persistence and FOUC prevention, building the landing page, creating route-level empty states for unbuilt pages, migrating all hardcoded Tailwind color classes to semantic tokens, and fixing the `@custom-variant` selector for correct specificity.

**Primary recommendation:** Use the shadcn/ui `Sidebar` component (`npx shadcn@latest add sidebar`) with `collapsible="icon"` for the navigation shell, `next-themes` with `attribute="class"` for theme persistence, and a systematic file-by-file sweep to replace all `bg-gray-*`, `text-gray-*`, `border-gray-*`, `bg-white`, `bg-blue-*`, `text-blue-*` etc. classes with their semantic equivalents.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Hero section with side-by-side before/after resume visual (static or subtle animation) showing a generic resume transformed into a tailored version with highlighted improvements
- Full navigation bar at top: Logo + section links (Features, etc.) + theme toggle + "Sign In" + "Get Started" buttons
- Below hero: 3-4 feature highlight cards (AI tailoring, experience bank, ATS scoring, application tracker) then final CTA
- Dark background by default with vibrant accent pops (blue/purple). Think Linear or Vercel. Premium, modern feel
- "Get Started" CTA links to /auth
- Collapsible sidebar: full labels by default, collapses to icon-only rail on user action
- On mobile: hidden behind hamburger, overlay when open
- Logo mark + "ResumeForge" text at top. When collapsed, only the mark shows. Links to /dashboard
- Nav items: Dashboard, Resumes, Applications, Experience Bank, Settings -- all visible and clickable
- Unbuilt pages (Dashboard, Resumes, Applications, Settings) show styled "Coming soon" empty state
- Bottom of sidebar: user avatar + name + settings gear + theme toggle (sun/moon/monitor). Logout in dropdown on avatar click
- On the /editor route: sidebar auto-collapses to icon-only rail to maximize editor real estate
- Default theme: system preference (respect OS dark/light setting via next-themes)
- Three-state toggle: Light -> Dark -> System (cycling sun -> moon -> monitor icons)
- Toggle placement: sidebar footer near user avatar (in the app); nav bar on the landing page
- Migrate ALL 34 files with hardcoded colors to semantic tokens -- full sweep, not incremental (actual count: 41 files, 250 occurrences)
- globals.css already has .dark CSS variable block -- extend it with complete token set
- Route structure: `/` landing, `/auth` login, `/dashboard` home, `/editor` existing editor, `/resumes` placeholder, `/applications` placeholder, `/bank` existing, `/jd` existing, `/settings` placeholder
- After login redirect: /dashboard
- All authenticated routes get the sidebar shell layout
- Update proxy.ts: / becomes public, all other routes stay protected

### Claude's Discretion
- Exact color palette and accent colors (within dark + premium direction)
- Landing page animations and visual flourishes
- Sidebar transition animations
- Icon library choice (lucide-react, heroicons, or inline SVG)
- Empty state illustration style
- Exact semantic token mapping for the 41-file color migration
- Responsive breakpoints for sidebar collapse

### Deferred Ideas (OUT OF SCOPE)
- Grounded quantification suggestions in analysis feedback -- note for Phase 11 AI Enhancement
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SHELL-01 | Landing page with value proposition, before/after example, and CTA | Landing page component structure, tw-animate-css for entrance animations, dark-first design pattern with OKLCH accent colors, route `/` setup |
| SHELL-02 | Sidebar navigation with Dashboard, Resumes, Applications, Experience Bank, Settings | shadcn/ui Sidebar component with SidebarProvider, collapsible="icon" mode, useSidebar hook for auto-collapse on /editor, Next.js route group layout pattern |
| SHELL-03 | Dark and light mode with system theme detection | next-themes ThemeProvider with attribute="class", system detection via enableSystem, @custom-variant fix, 41-file color token migration |
| SHELL-04 | Theme toggle accessible from navigation | Three-state cycling toggle using useTheme hook (theme/setTheme), Sun/Moon/Monitor icons from lucide-react, mounted guard for hydration safety |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next-themes | ^0.4.6 | Theme switching (dark/light/system) with FOUC prevention | De facto standard for Next.js dark mode; officially recommended by shadcn/ui; prevents flash of incorrect theme via blocking script; 7KB |
| shadcn/ui sidebar | latest (via `npx shadcn@latest add sidebar`) | Collapsible sidebar navigation with icon rail | Official shadcn/ui component; built-in icon collapse mode, mobile sheet fallback, keyboard shortcut (Cmd+B), cookie-based state persistence |

### Supporting (already installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | ^0.577.0 | Icons for sidebar nav, theme toggle, empty states | Use for all icons (LayoutDashboard, FileText, Kanban, BookOpen, Settings, Sun, Moon, Monitor, LogOut, Menu, ChevronLeft, ChevronRight) |
| tw-animate-css | ^1.4.0 | Landing page entrance animations | Hero fade-in, feature card stagger, CTA pulse |
| shadcn/ui (existing components) | ^4.0.2 | Card, Button, Badge, Separator, Tooltip | Landing page feature cards, empty state cards, sidebar menu buttons |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| shadcn/ui sidebar | Custom sidebar from scratch | Loses mobile sheet fallback, keyboard shortcut, icon collapse mode, CSS variable theming. Would take 2-3x longer to build and test |
| next-themes | Manual `document.documentElement.classList.toggle('dark')` | Must re-implement: localStorage persistence, system preference via matchMedia, FOUC prevention (blocking script), SSR hydration. Not worth it for 7KB |
| lucide-react | heroicons | Already installed in project; heroicons would add a new dependency for no benefit |

**Installation:**
```bash
# Install next-themes (the only new runtime package for this phase)
npm install next-themes

# Install shadcn sidebar component (generates files, does NOT add npm deps)
npx shadcn@latest add sidebar
```

**What `npx shadcn@latest add sidebar` generates (verified via dry-run):**
- `src/components/ui/sidebar.tsx` -- NEW (the main sidebar component)
- `src/components/ui/sheet.tsx` -- NEW (mobile overlay)
- `src/components/ui/skeleton.tsx` -- NEW (loading states)
- `src/hooks/use-mobile.ts` -- NEW (mobile detection hook)
- `src/components/ui/button.tsx` -- OVERWRITE (minor update)
- `src/components/ui/input.tsx` -- SKIP (identical)
- `src/components/ui/separator.tsx` -- SKIP (identical)
- `src/components/ui/tooltip.tsx` -- SKIP (identical)

## Architecture Patterns

### Recommended Route Structure
```
src/app/
  layout.tsx              # Root layout: ThemeProvider wrapper
  page.tsx                # Landing page (public)
  (auth)/
    auth/
      page.tsx            # Login/signup (existing, moved)
      verify/
        page.tsx          # Email verify (existing, moved)
  (app)/
    layout.tsx            # Sidebar shell layout: SidebarProvider + AppSidebar + SidebarInset
    dashboard/
      page.tsx            # Empty state placeholder
    editor/
      page.tsx            # Existing editor (moved from /)
    resumes/
      page.tsx            # Empty state placeholder
    applications/
      page.tsx            # Empty state placeholder
    bank/
      page.tsx            # Existing experience bank (moved)
    jd/
      page.tsx            # Existing JD page (moved)
    settings/
      page.tsx            # Empty state placeholder
```

**IMPORTANT ROUTE GROUP CONSIDERATION:** Using Next.js route groups `(auth)` and `(app)` changes the URL structure. The pages remain at `/auth`, `/dashboard`, `/editor`, etc. but each route group gets its own `layout.tsx`. The `(app)` group shares the sidebar layout; the `(auth)` group uses a centered layout without navigation. The landing page at `/` sits directly under `src/app/` (no group) since it has its own unique layout.

**Alternative approach (simpler, may be preferred):** Instead of route groups, use a single root layout and conditionally render the sidebar based on pathname. This avoids the complexity of route groups and file moves:

```
src/app/
  layout.tsx              # Root: ThemeProvider + conditional sidebar
  page.tsx                # Landing page (public, no sidebar)
  auth/page.tsx           # Login (no sidebar -- handled by conditional)
  dashboard/page.tsx      # Has sidebar
  editor/page.tsx         # Has sidebar (auto-collapsed)
  resumes/page.tsx        # Has sidebar
  applications/page.tsx   # Has sidebar
  bank/page.tsx           # Has sidebar (existing)
  jd/page.tsx             # Has sidebar (existing)
  settings/page.tsx       # Has sidebar
```

With this approach, the authenticated layout component wraps children when the route is authenticated. The sidebar component checks `usePathname()` to determine visibility.

### Pattern 1: ThemeProvider Setup
**What:** Wrap the entire app with next-themes ThemeProvider in root layout
**When to use:** One-time setup in root layout.tsx
**Example:**
```typescript
// src/app/layout.tsx
import { ThemeProvider } from '@/components/theme-provider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

```typescript
// src/components/theme-provider.tsx
'use client';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

### Pattern 2: Sidebar Shell Layout
**What:** Shared layout for all authenticated routes with collapsible sidebar
**When to use:** Wraps all pages under the authenticated route group
**Example:**
```typescript
// src/app/(app)/layout.tsx
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
```

### Pattern 3: Auto-Collapse Sidebar on /editor
**What:** Automatically collapse sidebar to icon rail when on editor route
**When to use:** Inside the AppSidebar component
**Example:**
```typescript
'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Sidebar, SidebarContent, SidebarHeader, SidebarFooter,
         SidebarRail, useSidebar } from '@/components/ui/sidebar';

function SidebarAutoCollapse() {
  const pathname = usePathname();
  const { setOpen } = useSidebar();

  useEffect(() => {
    if (pathname.startsWith('/editor')) {
      setOpen(false); // Collapse to icon rail
    }
  }, [pathname, setOpen]);

  return null; // Render nothing, just controls state
}

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarAutoCollapse />
      <SidebarHeader>{/* Logo */}</SidebarHeader>
      <SidebarContent>{/* Nav items */}</SidebarContent>
      <SidebarFooter>{/* User + theme toggle */}</SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
```

### Pattern 4: Three-State Theme Toggle
**What:** Cycling button: Light -> Dark -> System with icons
**When to use:** Sidebar footer and landing page nav bar
**Example:**
```typescript
'use client';
import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

const THEME_CYCLE = ['light', 'dark', 'system'] as const;
const THEME_ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    // Render placeholder to avoid hydration mismatch
    return <Button variant="ghost" size="icon" className="h-8 w-8" disabled />;
  }

  const currentIndex = THEME_CYCLE.indexOf(theme as typeof THEME_CYCLE[number]);
  const nextIndex = (currentIndex + 1) % THEME_CYCLE.length;
  const Icon = THEME_ICONS[theme as keyof typeof THEME_ICONS] ?? Monitor;

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8"
      onClick={() => setTheme(THEME_CYCLE[nextIndex])}
      aria-label={`Switch to ${THEME_CYCLE[nextIndex]} theme`}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}
```

### Pattern 5: Empty State Placeholder
**What:** Styled "Coming soon" placeholder for unbuilt pages
**When to use:** Dashboard, Resumes, Applications, Settings pages
**Example:**
```typescript
import { LayoutDashboard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function DashboardPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md text-center">
        <CardContent className="pt-8 pb-8">
          <LayoutDashboard className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h2 className="mt-4 text-xl font-semibold text-foreground">Dashboard</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your command center is coming soon. Stats, quick actions, and
            application pipeline -- all at a glance.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

### Anti-Patterns to Avoid
- **Hardcoded colors in new components:** Every new component must use semantic tokens (bg-background, text-foreground, border-border, bg-muted, text-muted-foreground, bg-card, etc.). Never use bg-gray-*, text-gray-*, bg-white, etc.
- **Theme state in Zustand:** next-themes owns theme state via localStorage. Do NOT add theme to Zustand stores -- it creates two sources of truth.
- **Rendering theme-dependent UI before mount:** The theme is `undefined` on the server. Always guard theme-dependent rendering with a `mounted` state to avoid hydration mismatches.
- **Using `resolvedTheme` for the toggle display:** Use `theme` (not `resolvedTheme`) to know if the user selected "system" vs "light" vs "dark". `resolvedTheme` tells you what "system" resolved to, which is useful for icons but not for showing which option is active.
- **Forgetting `suppressHydrationWarning` on `<html>`:** next-themes modifies the html element; without this prop, React will warn about hydration mismatch.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Collapsible sidebar with icon rail | Custom sidebar with CSS transitions | shadcn/ui `Sidebar` with `collapsible="icon"` | Mobile sheet fallback, keyboard shortcut (Cmd+B), CSS variable theming, tested accessibility, 10+ sub-components |
| Theme persistence + FOUC prevention | localStorage + matchMedia + blocking script | `next-themes` ThemeProvider | Flash prevention requires a blocking `<script>` injected before first paint; hydration-safe; handles all edge cases |
| Mobile sidebar overlay | Custom drawer/overlay component | shadcn/ui `Sheet` (auto-installed with sidebar) | Already included as sidebar dependency; handles touch gestures, backdrop, animation |
| System theme detection | `window.matchMedia('(prefers-color-scheme: dark)')` | next-themes `enableSystem` + `defaultTheme="system"` | Handles listener cleanup, SSR, initial state, localStorage override |

**Key insight:** The sidebar and theme toggle are the two most complex UI components in this phase. Both have well-tested, purpose-built solutions in the ecosystem. Building either from scratch would take 3-5x longer and miss edge cases (mobile gestures, FOUC, hydration, keyboard shortcuts).

## Common Pitfalls

### Pitfall 1: Flash of Incorrect Theme (FOUC)
**What goes wrong:** Page renders in light mode for a split second before switching to dark mode
**Why it happens:** React hydration renders server HTML first; theme from localStorage is only applied after JavaScript loads
**How to avoid:** Use next-themes (it injects a blocking script before React); set `attribute="class"` and `defaultTheme="system"` on ThemeProvider; add `suppressHydrationWarning` to `<html>`
**Warning signs:** Visible flash when refreshing page in dark mode

### Pitfall 2: @custom-variant Specificity Bug
**What goes wrong:** Dark mode styles unexpectedly override other utility classes because they have higher specificity
**Why it happens:** The current `globals.css` uses `@custom-variant dark (&:is(.dark *))` -- the `:is()` pseudo-class adds specificity `(0,1,0)`. The correct Tailwind v4 pattern uses `:where()` which has zero specificity
**How to avoid:** Change line 5 of `globals.css` from `@custom-variant dark (&:is(.dark *));` to `@custom-variant dark (&:where(.dark, .dark *));`
**Warning signs:** Dark mode styles winning over other classes when they shouldn't; inability to override dark: styles with other utilities
**Also note:** The `&:is(.dark *)` selector does NOT match the `.dark` element itself, only its descendants. The `:where(.dark, .dark *)` version correctly matches both.

### Pitfall 3: Hydration Mismatch on Theme-Dependent UI
**What goes wrong:** React throws "Text content did not match" or "Hydration failed" errors
**Why it happens:** Server renders `undefined` theme; client renders actual theme. Icons/text differ between server and client
**How to avoid:** Guard all theme-dependent rendering with `const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), []);` -- render a neutral placeholder until mounted
**Warning signs:** Console warnings about hydration, theme toggle showing wrong icon on initial load

### Pitfall 4: Color Migration Misses Breaking Dark Mode
**What goes wrong:** Some components look broken in dark mode -- white text on white background, invisible borders, etc.
**Why it happens:** A hardcoded `bg-white` or `text-gray-900` gets missed during migration; it's fine in light mode but invisible in dark mode
**How to avoid:** Systematic file-by-file sweep with a checklist. After migration, visually test EVERY page in both light and dark mode. Check both the main content area and any popovers/dropdowns/tooltips
**Warning signs:** Text disappearing, borders invisible, backgrounds blending in dark mode

### Pitfall 5: Email Template Color Pollution
**What goes wrong:** Someone tries to migrate colors in the email verification template
**Why it happens:** It shows up in the grep for hardcoded colors
**How to avoid:** EXCLUDE `src/lib/email/verification-template.ts` from the color migration. Email clients do not support CSS variables or Tailwind classes. The inline hex colors in the email template are intentional and correct.
**Warning signs:** Broken email rendering

### Pitfall 6: Editor Route Sidebar Conflict
**What goes wrong:** Sidebar takes up space on the editor page, reducing the split-pane editor/preview area
**Why it happens:** The editor was originally a full-width page. Adding a sidebar reduces available width
**How to avoid:** Auto-collapse sidebar to icon rail on /editor route (Pattern 3 above). The icon rail is only ~56px wide. The existing `react-resizable-panels` editor layout will adapt to the remaining width automatically since it uses flex layout
**Warning signs:** Editor panels feeling cramped, preview panel too narrow

### Pitfall 7: Sidebar Known Bug with Collapsible Submenus
**What goes wrong:** When sidebar is collapsed to icon view, collapsible submenus cannot expand
**Why it happens:** Known shadcn/ui bug (GitHub issue #5874)
**How to avoid:** Do NOT use collapsible SidebarGroup submenus within the sidebar. Use flat navigation items only (Dashboard, Resumes, Applications, Experience Bank, Settings). This is exactly what the CONTEXT.md specifies -- flat nav items, no nested submenus
**Warning signs:** Submenus not opening in collapsed state

### Pitfall 8: Moving Existing Pages Breaks Tests
**What goes wrong:** 714+ existing tests reference routes and components that have moved
**Why it happens:** Moving `page.tsx` from `src/app/` to `src/app/editor/` changes import paths; tests that navigate to `/` expect the editor but now get the landing page
**How to avoid:** When moving the editor page, update all test files that reference `/` to reference `/editor`. When moving the bank and JD pages into route groups, keep their paths stable. Plan the move carefully and batch-update test imports
**Warning signs:** Test failures mentioning "not found" or wrong component rendering

## Code Examples

### Semantic Token Mapping for Color Migration

The following mapping table shows how to replace hardcoded Tailwind colors with semantic tokens:

```
BACKGROUNDS:
  bg-white           -> bg-background    (or bg-card for card surfaces)
  bg-gray-50         -> bg-muted         (or bg-background for page backgrounds)
  bg-gray-100        -> bg-muted
  bg-gray-200        -> bg-muted

TEXT:
  text-gray-900      -> text-foreground
  text-gray-800      -> text-foreground
  text-gray-700      -> text-foreground   (or text-muted-foreground for secondary)
  text-gray-600      -> text-muted-foreground
  text-gray-500      -> text-muted-foreground
  text-gray-400      -> text-muted-foreground/70

BORDERS:
  border-gray-200    -> border-border
  border-gray-300    -> border-border
  border-gray-400    -> border-border

INTERACTIVE (accent colors -- need new CSS variables):
  bg-blue-50         -> bg-primary/10
  bg-blue-100        -> bg-primary/15
  bg-blue-600        -> bg-primary
  bg-blue-700        -> hover:bg-primary/90
  text-blue-600      -> text-primary
  text-blue-700      -> text-primary
  border-blue-300    -> border-primary/30
  border-blue-400    -> border-primary/40
  ring-blue-500      -> ring-primary

STATUS COLORS (keep as-is -- these are semantic):
  bg-red-500         -> keep (critical/error severity indicator)
  bg-amber-500       -> keep (warning severity indicator)
  bg-emerald-100     -> keep (success badge background)
  text-emerald-800   -> keep (success badge text)
  bg-red-100         -> keep (error badge background)
  text-red-800       -> keep (error badge text)
  bg-amber-100       -> keep (warning badge background)
  text-amber-800     -> keep (warning badge text)
  text-red-600       -> text-destructive
```

**IMPORTANT:** Status/severity colors (red for error, amber for warning, emerald for success) are already semantic in intent. These should be kept as hardcoded Tailwind colors OR new CSS variables should be created (`--success`, `--warning`, etc.) with appropriate light/dark values. Both approaches are valid; keeping them hardcoded is simpler since they look fine in both themes.

### CSS Variable Extensions for globals.css

The existing CSS variables cover the base shadcn/ui tokens well. Additional variables to consider for the premium dark landing page:

```css
:root {
  /* Existing variables stay as-is */

  /* Add accent color for landing page and interactive elements */
  --accent-blue: oklch(0.623 0.214 259.815);  /* Vibrant blue */
  --accent-purple: oklch(0.546 0.245 285);     /* Vibrant purple */
}

.dark {
  /* Existing dark variables stay as-is */

  /* Dark mode accent colors (can be more vivid against dark bg) */
  --accent-blue: oklch(0.7 0.18 260);
  --accent-purple: oklch(0.65 0.2 285);
}
```

### Proxy Update for Public Landing Page

```typescript
// src/proxy.ts -- add '/' to PUBLIC_PATHS
const PUBLIC_PATHS = ['/auth', '/'];
```

### Auth Redirect Update

```typescript
// src/app/auth/page.tsx -- change default redirect from '/' to '/dashboard'
const redirectUrl = searchParams.get('redirect') || '/dashboard';
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Tailwind v3 `darkMode: 'class'` in config | Tailwind v4 `@custom-variant dark` in CSS | Tailwind v4 (2025) | No JS config needed; CSS-only; project already uses this |
| `&:is(.dark *)` variant | `&:where(.dark, .dark *)` variant | Tailwind v4 docs update | Zero-specificity matching; project needs this fix |
| Manual dark mode toggle | next-themes with system detection | Stable since 2023 | FOUC prevention, hydration safety, localStorage persistence |
| Custom sidebar from scratch | shadcn/ui Sidebar component | Added late 2024 | Production-ready with icon collapse, mobile sheet, keyboard shortcuts |
| Route groups for layout separation | Route groups still recommended in Next.js 16 | Next.js 13+ | `(app)` and `(auth)` groups share different layouts cleanly |

**Deprecated/outdated:**
- `darkMode: 'class'` in `tailwind.config.js` -- replaced by `@custom-variant dark` in CSS (Tailwind v4)
- `middleware.ts` for route protection -- replaced by `proxy.ts` in Next.js 16 (project already uses proxy.ts)

## Open Questions

1. **Route groups vs conditional layout?**
   - What we know: Next.js route groups `(app)` and `(auth)` cleanly separate sidebar vs no-sidebar layouts. However, moving existing pages into route groups may require updating many import paths in tests.
   - What's unclear: Whether the existing tests use relative or absolute imports that would break on file moves.
   - Recommendation: Use route groups for clean separation. If test breakage is extensive, the planner can batch test-fix tasks. Alternatively, use a conditional sidebar approach (check pathname, only render sidebar for authenticated routes) to avoid moving files entirely. The planner should evaluate which approach minimizes disruption.

2. **Sidebar CSS variables already in globals.css?**
   - What we know: The CSS already includes `--sidebar`, `--sidebar-foreground`, `--sidebar-primary`, etc. for both light and dark modes. The shadcn sidebar component will use these automatically.
   - What's unclear: Whether the current sidebar color values match the desired "Linear-like" premium dark aesthetic.
   - Recommendation: After installing the sidebar component, visually test with current values. Adjust the OKLCH values in `.dark` block if the sidebar feels too plain.

3. **How many status color patterns need dark mode variants?**
   - What we know: Components like `ats-indicator.tsx`, `match-score-badge.tsx`, `confidence-badge.tsx` use semantic status colors (red/amber/green). These generally look acceptable in both themes.
   - What's unclear: Whether `bg-emerald-100 text-emerald-800` looks good enough on a dark background.
   - Recommendation: Test these visually in dark mode. If contrast is poor, create dark-mode-specific variants (e.g., `dark:bg-emerald-900/30 dark:text-emerald-400`).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 + React Testing Library 16.3.2 |
| Config file | `vitest.config.ts` |
| Quick run command | `npm test -- --reporter=verbose` |
| Full suite command | `npm test` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SHELL-01 | Landing page renders hero, features, CTAs | smoke | `npx vitest run src/__tests__/landing-page.test.tsx -x` | No -- Wave 0 |
| SHELL-02 | Sidebar renders nav items, collapses to icons, mobile overlay | unit | `npx vitest run src/__tests__/sidebar-nav.test.tsx -x` | No -- Wave 0 |
| SHELL-03 | Theme toggle changes class on html element, persists | unit | `npx vitest run src/__tests__/theme-toggle.test.tsx -x` | No -- Wave 0 |
| SHELL-04 | Theme toggle cycles through light/dark/system | unit | `npx vitest run src/__tests__/theme-toggle.test.tsx -x` | No -- Wave 0 |
| N/A | Color migration -- no hardcoded color classes remain in migrated files | lint-style | `grep -rn "bg-gray\|text-gray\|border-gray\|bg-white" src/components/ src/app/ --include="*.tsx"` | N/A (command-based) |

### Sampling Rate
- **Per task commit:** `npm test -- --reporter=verbose`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green + visual check of all pages in both light and dark mode

### Wave 0 Gaps
- [ ] `src/__tests__/landing-page.test.tsx` -- covers SHELL-01 (renders hero, features, CTA links)
- [ ] `src/__tests__/sidebar-nav.test.tsx` -- covers SHELL-02 (nav items render, collapse behavior)
- [ ] `src/__tests__/theme-toggle.test.tsx` -- covers SHELL-03 and SHELL-04 (toggle cycles, class applied)
- [ ] Update existing tests if page routes change (/ -> /editor, etc.)

## Files Requiring Color Migration

Complete list of 41 files with hardcoded Tailwind color classes (250 total occurrences). Sorted by occurrence count (highest first):

| File | Count | Key Patterns |
|------|-------|-------------|
| `src/components/resume-form.tsx` | 14 | bg-gray, text-gray, border-gray, bg-white |
| `src/components/analysis/ats-detail-panel.tsx` | 13 | bg-gray, text-gray, bg-red, bg-amber |
| `src/components/analysis/section-feedback-panel.tsx` | 13 | bg-gray, text-gray, status colors |
| `src/components/bank/bank-entry-card.tsx` | 13 | bg-gray, text-gray, border-gray |
| `src/components/bank/bank-seed-dialog.tsx` | 12 | bg-gray, text-gray |
| `src/components/analysis/explanation-panel.tsx` | 11 | bg-gray, text-gray |
| `src/components/upload/resume-dropzone.tsx` | 10 | bg-gray, text-gray, border-blue |
| `src/components/tailoring/tailoring-toolbar.tsx` | 10 | bg-gray, text-gray |
| `src/app/page.tsx` | 9 | bg-gray-50, bg-white, text-gray-900, bg-blue-600 |
| `src/components/upload/parse-progress.tsx` | 9 | bg-gray, text-gray, bg-blue |
| `src/components/tailoring/match-score-breakdown.tsx` | 9 | status colors |
| `src/components/tailoring/swap-suggestion-card.tsx` | 9 | bg-gray, text-gray, status colors |
| `src/app/jd/page.tsx` | 8 | bg-gray-50, bg-white, text-gray-900 |
| `src/components/tailoring/latex-diff-view.tsx` | 8 | bg-green, bg-red (diff colors) |
| `src/components/jd/intensity-selector.tsx` | 8 | bg-gray, text-gray, bg-blue |
| `src/components/analysis/section-score-bar.tsx` | 7 | status colors, bg-gray |
| `src/components/editor/preview-panel.tsx` | 6 | bg-gray, bg-white |
| `src/components/onboarding/option-card.tsx` | 6 | bg-gray, text-gray, border-blue |
| `src/components/jd/saved-jd-list.tsx` | 6 | bg-gray, text-gray |
| `src/components/analysis/bullet-ats-indicator.tsx` | 6 | bg-red, bg-amber, bg-blue |
| `src/components/analysis/ats-indicator.tsx` | 4 | bg-red, bg-amber, bg-blue |
| `src/components/tailoring/match-score-badge.tsx` | 4 | bg-emerald, bg-amber, bg-red |
| `src/components/tailoring/inline-diff-bullet.tsx` | 4 | bg-green, bg-red |
| `src/components/tailoring/accept-reject-controls.tsx` | 4 | text-green, text-red |
| `src/components/editor/preview-toolbar.tsx` | 5 | bg-gray, text-gray |
| `src/components/bank/bank-page.tsx` | 5 | bg-gray, text-gray |
| `src/app/bank/page.tsx` | 4 | bg-gray-50, bg-white, text-gray |
| `src/components/template-selector.tsx` | 6 | bg-gray, text-gray, border-blue |
| `src/components/analysis/confidence-badge.tsx` | 3 | bg-emerald, bg-amber, bg-red |
| `src/components/analysis/ats-score-badge.tsx` | 3 | bg-emerald, bg-amber, bg-red |
| `src/__tests__/ats-ui.test.tsx` | 3 | test assertions on color classes |
| `src/components/editor/editor-panel.tsx` | 1 | border-gray |
| `src/components/editor/editor-layout.tsx` | 1 | bg-gray |
| `src/components/editor/editor-toolbar.tsx` | 1 | bg-white |
| `src/components/bank/bank-entry-form.tsx` | 1 | bg-gray |
| `src/components/bank/bank-entry-list.tsx` | 1 | text-gray |
| `src/components/jd/jd-input-form.tsx` | 2 | text-gray |
| `src/components/jd/keyword-tag-editor.tsx` | 1 | bg-blue |
| `src/components/tailoring/tailored-bullet.tsx` | 1 | bg-amber |
| `src/app/auth/page.tsx` | 0 | Already uses semantic tokens (bg-background, text-foreground, etc.) -- NO migration needed |
| `src/lib/email/verification-template.ts` | N/A | EXCLUDE -- inline HTML email, not Tailwind |

**Migration notes:**
- `src/app/auth/page.tsx` is already correctly using semantic tokens -- it can serve as a reference for the migration pattern
- `src/__tests__/ats-ui.test.tsx` has assertions checking for color classes (e.g., `bg-red-500`). If status colors are migrated, these test assertions must be updated
- `src/components/tailoring/latex-diff-view.tsx` uses `bg-green-*` and `bg-red-*` for diff highlighting -- these are semantic (addition/deletion) and should stay or use purpose-specific variables
- Diff colors (`bg-green-100/bg-red-100`) and status severity colors (`bg-red-500/bg-amber-500`) are intentionally distinctive. They can stay as hardcoded Tailwind colors but need `dark:` variants added for visibility on dark backgrounds

## Sources

### Primary (HIGH confidence)
- [shadcn/ui Sidebar docs](https://ui.shadcn.com/docs/components/radix/sidebar) -- component API, sub-components, collapsible modes, controlled state, installation
- [shadcn/ui Sidebar blocks](https://ui.shadcn.com/blocks/sidebar) -- 30+ example implementations
- [next-themes GitHub](https://github.com/pacocoursey/next-themes) -- ThemeProvider props, useTheme hook, App Router setup, FOUC prevention
- [Tailwind CSS v4 Dark Mode docs](https://tailwindcss.com/docs/dark-mode) -- @custom-variant, :where() selector recommendation
- Project codebase analysis -- `globals.css` (existing dark mode variables), `proxy.ts` (route protection), `auth-client.ts` (session hooks), `page.tsx` (current editor), 41 files with hardcoded colors

### Secondary (MEDIUM confidence)
- [Achromatic sidebar guide](https://www.achromatic.dev/blog/shadcn-sidebar) -- auto-collapse pattern with usePathname
- [AdminLTE dashboard guide](https://adminlte.io/blog/build-admin-dashboard-shadcn-nextjs/) -- route group layout patterns for Next.js + shadcn sidebar
- [next-themes dark mode guide](https://eastondev.com/blog/en/posts/dev/20251220-nextjs-dark-mode-guide/) -- three-state toggle implementation, hydration safety
- [CSS :is() vs :where() specificity](https://css-tricks.com/quick-reminder-that-is-and-where-are-basically-the-same-with-one-key-difference/) -- specificity difference confirmation

### Tertiary (LOW confidence)
- [shadcn/ui GitHub issue #5874](https://github.com/shadcn-ui/ui/issues/5874) -- collapsible submenu bug in icon mode (confirmed exists, workaround is to avoid nested submenus)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- next-themes and shadcn sidebar are well-documented, widely used, and verified against project's existing setup
- Architecture: HIGH -- route group patterns are standard Next.js App Router; sidebar layout is documented by shadcn/ui; conditional layout approach also well-understood
- Pitfalls: HIGH -- @custom-variant specificity issue verified against Tailwind v4 docs; FOUC prevention is well-documented; color migration scope counted from actual codebase grep
- Color migration: MEDIUM -- token mapping is straightforward for bg/text/border but status colors require visual testing in dark mode

**Research date:** 2026-03-18
**Valid until:** 2026-04-17 (30 days -- stable domain, no fast-moving dependencies)
