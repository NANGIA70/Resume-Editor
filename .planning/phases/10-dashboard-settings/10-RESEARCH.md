# Phase 10: Dashboard & Settings - Research

**Researched:** 2026-03-19
**Domain:** Dashboard analytics, user settings CRUD, encrypted API key management, theme persistence
**Confidence:** HIGH

## Summary

Phase 10 builds two pages: a Dashboard home page with stats/pipeline/quick-actions and a Settings page with profile editing, API key management, appearance preferences, and defaults. Both pages are largely CRUD operations on existing infrastructure -- no new external dependencies are needed. The project already has the encryption module, the `user_settings` table (needing three new columns), the dialog components for reuse, and the established patterns for API routes with `requireAuth()`.

The main technical challenges are: (1) writing an efficient aggregation query for the dashboard endpoint that returns all stats in one round-trip, (2) extending the `user_settings` schema with a Drizzle Kit migration for `theme_preference`, `default_template`, and `default_intensity` columns, (3) wiring Better Auth's `updateUser` and `changeEmail` client APIs for profile editing, and (4) bridging the per-user encrypted API key with the Anthropic SDK client that currently reads from `process.env.ANTHROPIC_API_KEY`.

**Primary recommendation:** Build the settings-repository and `/api/settings` routes first (they underpin both pages), then the Settings UI, then the Dashboard API + UI. No new npm packages needed.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Bento grid layout -- mixed-size cards for stats, pipeline, quick actions, recent activity
- Pipeline summary: horizontal colored bar with proportional segments per status, counts below each segment. Clicking a segment navigates to /applications filtered to that column
- Quick actions: "New Resume" + "New Application" buttons (reuse same dialogs as /resumes and /applications)
- Recent activity: two compact lists -- "Recent Resumes" (name + last edited, clickable to editor) and "Recent Applications" (company + status + date, clickable to drawer)
- Guided onboarding cards instead of empty stats when user has no data; cards disappear as steps completed
- Persistent amber warning banner at top if no API key set, dismissible per session
- Single scrollable settings page with 4 sections separated by dividers (not tabs)
- Sections: Profile, Claude API Key, Appearance, Defaults
- Profile: Name and Email editable text inputs, "Save Changes" button per section
- API Key: Password-style input, show toggle, encrypt with AES-256-GCM (existing module), format validation "sk-ant-", masked display, Update/Remove buttons
- Appearance: Three-button toggle Light/Dark/System, theme saved to user_settings DB
- Defaults: dropdown for default template (Classic, Modern, Minimal) and default tailoring intensity (Keyword, Minor, Balanced, Restart)
- Fetch all dashboard data on page load with dedicated /api/dashboard endpoint, single round-trip
- Google OAuth users see their Google name/email, both editable

### Claude's Discretion
- Exact bento grid proportions and card sizes
- Pipeline bar animation/transitions
- Loading skeleton design
- Settings save feedback (toast vs inline confirmation)
- How to handle email re-verification flow
- API key validation error messages
- Exact breakpoints for responsive bento grid

### Deferred Ideas (OUT OF SCOPE)
- Activity feed with chronological events -- requires logging infrastructure across all features. Defer to v2.x
- Dashboard stats with trends ("+3 this week") -- needs accumulated data over time. Defer to v2.x
- Password change flow -- separate from profile editing. Defer
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-01 | Dashboard shows stats cards (total resumes, active applications, avg match score) | Drizzle ORM `count()` and `sql<number>\`avg(...)\`` aggregation on existing `resumes` and `applications` tables; single `/api/dashboard` endpoint |
| DASH-02 | Dashboard shows application pipeline summary by stage | `GROUP BY status` query on `applications` table; six fixed statuses already defined in `APPLICATION_STATUSES` |
| DASH-03 | Dashboard provides quick actions (New Resume, New Application) | Reuse existing `NewResumeDialog` and `CreateApplicationDialog` components directly |
| SETT-01 | User can view and edit profile (name, email) | Better Auth client `updateUser({ name })` and `changeEmail({ newEmail, callbackURL })` APIs; requires `changeEmail.enabled: true` in auth config |
| SETT-02 | User can manage Claude API key (encrypted storage, masked display) | Existing `encryptApiKey`/`decryptApiKey` in `src/lib/crypto/api-key-encryption.ts`, existing `user_settings.encryptedApiKey` column, new settings-repository CRUD |
| SETT-03 | User can set theme preference persisted to account | New `theme_preference` column in `user_settings` via Drizzle migration; `next-themes` `setTheme()` for immediate UI, DB sync on save |
| SETT-04 | User can set default template and tailoring intensity | New `default_template` and `default_intensity` columns in `user_settings`; templates from `src/lib/latex/templates/index.ts`, intensities from `IntensityLevel` type |
</phase_requirements>

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.1.6 | App Router, API routes | Project framework |
| React | 19.2.3 | UI rendering | Project framework |
| Drizzle ORM | 0.45.1 | Database queries, aggregation, migrations | Project ORM |
| Zustand | 5.0.11 | Client state (if needed for dashboard) | Project state management |
| Zod | 4.3.6 | Request validation schemas | Project validation |
| next-themes | 0.4.6 | Theme toggling (Light/Dark/System) | Already installed, used in sidebar |
| Better Auth | 1.5.5 | Profile update, email change | Project auth |
| lucide-react | 0.577.0 | Icons | Project icon library |

