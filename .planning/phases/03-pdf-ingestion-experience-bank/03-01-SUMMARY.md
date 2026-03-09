---
phase: 03-pdf-ingestion-experience-bank
plan: 01
subsystem: database
tags: [sqlite, drizzle-orm, better-sqlite3, zod, rest-api, crud]

# Dependency graph
requires:
  - phase: 02-visual-editor
    provides: "Visual editor, Zustand store, resume model"
provides:
  - "ExperienceBankEntry, ExperienceBankBullet, ExperienceBankCategory TypeScript types"
  - "SQLite database connection with Drizzle ORM (singleton with in-memory test support)"
  - "experience_bank Drizzle schema with JSON columns for bullets and skills"
  - "Zod validation schemas for bank entry CRUD"
  - "bankRepository data access layer (findAll, findById, create, update, archive, bulkCreate)"
  - "REST API routes: GET/POST /api/bank, GET/PUT/DELETE /api/bank/[id], POST /api/bank/seed"
affects: [03-pdf-ingestion-experience-bank, 04-ai-tailoring]

# Tech tracking
tech-stack:
  added: [better-sqlite3, drizzle-orm, drizzle-kit, "@types/better-sqlite3"]
  patterns: [repository-pattern, singleton-db-connection, soft-delete-via-archive, json-columns-for-nested-data]

key-files:
  created:
    - src/types/experience-bank.ts
    - src/lib/db/index.ts
    - src/lib/db/schema.ts
    - src/lib/db/bank-schema.ts
    - src/lib/db/bank-repository.ts
    - src/app/api/bank/route.ts
    - src/app/api/bank/[id]/route.ts
    - src/app/api/bank/seed/route.ts
    - src/__tests__/bank-repository.test.ts
    - src/__tests__/bank-api.test.ts
    - drizzle.config.ts
  modified:
    - .gitignore

key-decisions:
  - "Raw better-sqlite3 transactions for bulkCreate instead of Drizzle async transactions (better-sqlite3 is synchronous)"
  - "Database stored in .data/ directory, gitignored"
  - "getDb() singleton pattern with initDb(':memory:') for test isolation"
  - "JSON columns for bullets and skills arrays (avoids over-normalization)"
  - "Soft-delete via archived boolean field, not hard delete"
  - "Next.js App Router async params pattern (Promise<{ id: string }>)"

patterns-established:
  - "Repository pattern: bankRepository object with async CRUD methods"
  - "In-memory SQLite for test isolation: initDb(':memory:') in beforeEach, closeDb() in afterEach"
  - "Zod schema hierarchy: full schema, create schema (omit id/timestamps), update schema (partial of create)"
  - "API route pattern: parse body with Zod, call repository, return NextResponse with appropriate status"

requirements-completed: [INPT-03]

# Metrics
duration: 6min
completed: 2026-03-09
---

# Phase 3 Plan 01: Database Setup + Experience Bank Model Summary

**SQLite database via Drizzle ORM with complete experience bank CRUD API, repository pattern, Zod validation, and 32 passing tests**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-09T18:38:10Z
- **Completed:** 2026-03-09T18:44:12Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments
- Complete experience bank data layer with TypeScript types, Drizzle schema, and repository CRUD
- REST API with 6 endpoints: list (with filters), create, get, update, soft-delete, and bulk-seed
- 32 total new tests (19 repository + 13 API) all passing
- In-memory SQLite support for fast, isolated test execution

## Task Commits

Each task was committed atomically:

1. **Task 1: Install deps, create types, Drizzle schema, and repository with TDD** - `6684a54` (feat)
2. **Task 2: Build experience bank REST API routes with TDD** - `fcc38a5` (feat)

## Files Created/Modified
- `src/types/experience-bank.ts` - ExperienceBankEntry, ExperienceBankBullet, ExperienceBankCategory types
- `src/lib/db/index.ts` - Database connection singleton with initDb/getDb/closeDb
- `src/lib/db/schema.ts` - Drizzle SQLite table definition for experience_bank
- `src/lib/db/bank-schema.ts` - Zod validation schemas (create, update, full entry)
- `src/lib/db/bank-repository.ts` - Repository with findAll, findById, create, update, archive, bulkCreate
- `src/app/api/bank/route.ts` - GET (list with filters) and POST (create) endpoints
- `src/app/api/bank/[id]/route.ts` - GET, PUT, DELETE for single entry
- `src/app/api/bank/seed/route.ts` - POST bulk-create from parsed resume
- `src/__tests__/bank-repository.test.ts` - 19 tests for repository CRUD and Zod validation
- `src/__tests__/bank-api.test.ts` - 13 tests for API route handlers
- `drizzle.config.ts` - Drizzle Kit configuration for SQLite
- `.gitignore` - Added .data/ and drizzle/ directories

## Decisions Made
- **Raw better-sqlite3 transactions for bulkCreate:** Drizzle's async transaction wrapper does not work with better-sqlite3's synchronous transaction API. Used raw prepared statements in a native better-sqlite3 transaction instead.
- **Database in .data/ directory:** Keeps database file organized and gitignored, separate from source code.
- **getDb() singleton with initDb(':memory:') for tests:** Allows production code to use file-based SQLite while tests use in-memory for speed and isolation.
- **JSON columns for bullets/skills:** Storing nested arrays as JSON text columns avoids over-normalization while preserving full round-trip fidelity.
- **Next.js App Router async params:** Route handlers use `Promise<{ id: string }>` for params, following the Next.js 15+ pattern.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] better-sqlite3 synchronous transaction incompatibility**
- **Found during:** Task 1 (bulkCreate implementation)
- **Issue:** Drizzle's `db.transaction(async (tx) => {...})` throws "Transaction function cannot return a promise" because better-sqlite3 is synchronous
- **Fix:** Replaced with raw better-sqlite3 prepared statement and native `db.transaction()` wrapper for synchronous atomic inserts
- **Files modified:** src/lib/db/bank-repository.ts
- **Verification:** bulkCreate tests pass with atomic inserts
- **Committed in:** 6684a54 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Essential fix for correctness. No scope creep.

## Issues Encountered
None beyond the transaction API incompatibility documented above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Experience bank data layer complete, ready for Plan 03-03 (Upload UI + parse review flow)
- Bank seeding endpoint available for Plan 03-04 (Experience bank UI + bank seeding)
- All 32 new tests pass, 189 total tests pass (excluding 03-02 in-progress parse-api tests)

---
*Phase: 03-pdf-ingestion-experience-bank*
*Completed: 2026-03-09*
