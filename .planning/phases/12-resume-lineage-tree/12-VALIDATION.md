---
phase: 12
slug: resume-lineage-tree
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| 12-01-01 | 01 | 1 | Schema + repo | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 12-02-01 | 02 | 1 | Tree viz | manual | visual check | N/A | ⬜ pending |
| 12-03-01 | 03 | 2 | Clone-on-tailor | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 12-04-01 | 04 | 2 | Diff view | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 12-05-01 | 05 | 3 | Cover letter | unit | `npx vitest run` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- Existing vitest infrastructure covers test framework needs
- Tests will be created alongside implementation tasks

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Tree visualization rendering | Tree viz | Canvas/SVG rendering | Open /lineage, verify tree layout |
| Hover tooltips on nodes | Tree viz | DOM interaction | Hover nodes, verify tooltip content |
| Diff side-by-side | Diff view | Visual comparison | Compare two resumes, verify highlighting |
| Card grid grouping | Card grid | Visual layout | Open /resumes, verify grouped children |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