### Supporting (already installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| shadcn/ui components | - | Card, Button, Input, Select, Dialog, Skeleton, Separator, Label | All UI |
| nanoid | 5.1.6 | ID generation for new settings rows | Settings repository |
| Drizzle Kit | 0.31.9 | Schema migration generation | Adding new columns |

### No New Dependencies Needed
This phase requires zero new npm packages. Everything is already in the project.

## Architecture Patterns

### Recommended Project Structure
```
src/
  app/(app)/dashboard/page.tsx          # Dashboard page (replace placeholder)
  app/(app)/settings/page.tsx           # Settings page (replace placeholder)
  app/api/dashboard/route.ts            # GET - aggregated dashboard data
  app/api/settings/route.ts             # GET + PUT - user settings CRUD
  app/api/settings/api-key/route.ts     # PUT + DELETE - API key management
  app/api/settings/profile/route.ts     # PUT - profile (name) update
  lib/db/settings-repository.ts         # Data access for user_settings
  lib/db/settings-schema.ts             # Zod validation for settings
  components/dashboard/                 # Dashboard-specific components
    stats-card.tsx                       # Individual stat card
    pipeline-bar.tsx                     # Horizontal pipeline visualization
    quick-actions.tsx                    # New Resume / New Application buttons
    recent-activity.tsx                  # Recent resumes + applications lists
    onboarding-cards.tsx                # Empty state onboarding cards
    api-key-banner.tsx                  # Amber warning banner
  components/settings/                  # Settings-specific components
    profile-section.tsx                 # Name + Email form
    api-key-section.tsx                 # API key management
    appearance-section.tsx              # Theme toggle buttons
    defaults-section.tsx                # Default template + intensity
```

### Pattern 1: Single-Endpoint Dashboard Data Loading
**What:** One GET /api/dashboard endpoint returns all dashboard data in a single response.
**When to use:** Dashboard page load.
**Example:**
```typescript
// Source: Established project pattern (API routes with requireAuth)
// GET /api/dashboard
export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;
  const userId = session.user.id;

  const db = getDb();

  // Resume count
  const resumeCount = await db
    .select({ count: count() })
    .from(resumes)
    .where(eq(resumes.userId, userId));

  // Application counts by status + total active
  const appCounts = await db
    .select({
      status: applications.status,
      count: count(),
    })
    .from(applications)
    .where(eq(applications.userId, userId))
    .groupBy(applications.status);

  // Average match score (only non-null)
  const avgScore = await db
    .select({ avg: sql<number>`avg(${applications.matchScore})` })
    .from(applications)
    .where(
      and(
        eq(applications.userId, userId),
        isNotNull(applications.matchScore)
      )
    );

  // Recent 5 resumes
  const recentResumes = await db
    .select({ id: resumes.id, name: resumes.name, updatedAt: resumes.updatedAt })
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.updatedAt))
    .limit(5);

  // Recent 5 applications
  const recentApps = await db
    .select({
      id: applications.id,
      companyName: applications.companyName,
      status: applications.status,
      updatedAt: applications.updatedAt,
    })
    .from(applications)
    .where(eq(applications.userId, userId))
    .orderBy(desc(applications.updatedAt))
    .limit(5);

  return NextResponse.json({
    resumeCount: resumeCount[0]?.count ?? 0,
    applicationCounts: appCounts,  // [{status, count}, ...]
    avgMatchScore: Math.round(avgScore[0]?.avg ?? 0),
    recentResumes,
    recentApplications: recentApps,
    hasApiKey: !!(await settingsRepository.getApiKeyExists(userId)),
  });
}
```

