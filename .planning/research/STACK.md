# Stack Research: v2 Feature Additions

**Domain:** Job application platform -- auth, dashboard, multi-resume, kanban, dark mode, settings, dedup
**Researched:** 2026-03-16
**Confidence:** HIGH
**Scope:** NEW packages only. Existing v1 stack is validated and not re-researched.

## Existing Stack (Reference Only -- DO NOT re-add)

| Package | Version | Purpose |
|---------|---------|---------|
| next | 16.1.6 | Framework |
| react / react-dom | 19.2.3 | UI library |
| tailwindcss | ^4 | Styling |
| shadcn | ^4.0.2 | Component library (base-ui backed) |
| drizzle-orm | ^0.45.1 | ORM |
| better-sqlite3 | ^12.6.2 | SQLite driver |
| zustand | ^5.0.11 | Client state |
| zod | ^4.3.6 | Schema validation |
| @dnd-kit/core | ^6.3.1 | Drag-and-drop |
| @dnd-kit/sortable | ^10.0.0 | Sortable lists |
| @dnd-kit/modifiers | ^9.0.0 | DnD modifiers |
| nanoid | ^5.1.6 | ID generation |
| lucide-react | ^0.577.0 | Icons |
| class-variance-authority | ^0.7.1 | Variant styling |
| clsx / tailwind-merge | latest | Class merging |
| tw-animate-css | ^1.4.0 | Animations |

---

## Recommended New Packages (5 runtime + 1 dev)

### 1. Authentication: better-auth

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| better-auth | ^1.5.5 | Auth framework (server + client) | The Auth.js/NextAuth team officially joined Better Auth in Sep 2025 -- Better Auth is now the recommended path forward for all new projects. It provides native Drizzle + SQLite support, built-in email/password + Google OAuth, TypeScript-first design with full type inference, automatic session management, and email verification out of the box. No separate adapter package needed for SQLite -- you can pass a `better-sqlite3` Database instance directly. |

**Why Better Auth over Auth.js (NextAuth v5):**

1. **Ecosystem consolidation.** The Auth.js team joined Better Auth. Auth.js will receive security patches, but all new features and active development go to Better Auth. Starting a new auth integration on Auth.js in 2026 is building on a library entering maintenance mode.
2. **Native better-sqlite3 support.** Pass the Database instance directly -- no adapter gymnastics. Auth.js's `@auth/drizzle-adapter` for SQLite has documented sync/async client mismatches and open bug reports.
3. **Built-in features via plugins.** Rate limiting, email verification, account linking, 2FA (if needed later) come free. Auth.js requires building these yourself.
4. **TypeScript-first inference.** Full autocomplete and compile-time checks on session, user, and all hooks without manual type augmentation. Auth.js requires extending `next-auth` module types manually.
5. **Existing stack compatibility.** Uses the same `better-sqlite3` driver and `drizzle-orm` already in the project. The Drizzle adapter takes `provider: "sqlite"` and works with the existing DB connection.
6. **Next.js 16 support.** `toNextJsHandler` for App Router route handlers, `getSessionCookie` for the new proxy.ts (replaces middleware.ts in Next.js 16).

**Server-side setup (`lib/auth.ts`):**

```typescript
import { betterAuth } from "better-auth";
import Database from "better-sqlite3";

export const auth = betterAuth({
  database: new Database(".data/resumeforge.db"),
  emailAndPassword: { enabled: true },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
});
```

**Client-side setup (`lib/auth-client.ts`):**

```typescript
import { createAuthClient } from "better-auth/react";
export const { useSession, signIn, signUp, signOut } = createAuthClient();
```

**Route handler (`app/api/auth/[...all]/route.ts`):**

```typescript
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
export const { POST, GET } = toNextJsHandler(auth);
```

**Required environment variables:**

```
BETTER_AUTH_SECRET=<random-32-char-secret>
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=<from-google-console>
GOOGLE_CLIENT_SECRET=<from-google-console>
```

