---
phase: 5
slug: analysis-feedback
status: approved
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-16
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (existing) |
| **Config file** | vitest.config.ts (existing) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~35 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 35 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | ANLZ-01 | unit | `npx vitest run src/__tests__/ats-heuristic.test.ts` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 1 | ANLZ-02 | unit | `npx vitest run src/__tests__/section-scorer.test.ts` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 2 | ANLZ-01, ANLZ-04 | unit | `npx vitest run src/__tests__/ats-ui.test.tsx` | ❌ W0 | ⬜ pending |
| 05-04-01 | 04 | 2 | ANLZ-02 | unit | `npx vitest run src/__tests__/section-feedback-ui.test.tsx` | ❌ W0 | ⬜ pending |
| 05-05-01 | 05 | 3 | ANLZ-03 | unit | `npx vitest run src/__tests__/explanation-ui.test.tsx` | ❌ W0 | ⬜ pending |
| 05-06-01 | 06 | 3 | ANLZ-04 | unit | `npx vitest run src/__tests__/analysis-store.test.ts` | ❌ W0 | ⬜ pending |
| 05-07-01 | 07 | 4 | ALL | integration | `npx vitest run src/__tests__/analysis-integration.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Dependencies installed within each plan's TDD tasks

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| ATS indicator visual quality | ANLZ-01 | Color/icon design requires visual check | Verify inline indicators are clear, clickable, appropriate severity colors |
| Section score animation smoothness | ANLZ-04 | Animation timing requires visual check | Edit a bullet, verify score counter animates smoothly |
| Explanation panel UX flow | ANLZ-03 | Interaction quality requires human judgment | Expand explanation, verify full context is readable and useful |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 35s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-03-16