### Pattern 2: Settings Repository (UPSERT)
**What:** Settings use UPSERT (insert or update) since user_settings has userId as PK.
**When to use:** Any settings save operation.
**Example:**
```typescript
// Source: Established project pattern (userId-scoped repositories)
export const settingsRepository = {
  async getByUserId(userId: string) {
    const db = getDb();
    const rows = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId));
    return rows[0] ?? null;
  },

  async upsert(userId: string, updates: Partial<UserSettingsInput>) {
    const db = getDb();
    const now = new Date().toISOString();
    const existing = await this.getByUserId(userId);

    if (existing) {
      await db
        .update(userSettings)
        .set({ ...updates, updatedAt: now })
        .where(eq(userSettings.userId, userId));
    } else {
      await db.insert(userSettings).values({
        userId,
        ...updates,
        createdAt: now,
        updatedAt: now,
      });
    }

    return this.getByUserId(userId);
  },
};
```

### Pattern 3: Better Auth Profile Update (Client-Side)
**What:** Use Better Auth's built-in `updateUser` for name and `changeEmail` for email.
**When to use:** Profile section of Settings page.
**Example:**
```typescript
// Source: https://better-auth.com/docs/concepts/users-accounts
import { useSession } from '@/lib/auth-client';

// For name update:
const { updateUser } = createAuthClient({ baseURL: getBaseURL() });
await updateUser({ name: newName });

// For email change:
await changeEmail({
  newEmail: newEmail,
  callbackURL: '/settings',
});
```

### Pattern 4: API Key Masked Display
**What:** Never send the full decrypted key to the client. Send only a boolean `hasKey` plus a masked prefix.
**When to use:** Settings API key section.
**Example:**
```typescript
// Server-side: GET /api/settings
// Return hasApiKey: true/false and maskedKey: "sk-ant-xxxx" (first 7 chars only)
const settings = await settingsRepository.getByUserId(userId);
let maskedKey: string | null = null;
if (settings?.encryptedApiKey) {
  const decrypted = decryptApiKey(settings.encryptedApiKey);
  maskedKey = decrypted.slice(0, 7) + '........';
}

// Client-side: display maskedKey if present, password input for editing
```

### Pattern 5: Theme DB + localStorage Dual Sync
**What:** next-themes handles immediate theme switching via localStorage. On save, persist to DB. On login from new device, read DB preference and apply.
**When to use:** Appearance section.
**Example:**
```typescript
// On settings page load, fetch theme_preference from DB
// If DB has a value different from current, apply it: setTheme(dbTheme)
// On save: POST to /api/settings with { themePreference: 'dark' | 'light' | 'system' }
// next-themes handles the actual class toggle instantly
```

### Anti-Patterns to Avoid
- **Sending decrypted API key to client:** Never return the full key in any API response. Only return masked version and boolean existence flag.
- **Multiple API calls for dashboard:** Do not make separate fetches for each stat card. One endpoint, one round-trip.
- **Custom theme state management:** Do NOT bypass next-themes with a separate Zustand store for theme. next-themes handles localStorage + class toggling; DB is only for cross-device sync.
- **Polling/auto-refresh for dashboard:** User decision is "no auto-refresh". Fetch once on page load.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Theme toggling | Custom localStorage + class manipulation | next-themes (already installed) | Handles SSR hydration, system preference detection, flash prevention |
| API key encryption | Custom XOR or AES implementation | `src/lib/crypto/api-key-encryption.ts` (already built) | Tested AES-256-GCM with scrypt key derivation, versioned format |
| Profile update API | Custom SQL update on `user` table | Better Auth `updateUser()` / `changeEmail()` | Auth framework manages session consistency, email verification flow |
| Resume/Application creation dialogs | New dialog components | `NewResumeDialog` + `CreateApplicationDialog` (already built) | Proven, tested, consistent UX |
| Loading skeletons | Manual div+animation | shadcn `Skeleton` component | Already available at `src/components/ui/skeleton.tsx` |