**Required database tables** (generated via `npx auth generate`):

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| user | User profiles | id, name, email, emailVerified, image, createdAt, updatedAt |
| session | Active sessions | id, userId, token, expiresAt, ipAddress, userAgent |
| account | Linked auth providers | id, userId, accountId, providerId, accessToken, refreshToken |
| verification | Email verification tokens | id, identifier, value, expiresAt |

### 2. Password Hashing: bcryptjs

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| bcryptjs | ^2.4.3 | Password hashing for email/password auth | Pure JavaScript implementation that works in all runtimes (Edge, Node.js, proxy). Better Auth uses bcrypt internally for email/password. Explicit install required as a peer dependency. Same API as native `bcrypt` but without C++ bindings. |

**Security configuration:** Use 12 salt rounds (recommended for 2026 given current GPU capabilities). The 72-byte input limit is a non-issue for passwords but worth noting.

**Why NOT argon2:** Better security in theory (memory-hard, GPU-resistant), but requires native bindings that break Edge Runtime compatibility. Better Auth expects bcryptjs specifically.

### 3. Dark/Light Mode: next-themes

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| next-themes | ^0.4.6 | Theme switching (dark/light/system) | The de facto standard for Next.js dark mode. Officially recommended by shadcn/ui. Prevents flash of incorrect theme via a blocking script injected before render. Handles localStorage persistence, system preference detection, and SSR hydration automatically. |

**Why next-themes is the right (and only sensible) choice:**

1. **shadcn/ui's official recommendation** -- documented at ui.shadcn.com/docs/dark-mode/next
2. **Already compatible with the project's CSS** -- `globals.css` already has `.dark { ... }` CSS variables AND `@custom-variant dark (&:is(.dark *))` -- this is the exact Tailwind v4 pattern that `next-themes` activates with `attribute="class"`
3. **FOUC prevention** -- injects a blocking `<script>` that reads localStorage before first paint
4. **SSR hydration safe** -- works correctly with React 19 when `suppressHydrationWarning` is added to `<html>`
5. **Minimal** -- ~7KB, single responsibility, well-maintained

**Integration (3 changes total):**

1. Create `components/theme-provider.tsx`:
```typescript
"use client";
import { ThemeProvider as NextThemesProvider } from "next-themes";
export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

2. Update `app/layout.tsx`:
```tsx
<html lang="en" suppressHydrationWarning>
  <body>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </ThemeProvider>
  </body>
