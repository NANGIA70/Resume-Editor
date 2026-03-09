---
phase: 3
slug: pdf-ingestion-experience-bank
status: approved
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-09
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (existing) |
| **Config file** | vitest.config.ts (existing) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~25 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 25 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | INPT-03 | unit | `npx vitest run src/__tests__/bank-repository.test.ts` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | INPT-03 | unit | `npx vitest run src/__tests__/bank-api.test.ts` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | INPT-01 | unit | `npx vitest run src/__tests__/pdf-extractor.test.ts` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 1 | INPT-01 | unit | `npx vitest run src/__tests__/enrichment.test.ts src/__tests__/parse-api.test.ts` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | INPT-01 | unit | `npx vitest run src/__tests__/upload-ui.test.ts` | ❌ W0 | ⬜ pending |
| 03-04-01 | 04 | 3 | INPT-03 | unit | `npx vitest run src/__tests__/bank-ui.test.ts src/__tests__/seed-mapper.test.ts` | ❌ W0 | ⬜ pending |
| 03-05-01 | 05 | 3 | INPT-01 | integration | `npx vitest run src/__tests__/ingestion-integration.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `better-sqlite3` + `drizzle-orm` + `drizzle-kit` — database dependencies
- [ ] `@anthropic-ai/sdk` — Claude API client
- [ ] `react-dropzone` — file upload
- [ ] `@unified-latex/unified-latex-util-parse` — LaTeX parsing
- [ ] Dependencies installed within each plan's first task (TDD approach)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PDF parsing accuracy for real resumes | INPT-01 | Requires varied real-world resume PDFs | Upload 3 different resume PDFs, verify sections parsed correctly |
| Experience bank UX flow | INPT-03 | UX smoothness requires human judgment | Create, edit, delete entries across all categories |
| Parsed content auto-populates bank | INPT-03 | End-to-end flow spanning UI and database | Upload PDF, verify bank entries created, review and keep/discard |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 25s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-03-09