**Key insight:** This phase is overwhelmingly about wiring existing infrastructure together, not building new primitives. The encryption, auth, dialogs, and theme system are all already in place.

## Common Pitfalls

### Pitfall 1: Leaking Decrypted API Key to Client
**What goes wrong:** GET /api/settings returns the full decrypted API key, which is then visible in browser Network tab and JS memory.
**Why it happens:** Developer convenience -- easier to just return everything.
**How to avoid:** API endpoint NEVER decrypts the full key for client consumption. Return only `hasApiKey: boolean` and `maskedKey: string | null` (first 7 chars + dots). Only decrypt server-side when making Anthropic API calls.
**Warning signs:** `decryptApiKey` called in a GET handler that returns the result directly.

### Pitfall 2: Forgetting Drizzle Migration for New Columns
**What goes wrong:** Adding `themePreference`, `defaultTemplate`, `defaultIntensity` to the schema TypeScript but not generating/running a migration. App crashes on first query.
**Why it happens:** Drizzle schema definition does not auto-create columns. Must run `npx drizzle-kit generate` to create a migration SQL file.
**How to avoid:** After modifying `schema.ts`, always run `npx drizzle-kit generate` and verify the new SQL file in `drizzle/`. The `initDb()` function runs `migrate()` on startup which applies pending migrations.
**Warning signs:** Runtime SQLite error "no such column: theme_preference".

### Pitfall 3: Better Auth changeEmail Requires Configuration
**What goes wrong:** Calling `changeEmail()` on the client throws an error because the server auth config doesn't have `changeEmail.enabled: true`.
**Why it happens:** changeEmail is an opt-in feature in Better Auth, not enabled by default.
**How to avoid:** Add `user: { changeEmail: { enabled: true } }` to the `betterAuth()` config in `src/lib/auth.ts`. The existing `sendVerificationEmail` callback will handle verification emails.
**Warning signs:** Client-side error "Change email is not enabled" or 404 from auth API.

### Pitfall 4: UPSERT Race Condition on user_settings
**What goes wrong:** Two concurrent requests both check "does row exist?" = no, then both try to INSERT, causing a unique constraint violation on userId PK.
**Why it happens:** Check-then-insert is not atomic.
**How to avoid:** Use SQLite's `INSERT OR REPLACE` or Drizzle's `onConflictDoUpdate`. Since this is a single-user app (one user at a time), the race window is tiny, but defensive coding is better.
**Warning signs:** Intermittent "UNIQUE constraint failed: user_settings.user_id" errors.

### Pitfall 5: Anthropic Client Singleton vs Per-User Key
**What goes wrong:** The current `getAnthropicClient()` is a singleton that reads `process.env.ANTHROPIC_API_KEY`. When the user saves their own key, the singleton cache is stale.
**Why it happens:** The client was built for single-developer use with an env var.
**How to avoid:** For now (this phase), the Settings page stores the key but doesn't wire it into the Anthropic client -- that's a future concern. Document this as an "Open Question" for the planner. The AI client refactoring to prefer per-user keys from DB (with env var fallback) can be a separate task within this phase or deferred.
**Warning signs:** User saves key in settings but AI features still use the env var.

### Pitfall 6: Theme Flicker on New Device Login
**What goes wrong:** User logs in on a new device, sees the default theme (dark) flash briefly before their saved preference (light) is applied from the DB.
**Why it happens:** next-themes applies instantly from localStorage (empty on new device), then the DB preference loads asynchronously.
**How to avoid:** On the Settings/Dashboard page initial load, fetch settings and call `setTheme(dbPreference)` early. The flash is a one-time event per new device and is acceptable.
**Warning signs:** Brief dark flash when user preference is light mode.

## Code Examples

### Dashboard Data Response Shape
```typescript
// Type for the /api/dashboard response
interface DashboardData {
  resumeCount: number;
  applicationCounts: Array<{ status: string; count: number }>;
  avgMatchScore: number;         // rounded integer, 0 if no data
  recentResumes: Array<{
    id: string;
    name: string;
    updatedAt: string;
  }>;
  recentApplications: Array<{
    id: string;
    companyName: string;
    status: string;
    updatedAt: string;
  }>;
  hasApiKey: boolean;
}
```