</html>
```

3. Use `useTheme()` hook in settings page / nav toggle for explicit selection.

**No CSS changes needed** -- the dark mode variables are already fully defined in `globals.css`.

### 4. Date Formatting: date-fns

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| date-fns | ^4.1.0 | Relative time formatting for activity feed + timestamps | Tree-shakeable (import only the 1-2 functions you need), functional API matches the project's React style, 42M+ weekly downloads, TypeScript native. Adds ~2KB to bundle when tree-shaken for `formatDistanceToNow` only. |

**Why date-fns over Day.js:**

1. **Tree-shaking** -- only `formatDistanceToNow` and `format` get bundled. Day.js has plugins that must be explicitly loaded via `dayjs.extend()`.
2. **Functional style** -- pure functions taking dates as arguments. No mutable object chain. Matches the project's functional React patterns.
3. **No plugin ceremony** -- Day.js requires `dayjs.extend(relativeTime)` registration. date-fns just imports a function.
4. **Wider adoption** -- 42M weekly downloads vs Day.js's ~20M.

**Why NOT native `Intl.RelativeTimeFormat`:** Requires manual threshold logic (deciding when to show "minutes" vs "hours" vs "days"), produces inconsistent output across browsers, and lacks the "about X hours ago" convenience of `formatDistanceToNow`.

**Usage for activity feed:**

```typescript
import { formatDistanceToNow } from 'date-fns';
// "about 2 hours ago", "3 days ago"
formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true });
```

### 5. String Similarity: fuzzball (experience bank dedup)

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| fuzzball | ^2.2.3 | Fuzzy string matching for bullet deduplication | Has a purpose-built `fuzzy_dedupe()` function -- no other library offers this. Port of Python's fuzzywuzzy (the gold standard for dedup). Token-aware scoring via `token_sort_ratio` and `token_set_ratio` handles resume bullets that say the same thing in different word order. Configurable threshold/cutoff. |

**Why fuzzball:**

1. **Built-in `fuzzy_dedupe()`** -- exactly what the experience bank dedup feature needs. Takes a list of items, identifies duplicates above a threshold, keeps the longest (most complete) version.
2. **Token-aware scoring** -- `token_set_ratio` catches "Led a team of 5 engineers" as similar to "Managed 5 engineers on the team". Simple Levenshtein or Dice coefficient would miss this.
3. **Configurable sensitivity** -- threshold 0-100. Default ~85 is appropriate for resume bullets. Lower catches more duplicates (potentially too aggressive); higher is more conservative.
4. **Proven algorithm** -- port of Python's fuzzywuzzy, widely used in data science dedup pipelines.
5. **Size options** -- 15KB gzipped (full), 6KB (lite), 4KB (ultra_lite).

**Why NOT Fuse.js:** Fuse.js is a fuzzy search library (find items matching a query). The dedup use case is different -- finding items similar to each other within a set. Wrong abstraction.

**Why NOT string-similarity:** Only implements Dice's Coefficient. No token-aware scoring, no built-in dedup function. Would require writing the entire dedup orchestration from scratch.

**Usage for experience bank dedup (server-side):**

```typescript
import fuzzball from 'fuzzball';

// Compare two bullets for similarity
const score = fuzzball.token_set_ratio(bullet1.text, bullet2.text);
if (score >= 85) {
  // These are likely duplicates -- suggest merge to user
}

// Bulk dedup a list of bullet texts
const dedupedBullets = fuzzball.dedupe(bulletTexts, { cutoff: 85 });
```

---

## Installation

```bash
# New runtime dependencies for v2
npm install better-auth bcryptjs next-themes date-fns fuzzball

