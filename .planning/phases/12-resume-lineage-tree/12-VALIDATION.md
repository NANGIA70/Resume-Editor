---
phase: 12
slug: resume-lineage-tree
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-25
---

# Phase 12 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (existing) |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 12-01-01 | 01 | 1 | LINEAGE-SCHEMA | unit | `npx drizzle-kit push --force && npx vitest run src/__tests__/resume-repository.test.ts -x` | Yes (existing) | pending |
| 12-01-02 | 01 | 1 | LINEAGE-TREE-REPO | unit | `npx vitest run src/__tests__/resume-repository.test.ts src/__tests__/cover-letter-repository.test.ts src/__tests__/lineage-schema.test.ts src/__tests__/lineage-store.test.ts -x` | Created in task (W0) | pending |
| 12-02-01 | 02 | 2 | LINEAGE-CLONE | unit | `npx vitest run -x` | N/A | pending |
| 12-02-02 | 02 | 2 | LINEAGE-EDITOR-CONTEXT | unit | `npx vitest run -x` | N/A | pending |
| 12-03-01 | 03 | 2 | LINEAGE-TREE-VIZ | smoke | `npx vitest run src/__tests__/lineage-tree.test.tsx -x` | Created in task (W0) | pending |
| 12-03-02 | 03 | 2 | LINEAGE-CARD-GRID | manual | visual check | N/A | pending |
| 12-04-01 | 04 | 3 | LINEAGE-DIFF | unit | `npx vitest run src/__tests__/diff-engine.test.ts -x` | Yes (existing, extended) | pending |
| 12-04-02 | 04 | 3 | LINEAGE-DIFF | manual | visual check (compare page) | N/A | pending |
| 12-05-01 | 05 | 3 | LINEAGE-COVER-LETTER | unit | `npx vitest run -x` | N/A | pending |
| 12-05-02 | 05 | 3 | LINEAGE-TRACKER-LINK, LINEAGE-ARCHIVE | unit | `npx vitest run -x` | N/A | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

All Wave 0 test scaffolds are created during Plan 01 Task 2 and Plan 03 Task 1:

- [x] `src/__tests__/lineage-schema.test.ts` -- covers LIN-01 (migration validation) -- created in Plan 01 Task 2
- [x] `src/__tests__/lineage-store.test.ts` -- covers LIN-06 (buildTree assembly) -- created in Plan 01 Task 2
- [x] `src/__tests__/lineage-tree.test.tsx` -- covers LIN-10 (React Flow smoke test) -- created in Plan 03 Task 1
- [x] Extend `src/__tests__/resume-repository.test.ts` -- covers LIN-02 through LIN-05, LIN-09 -- extended in Plan 01 Task 2
- [x] Extend `src/__tests__/diff-engine.test.ts` -- covers LIN-07 -- extended in Plan 04 Task 1

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Tree visualization rendering | LINEAGE-TREE-VIZ | Canvas/SVG rendering | Open /lineage, verify tree layout |
| Hover tooltips on nodes | LINEAGE-TREE-VIZ | DOM interaction | Hover nodes, verify tooltip content |
| Diff side-by-side | LINEAGE-DIFF | Visual comparison | Compare two resumes, verify highlighting |
| Card grid grouping | LINEAGE-CARD-GRID | Visual layout | Open /resumes, verify grouped children |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