### Drizzle Aggregation Query Pattern
```typescript
// Source: https://orm.drizzle.team/docs/select
import { count, sql, eq, and, isNotNull, desc } from 'drizzle-orm';

// Count resumes
const [{ value: resumeCount }] = await db
  .select({ value: count() })
  .from(resumes)
  .where(eq(resumes.userId, userId));

// Group application counts by status
const appCounts = await db
  .select({
    status: applications.status,
    count: count(),
  })
  .from(applications)
  .where(eq(applications.userId, userId))
  .groupBy(applications.status);

// Average match score (non-null only)
const [{ value: avgScore }] = await db
  .select({ value: sql<number>`avg(${applications.matchScore})` })
  .from(applications)
  .where(
    and(
      eq(applications.userId, userId),
      isNotNull(applications.matchScore)
    )
  );
```

### Settings Schema Extension (migration needed)
```typescript
// In src/lib/db/schema.ts -- add three new columns to userSettings
export const userSettings = sqliteTable('user_settings', {
  userId: text('user_id').primaryKey(),
  encryptedApiKey: text('encrypted_api_key'),
  themePreference: text('theme_preference'),       // 'light' | 'dark' | 'system'
  defaultTemplate: text('default_template'),       // 'classic' | 'modern' | 'minimal'
  defaultIntensity: text('default_intensity'),     // 'keyword' | 'minor' | 'balanced' | 'restart'
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
```

### Settings Zod Validation
```typescript
import { z } from 'zod';

export const updateSettingsSchema = z.object({
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
  defaultTemplate: z.enum(['classic', 'modern', 'minimal']).optional(),
  defaultIntensity: z.enum(['keyword', 'minor', 'balanced', 'restart']).optional(),
});

export const updateApiKeySchema = z.object({
  apiKey: z.string().min(1).startsWith('sk-ant-'),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
```

### Bento Grid Layout Pattern
```typescript
// CSS Grid bento layout for dashboard
// Mobile: single column stack
// Desktop: 3-column grid with pipeline bar spanning full width
<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
  {/* Stats cards: 3 across on desktop */}
  <StatsCard title="Total Resumes" value={data.resumeCount} />
  <StatsCard title="Active Applications" value={activeCount} />
  <StatsCard title="Avg Match Score" value={`${data.avgMatchScore}%`} />

  {/* Pipeline bar: spans full width */}
  <div className="md:col-span-3">
    <PipelineBar counts={data.applicationCounts} />
  </div>

  {/* Quick actions + Recent activity */}
  <div className="md:col-span-1">
    <QuickActions />
  </div>
  <div className="md:col-span-1">
    <RecentResumes items={data.recentResumes} />
  </div>
  <div className="md:col-span-1">
    <RecentApplications items={data.recentApplications} />
  </div>
</div>
```

### Onboarding Empty State Logic
```typescript
// Show onboarding cards when any of these conditions are true
const showOnboarding = resumeCount === 0 || !hasApiKey || applicationCount === 0;

// Individual cards disappear as steps complete
{resumeCount === 0 && <OnboardingCard action="Upload your first resume" href="/resumes" />}
{!hasApiKey && <OnboardingCard action="Set up your API key" href="/settings" />}
{applicationCount === 0 && <OnboardingCard action="Start tracking applications" href="/applications" />}
```

