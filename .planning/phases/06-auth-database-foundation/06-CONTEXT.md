# Phase 6: Auth & Database Foundation - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

User accounts with email+password and Google OAuth, session management, email verification, and migrating all existing database tables to be userId-scoped. Includes per-user encrypted API key storage layer (UI comes in Phase 10). Does NOT include landing page, navigation, theme system, or any UI beyond the auth page itself.

</domain>

<decisions>
## Implementation Decisions

### Auth page layout
- Single /auth page with Login/Sign Up toggle tabs (not separate pages)
- Google OAuth "Continue with Google" button prominently on top
- "or" separator line, then email/password form below
- Premium design matching v2 direction (dark+light mode ready from day one)

### Email verification
- Required before access — users must click email verification link before using the app
- Transactional email via Resend (lightweight, dev-friendly)
- Branded HTML email with ResumeForge logo and prominent "Verify Email" button
- Unverified users see a "check your email" page after signup, cannot access protected routes

### Password policy
- Minimum 8 characters only — no forced special chars/numbers/uppercase
- Modern security guidance: length > complexity rules

### Error messages
- Vague for security: "Invalid email or password" for login failures
- Do not reveal whether an email exists in the system

### Post-signup flow
- After email verification, new users land directly on the dashboard (empty state with CTAs)
- No onboarding wizard — self-guided from dashboard
- Existing onboarding flow (upload resume) will be accessible from dashboard/resume bank

### Route protection
- Public routes: / (landing page, Phase 7) and /auth (login/signup/verify) only
- All other routes redirect to /auth when unauthenticated
- Defense-in-depth: Next.js middleware as first gate PLUS every API route independently verifies session (CVE-2025-29927 mitigation)
- Session expiry: redirect to /auth?redirect={current_url}, return after re-login

### Session management
- 30-day session duration
- Refresh token extends on activity
- JWT strategy (stateless, compatible with Better Auth + better-sqlite3)

### Data migration
- Auto-assign existing experience bank entries and JDs to the first user who signs up
- Add userId column to experience_bank and job_descriptions tables via migration
- Backfill existing rows with first user's ID

### Database migrations
- Switch from raw CREATE TABLE IF NOT EXISTS to Drizzle Kit migrations
- Migration files committed to git, versioned, repeatable
- Auth tables (users, accounts, sessions, verifications) created via migration

### Zustand store migration
- Add persist version number to useResumeStore
- Write migration function for schema changes
- Existing localStorage data migrates cleanly on next load (no data loss)

### API key storage
- Per-user encrypted API key column added to user settings table in this phase
- AES-256 encryption with SERVER_ENCRYPTION_KEY from .env
- Server-side .env ANTHROPIC_API_KEY as fallback for development only
- If user has no API key set, AI features blocked with clear message + link to settings
- Non-AI features (editor, resume bank, kanban) work without a key

### Claude's Discretion
- Better Auth configuration details (JWT vs session strategy specifics)
- Exact auth table schema (follow Better Auth defaults)
- Drizzle Kit configuration and migration file naming
- Encryption implementation details (IV generation, cipher mode)
- Middleware implementation pattern
- Test approach for auth flows

</decisions>

<specifics>
## Specific Ideas

- Auth page should feel premium and polished — first thing new users see after the landing page
- Google button on top encourages the lower-friction path
- The branded verification email sets the tone for the product experience
- "Invalid email or password" is deliberate — security over helpfulness for auth errors

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/db/index.ts`: Database singleton with initDb/getDb pattern — will need migration to Drizzle Kit managed initialization
- `src/lib/db/schema.ts`: Drizzle ORM schema for experience_bank and job_descriptions — needs userId FK column added
- `src/lib/db/bank-repository.ts` and `jd-repository.ts`: Repository pattern for CRUD — all queries need userId scoping
- `src/components/ui/`: Full shadcn/ui component library available for auth forms (Button, Input, Card, etc.)

### Established Patterns
- Drizzle ORM with better-sqlite3 for all database operations
- Repository pattern wrapping Drizzle queries (bank-repository, jd-repository)
- Zustand stores with persist middleware for client state
- API routes in src/app/api/ using NextResponse

### Integration Points
- `src/app/layout.tsx`: Bare root layout — needs auth provider wrapper
- 8 existing API routes: /api/bank, /api/bank/[id], /api/bank/seed, /api/compile, /api/parse, /api/jd, /api/jd/[id], /api/jd/[id]/analyze, /api/tailor — all need auth checks
- `src/lib/store/resume-store.ts`: Zustand persist without version — needs version + migration
- `src/app/page.tsx`: Current home page — will become editor page behind auth; landing page takes over /

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 06-auth-database-foundation*
*Context gathered: 2026-03-17*