# New dev dependencies (type definitions)
npm install -D @types/bcryptjs
```

**Total: 5 new runtime packages + 1 dev type package.**

This is intentionally minimal. The v1 stack was well-chosen and already covers the vast majority of v2 needs.

---

## What Does NOT Need a New Package

These v2 features are built entirely with existing packages:

| Feature | Existing Package | How |
|---------|-----------------|-----|
| Kanban board drag-and-drop | @dnd-kit/core + @dnd-kit/sortable | Already installed and tested. Use `DndContext` with multiple droppable columns, `SortableContext` within each column for card ordering. |
| Kanban column cards | shadcn/ui Card + Badge | Card, Badge, Button components already in the project. |
| Dashboard layout + stats | shadcn/ui Card | Stats are simple numbers (total resumes, active apps, avg score) -- Card components with counts, not charts. |
| Settings page form | shadcn/ui Input + Select + Label + Tabs | All form components already available. |
| Resume bank cards | shadcn/ui Card + Badge | Card with resume name, last-edited date, ATS score badge. |
| Multi-resume client state | Zustand | Extend existing store with a resume-bank slice and a selected-resume-id. |
| Application status tracking | Zustand + SQLite | New Drizzle schema table for applications, Zustand for client-side optimistic updates. |
| Route protection | better-auth + Next.js proxy.ts | Cookie check via `getSessionCookie()` in the proxy -- no extra package. |
| Form validation | zod ^4.3.6 | Already installed. Use for auth forms, settings forms, application forms. |
| ID generation | nanoid ^5.1.6 | Already installed. Use for new resume IDs, application IDs, activity log IDs. |
| Icons | lucide-react ^0.577.0 | Already installed. Has User, Settings, Sun, Moon, LogOut, LayoutDashboard, FileText, Kanban, etc. |
| Landing page animations | tw-animate-css ^1.4.0 | Already installed. Entrance animations for hero section, feature cards. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| next-auth / @auth/drizzle-adapter | Auth.js team joined Better Auth (Sep 2025). The Drizzle SQLite adapter has open bugs with sync/async mismatches. Still stuck on `next-auth@beta` for v5. Entering maintenance mode. | better-auth |
| Prisma | Project uses Drizzle ORM. Switching ORMs is disruptive and unnecessary. Better Auth works natively with Drizzle. | drizzle-orm (already installed) |
| @dnd-kit/react (v0.3.2) | Pre-release (0.x), unstable API. The project already has @dnd-kit/core@6.3.1 working with React 19 -- it runs fine at runtime despite the peer dependency declaration. | @dnd-kit/core + @dnd-kit/sortable (already installed) |
| @hello-pangea/dnd | Would require rewriting all existing drag-and-drop code. @dnd-kit already works and the project has tests for it. | @dnd-kit (already installed) |
| moment.js | 300KB, deprecated, mutable API. | date-fns (tree-shakeable) |
| dayjs | Plugin ceremony required (`dayjs.extend(relativeTime)`). Slightly larger than tree-shaken date-fns for 1-2 functions. | date-fns |
| Fuse.js | Fuzzy search library, not a dedup library. Wrong tool for experience bank bullet merging. | fuzzball (has `fuzzy_dedupe`) |
| argon2 | Requires native C++ bindings (breaks Edge Runtime). Better Auth expects bcryptjs. | bcryptjs |
| tailwindcss-dark-mode | Tailwind v4 already has native dark mode via `@custom-variant dark`. The CSS is already configured. All that's missing is the toggle mechanism. | next-themes (toggle + persistence only) |
| Zustand persist for theme | next-themes handles theme persistence via localStorage + cookies. Adding theme to Zustand creates two sources of truth. | next-themes (owns theme state) |
| recharts / chart.js / nivo | Dashboard stats are simple counts displayed as numbers in cards. No actual charts. Adding a charting library for "Total Resumes: 5" is bloat. | Plain shadcn/ui Card + text |
| react-query / SWR / TanStack Query | The project uses Zustand + direct fetch. Dashboard data loads once on mount. Adding a data-fetching library for a few queries adds complexity without proportional benefit at this scale. | useEffect + fetch + Zustand |
| Clerk / Auth0 / Supabase Auth | Per-MAU pricing, vendor lock-in, no self-hosting. Inappropriate for a personal/open-source tool where you own the database. | better-auth (self-hosted, free, MIT) |

---

## Database Schema Additions for v2

Better Auth's 4 required tables plus 4 new application-domain tables:

**Auth tables (generated via `npx auth generate`):**

| Table | Purpose |
|-------|---------|
| user | User profiles (name, email, image, emailVerified) |
| session | Active user sessions (token, userId, expiresAt, ipAddress, userAgent) |
| account | Linked auth providers -- OAuth + email/password (userId, accountId, providerId) |
| verification | Email verification tokens (identifier, value, expiresAt) |

**New application-domain tables (hand-written in Drizzle schema):**

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| resumes | Resume bank (multiple per user) | id, userId, name, rawLatex, templateId, parsedData (JSON), atsScore, createdAt, updatedAt |
| applications | Job application tracker | id, userId, resumeId, jobDescriptionId, status (enum: saved/applied/phone_screen/onsite/offer/rejected), position (for ordering within column), companyName, roleTitle, notes, appliedAt, createdAt, updatedAt |
| activity_log | Dashboard activity feed | id, userId, action (enum), entityType, entityId, metadata (JSON), createdAt |
| user_settings | User preferences | userId (PK, FK to user), apiKey (encrypted), defaultTemplate, defaultIntensity, theme, createdAt, updatedAt |

**Migration for existing tables:** Add `userId TEXT` column (nullable initially) to `experience_bank` and `job_descriptions`. After migration, make it required via a NOT NULL constraint.

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| better-auth | Auth.js v5 (NextAuth) | Only if you need stateless JWT sessions without a database. ResumeForge has SQLite, so this does not apply. |
| better-auth | Clerk / Auth0 | If you want zero backend auth code and are willing to pay per-MAU. Not appropriate for personal/OSS projects. |
| next-themes | Manual `document.documentElement.classList.toggle('dark')` | If you want zero dependencies. But you must re-implement: localStorage persistence, system preference detection via `matchMedia`, flash-of-incorrect-theme prevention (blocking script injection), SSR hydration handling. Not worth it for a 7KB library. |
| date-fns | Native `Intl.RelativeTimeFormat` | If you want zero deps for "time ago". But: requires manual threshold logic, inconsistent browser behavior, no "about X hours ago" convenience. date-fns adds ~2KB tree-shaken. |
| fuzzball | Claude API for semantic dedup | If you want AI-powered semantic similarity ("managed team of 5" = "led a 5-person team"). Slower, costs money per API call, requires key. Use fuzzball for syntactic dedup first; consider AI dedup as a premium v3 feature. |

---

## Version Compatibility Matrix

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| better-auth@^1.5.5 | better-sqlite3@^12, drizzle-orm@^0.45 | Native support. Pass Database instance directly OR use drizzle adapter with `provider: "sqlite"`. Do NOT use drizzle-orm@1.0.0-beta (known incompatibility with Better Auth). |
| better-auth@^1.5.5 | next@16 | Full support. Uses `toNextJsHandler` for route handler, `getSessionCookie` for proxy. Ensure catch-all route is `app/api/auth/[...all]/route.ts` (known 404 issue in some configs with incorrect path). |
| better-auth@^1.5.5 | react@19 | Full support via `better-auth/react` client. `useSession` hook works with React 19 context system. |
| next-themes@^0.4.6 | react@19, next@16, tailwindcss@4 | v0.4.x updated peer deps for React 19. Works with Tailwind v4's `@custom-variant dark (&:is(.dark *))` already configured in the project's CSS. |
| date-fns@^4.1.0 | typescript@5, any bundler | Pure ESM, fully tree-shakeable. No framework dependencies. |
| fuzzball@^2.2.3 | node@16+ | Pure JS, no native dependencies. Server-side use for dedup processing in API routes. |
| bcryptjs@^2.4.3 | any node version, edge runtime | Pure JS bcrypt. Same API as native bcrypt. 12 salt rounds for 2026 security. |

---

## Stack Patterns by Feature

**Auth + Protected Routes:**
- Server: `lib/auth.ts` with `betterAuth()` config using existing `better-sqlite3` DB
- Route handler: `app/api/auth/[...all]/route.ts` with `toNextJsHandler(auth)`
- Client: `lib/auth-client.ts` exports `useSession`, `signIn`, `signUp`, `signOut` from `createAuthClient()`
- Proxy: `proxy.ts` (Next.js 16) with `getSessionCookie()` for protected routes (/dashboard, /resumes, /applications, /settings, /editor)
- Defense in depth: verify session in API route handlers and server components too -- never rely solely on proxy

**Dashboard Activity Feed:**
- Write to `activity_log` table on key user actions (resume created, application status changed, tailoring completed, experience bank entry added)
- Read with `date-fns/formatDistanceToNow` for relative timestamps ("2 hours ago")
- Simple `useEffect` + `fetch('/api/activity')` on dashboard mount
- Limit to latest 20 entries, paginate if needed later

**Multi-Resume Management:**
- New `resumes` Drizzle schema table with `userId` FK
- Zustand store slice: `resumeBankSlice` with selected resume ID, list cache
- Resume bank page: shadcn/ui Cards from API, CRUD via API routes
- Editor: resume tabs bar reads from Zustand, switching loads different resume data

**Kanban Application Tracker:**
- @dnd-kit `DndContext` with droppable columns per status (Saved, Applied, Phone Screen, Onsite, Offer, Rejected)
- @dnd-kit/sortable `SortableContext` within each column for card reordering
- `applications` table stores `status` + `position` (integer for ordering)
- Optimistic updates via Zustand on drag end, persist to SQLite via API call
- Collision detection: `closestCorners` strategy for cross-column movement

**Dark/Light Mode:**
- next-themes `ThemeProvider` in root layout (one-time setup)
- `useTheme()` in settings page for explicit dark/light/system selection
- `useTheme()` in navigation bar for quick toggle icon (Sun/Moon from lucide-react)
- No CSS changes needed -- dark mode variables already fully defined in `globals.css`

**Experience Bank Dedup:**
- On resume parse/import: extract bullets from parsed resume
- Server-side API route: run `fuzzball.token_set_ratio` comparing new bullets against existing bank entries
- Return candidates scoring above threshold (default: 85) to client
- Client shows merge/skip UI per duplicate pair
- User confirms which version to keep (or merges both)
- Configurable threshold in settings page

**Settings Page:**
- `user_settings` Drizzle table with userId PK
- Sections: Profile (name/email from auth), API Key (encrypted storage), Theme (dark/light/system via `useTheme`), Defaults (template, intensity level)
- Standard shadcn/ui form components: Input, Select, Label, Button
- Zod validation on save

---

## Sources

- [Better Auth official docs -- installation](https://better-auth.com/docs/installation) -- HIGH confidence
- [Better Auth -- Drizzle adapter](https://better-auth.com/docs/adapters/drizzle) -- SQLite config with `provider: "sqlite"` -- HIGH confidence
- [Better Auth -- Next.js integration](https://better-auth.com/docs/integrations/next) -- `toNextJsHandler`, proxy setup -- HIGH confidence
- [Auth.js joins Better Auth](https://better-auth.com/blog/authjs-joins-better-auth) -- ecosystem consolidation announcement -- HIGH confidence
- [Better Auth 1.5 release](https://better-auth.com/blog/1-5) -- latest features, new CLI -- HIGH confidence
- [Better Auth npm](https://www.npmjs.com/package/better-auth) -- v1.5.5, published 4 days ago -- HIGH confidence
- [better-auth vs nextauth vs clerk comparison](https://supastarter.dev/blog/better-auth-vs-nextauth-vs-clerk) -- MEDIUM confidence
- [next-themes GitHub](https://github.com/pacocoursey/next-themes) -- v0.4.6, React 19 peer dep support -- HIGH confidence
- [shadcn/ui dark mode docs](https://ui.shadcn.com/docs/dark-mode/next) -- official next-themes recommendation -- HIGH confidence
- [date-fns npm](https://www.npmjs.com/package/date-fns) -- v4.1.0, 42M weekly downloads -- HIGH confidence
- [fuzzball npm](https://www.npmjs.com/package/fuzzball) -- v2.2.3, built-in fuzzy_dedupe -- HIGH confidence
- [fuzzball GitHub](https://github.com/nol13/fuzzball.js) -- dedup docs, scoring algorithms -- HIGH confidence
- [bcryptjs npm](https://www.npmjs.com/package/bcryptjs) -- v2.4.3, pure JS -- HIGH confidence
- [bcryptjs Edge Runtime guide](https://oneuptime.com/blog/post/2026-01-24-fix-nextjs-edge-runtime-limitations/view) -- MEDIUM confidence
- [@dnd-kit kanban board examples](https://github.com/Georgegriff/react-dnd-kit-tailwind-shadcn-ui) -- shadcn + dnd-kit kanban patterns -- MEDIUM confidence
- [Next.js 16 proxy migration](https://better-auth.com/docs/integrations/next) -- middleware to proxy rename -- HIGH confidence

---
*Stack research for: ResumeForge v2.0 Full Product Experience*
*Researched: 2026-03-16*