### Better Auth Config Extension for Email Change
```typescript
// In src/lib/auth.ts, add to betterAuth() config:
export const auth = betterAuth({
  // ...existing config...
  user: {
    changeEmail: {
      enabled: true,
      // Uses existing sendVerificationEmail callback
    },
  },
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| env var only for API key | Per-user encrypted key in DB + env var fallback | This phase | Users can set their own Claude API key via Settings |
| Theme in localStorage only | Theme in DB (source of truth) + localStorage (instant response) | This phase | Theme persists across devices |
| Default template/intensity hardcoded | User-configurable defaults in DB | This phase | Personalized creation flows |

**No deprecated/outdated patterns to migrate from:** All existing infrastructure is current and compatible.

## Open Questions

1. **Anthropic Client Per-User Key Integration**
   - What we know: The current `getAnthropicClient()` singleton reads from `process.env.ANTHROPIC_API_KEY`. This phase stores a per-user key in the DB but the AI features (tailor, patch-latex, etc.) still use the env var.
   - What's unclear: Should we refactor `getAnthropicClient()` to accept an optional key parameter, or create a `getUserAnthropicClient(userId)` that reads from DB with env var fallback?
   - Recommendation: Add a `getAnthropicClientForUser(userId)` function that checks DB first, falls back to env var. This can be a task within this phase since the settings page stores the key and it should be usable immediately. The function creates a new (non-cached) Anthropic instance with the user's key.

2. **Email Re-verification Flow**
   - What we know: Better Auth's `changeEmail` sends a verification email to the new address. The email is only updated after verification.
   - What's unclear: What UI feedback does the user see? How do we handle the in-between state?
   - Recommendation: After calling `changeEmail()`, show inline success message: "Verification email sent to {newEmail}. Your email will update once verified." The form reverts to showing the current (old) email. No special loading state needed -- the session will reflect the new email once verified.

3. **Pipeline Bar Click Navigation**
   - What we know: Clicking a pipeline segment should navigate to /applications filtered to that status.
   - What's unclear: Does the Applications page support URL-based filtering (e.g., `/applications?status=applied`)?
   - Recommendation: The click handler should use `router.push('/applications?status=applied')`. The Applications page may not support this yet -- add a simple useSearchParams check to pre-filter the kanban view. This is a small addition that can be part of the dashboard task.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 |
| Config file | `/vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DASH-01 | Dashboard API returns correct stats (resume count, app count, avg score) | unit | `npx vitest run src/__tests__/dashboard-api.test.ts -x` | No - Wave 0 |
| DASH-02 | Dashboard API returns application counts grouped by status | unit | `npx vitest run src/__tests__/dashboard-api.test.ts -x` | No - Wave 0 |
| DASH-03 | Quick action buttons render and open dialogs | manual-only | N/A (UI interaction) | N/A |
| SETT-01 | Profile name update via Better Auth | manual-only | N/A (requires auth session) | N/A |
| SETT-02 | Settings API key encrypt/store/mask round-trip | unit | `npx vitest run src/__tests__/settings-repository.test.ts -x` | No - Wave 0 |
| SETT-03 | Settings repository persists theme preference | unit | `npx vitest run src/__tests__/settings-repository.test.ts -x` | No - Wave 0 |
| SETT-04 | Settings repository persists default template and intensity | unit | `npx vitest run src/__tests__/settings-repository.test.ts -x` | No - Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/dashboard-api.test.ts` -- covers DASH-01, DASH-02 (aggregation queries against in-memory DB)
- [ ] `src/__tests__/settings-repository.test.ts` -- covers SETT-02, SETT-03, SETT-04 (CRUD + encryption round-trip)
- [ ] `drizzle/0004_*.sql` -- migration file for new user_settings columns (must exist before tests run)

*(Existing test infrastructure covers the framework and patterns. New test files follow the established `src/__tests__/` convention with `initDb(':memory:')` setup.)*

## Sources

### Primary (HIGH confidence)
- Project codebase direct inspection: `src/lib/db/schema.ts`, `src/lib/crypto/api-key-encryption.ts`, `src/lib/auth.ts`, `src/lib/auth-client.ts`, all API routes, all repositories
- [Better Auth Users & Accounts docs](https://better-auth.com/docs/concepts/users-accounts) -- `updateUser()`, `changeEmail()` APIs verified
- [Drizzle ORM Select docs](https://orm.drizzle.team/docs/select) -- aggregation functions `count()`, `avg()`, `groupBy()`
- [Drizzle ORM Count Rows guide](https://orm.drizzle.team/docs/guides/count-rows) -- `count()` and `db.$count()` patterns

### Secondary (MEDIUM confidence)
- [Better Auth changeEmail GitHub issue #3424](https://github.com/better-auth/better-auth/issues/3424) -- confirmed `changeEmail` sends verification before updating
- [Drizzle ORM Utils](https://orm.drizzle.team/docs/query-utils) -- `$count` utility

### Tertiary (LOW confidence)
- None -- all findings verified with primary sources or codebase

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed and in use
- Architecture: HIGH -- follows established project patterns exactly (repositories, API routes, requireAuth, dialogs)
- Pitfalls: HIGH -- identified through direct codebase inspection (API key singleton, missing migration, changeEmail config)
- Dashboard queries: HIGH -- Drizzle aggregation verified with official docs
- Better Auth profile API: MEDIUM -- `updateUser` and `changeEmail` verified with official docs, but email re-verification UX flow is discretionary

**Research date:** 2026-03-19
**Valid until:** 2026-04-19 (stable -- no fast-moving dependencies)
