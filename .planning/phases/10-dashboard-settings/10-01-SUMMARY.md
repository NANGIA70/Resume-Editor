---
phase: 10-dashboard-settings
plan: 01
subsystem: api, database
tags: [drizzle, zod, settings, dashboard, anthropic, better-auth, encryption]

# Dependency graph
requires:
  - phase: 06-auth-database
    provides: "user_settings table, AES-256-GCM encryption, requireAuth, Better Auth config"
  - phase: 08-resume-management
    provides: "resumes table for dashboard counts"
  - phase: 09-application-tracker
    provides: "applications table for dashboard counts and status aggregation"
provides:
  - "Settings repository with UPSERT pattern (settingsRepository)"
  - "Dashboard data aggregation function (getDashboardData)"
  - "GET /api/dashboard endpoint"
  - "GET/PUT /api/settings endpoints"
  - "PUT/DELETE /api/settings/api-key endpoints"
  - "PUT /api/settings/profile endpoint"
  - "getAnthropicClientForUser(userId) with DB-first key, env fallback"
  - "Zod validation schemas for settings, API key, profile"
  - "Better Auth changeEmail enabled"
affects: [10-02-PLAN, 10-03-PLAN, 11-experience-bank]

# Tech tracking
tech-stack:
  added: []
  patterns: ["UPSERT with onConflictDoUpdate for settings", "extracted getDashboardData for testability", "per-user Anthropic client with DB-first key lookup"]

key-files:
  created:
    - src/lib/db/settings-repository.ts
    - src/lib/db/settings-schema.ts
    - src/lib/db/dashboard-data.ts
    - src/app/api/dashboard/route.ts
    - src/app/api/settings/route.ts
    - src/app/api/settings/api-key/route.ts
    - src/app/api/settings/profile/route.ts
    - src/__tests__/settings-repository.test.ts
    - src/__tests__/dashboard-api.test.ts
    - drizzle/0004_brave_jimmy_woo.sql
  modified:
    - src/lib/db/schema.ts
    - src/lib/ai/client.ts
    - src/lib/auth.ts

key-decisions:
  - "Extracted getDashboardData into shared module for testability (not testing through HTTP)"
  - "Profile route handles name only; email changes via client-side Better Auth changeEmail"
  - "Per-user Anthropic client returns new instance (not cached) to avoid key leakage between users"

patterns-established:
  - "UPSERT pattern: Drizzle insert().onConflictDoUpdate() for user settings"
  - "Dashboard data extraction: shared function callable from API route and tests"
  - "Masked API key: server-side decrypt, return only first 7 chars + dots"

requirements-completed: [DASH-01, DASH-02, SETT-01, SETT-02, SETT-03, SETT-04]

# Metrics
duration: 5min
completed: 2026-03-19
---

# Phase 10 Plan 01: Dashboard & Settings Backend Summary

**Settings CRUD with UPSERT pattern, dashboard aggregation endpoint, encrypted API key management, and per-user Anthropic client**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-19T20:42:13Z
- **Completed:** 2026-03-19T20:47:31Z
- **Tasks:** 2
- **Files modified:** 15

## Accomplishments
- Extended user_settings schema with themePreference, defaultTemplate, defaultIntensity columns plus Drizzle migration
- Created settingsRepository with UPSERT pattern, masked key retrieval, and full CRUD operations
- Built 5 API endpoints: dashboard data, settings CRUD, API key encrypt/remove, profile name update
- Added getAnthropicClientForUser that prefers user's DB-stored key over env var
- Enabled Better Auth changeEmail for client-side email change flows
- 34 tests covering repository CRUD, userId isolation, encryption, masking, dashboard aggregation, Zod validation

## Task Commits

Each task was committed atomically:

1. **Task 1: Schema migration, settings repository, Zod schemas, and tests** - `be67b79` (feat)
2. **Task 2: Dashboard API, settings API routes, profile route, API key route, auth config, Anthropic client** - `42f511c` (feat)

## Files Created/Modified
- `src/lib/db/schema.ts` - Added themePreference, defaultTemplate, defaultIntensity columns to userSettings + type exports
- `src/lib/db/settings-repository.ts` - Settings CRUD with UPSERT, masked key, clearApiKey
- `src/lib/db/settings-schema.ts` - Zod schemas for updateSettings, updateApiKey, updateProfile
- `src/lib/db/dashboard-data.ts` - getDashboardData function with 5 Drizzle queries + settings check
- `src/app/api/dashboard/route.ts` - GET /api/dashboard returning aggregated stats
- `src/app/api/settings/route.ts` - GET/PUT /api/settings for user preferences
- `src/app/api/settings/api-key/route.ts` - PUT/DELETE for encrypted API key management
- `src/app/api/settings/profile/route.ts` - PUT for user name updates
- `src/lib/ai/client.ts` - Added getAnthropicClientForUser with DB-first key lookup
- `src/lib/auth.ts` - Enabled changeEmail in Better Auth config
- `drizzle/0004_brave_jimmy_woo.sql` - Migration adding 3 columns to user_settings
- `src/__tests__/settings-repository.test.ts` - 23 tests for repository + Zod validation
- `src/__tests__/dashboard-api.test.ts` - 11 tests for dashboard aggregation

## Decisions Made
- Extracted getDashboardData into shared module for testability rather than testing through HTTP
- Profile route handles name only; email changes must go through Better Auth client-side changeEmail (handles verification flow)
- Per-user Anthropic client creates new (non-cached) instance to prevent key leakage between users
- Graceful fallback: if user key decryption fails, falls back to env var Anthropic client

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Pre-existing test failure in `src/__tests__/jd-analyzer.test.ts` (model name mismatch: `claude-haiku-4-5-20251001` vs `claude-haiku-4-5-20250315`). Not caused by this plan's changes. Logged as out-of-scope.

## User Setup Required

None - no external service configuration required. Existing SERVER_ENCRYPTION_KEY env var already in use.

## Next Phase Readiness
- All API endpoints ready for Dashboard UI (Plan 02) and Settings UI (Plan 03) consumption
- getAnthropicClientForUser available for AI routes to use user-stored keys
- Better Auth changeEmail enabled for client-side email update flow

## Self-Check: PASSED

All 11 created files verified present. Both task commits (be67b79, 42f511c) verified in git log.

---
*Phase: 10-dashboard-settings*
*Completed: 2026-03-19*
