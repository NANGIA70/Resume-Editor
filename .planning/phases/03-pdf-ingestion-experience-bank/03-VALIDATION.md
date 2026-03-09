---
phase: 3
slug: pdf-ingestion-experience-bank
status: draft
nyquist_compliant: false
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
| 03-01-01 | 01 | 1 | INPT-03 | unit | `npx vitest run src/__tests__/experience-bank-db.test.ts` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | INPT-01 | unit | `npx vitest run src/__tests__/pdf-parse.test.ts` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | INPT-01 | unit | `npx vitest run src/__tests__/upload-ui.test.ts` | ❌ W0 | ⬜ pending |
| 03-04-01 | 04 | 3 | INPT-03 | unit | `npx vitest run src/__tests__/experience-bank-ui.test.ts` | ❌ W0 | ⬜ pending |
| 03-05-01 | 05 | 4 | INPT-01 | integration | `npx vitest run src/__tests__/ingestion-integration.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `better-sqlite3` + `drizzle-orm` + `drizzle-kit` — database dependencies
- [ ] `@anthropic-ai/sdk` — Claude API client
- [ ] `react-dropzone` — file upload
- [ ] `@unified-latex/unified-latex-util-parse` — LaTeX parsing (if included)
- [ ] Test stubs for all Phase 3 test files

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PDF parsing accuracy for real resumes | INPT-01 | Requires varied real-world resume PDFs | Upload 3 different resume PDFs, verify sections parsed correctly |
| Experience bank UX flow | INPT-03 | UX smoothness requires human judgment | Create, edit, delete entries across all categories |
| Parsed content auto-populates bank | INPT-03 | End-to-end flow spanning UI and database | Upload PDF, verify bank entries created, review and keep/discard |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 25s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
