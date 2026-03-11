---
phase: 4
slug: ai-tailoring
status: approved
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-11
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (existing) |
| **Config file** | vitest.config.ts (existing) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | INPT-02 | unit | `npx vitest run src/__tests__/jd-storage.test.ts` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | TAIL-02 | unit | `npx vitest run src/__tests__/jd-analysis.test.ts` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 2 | TAIL-01, TAIL-03 | unit | `npx vitest run src/__tests__/tailoring-prompts.test.ts` | ❌ W0 | ⬜ pending |
| 04-03-01 | 03 | 2 | TAIL-04 | unit | `npx vitest run src/__tests__/bank-prefilter.test.ts` | ❌ W0 | ⬜ pending |
| 04-04-01 | 04 | 3 | TAIL-05 | unit | `npx vitest run src/__tests__/diff-engine.test.ts` | ❌ W0 | ⬜ pending |
| 04-05-01 | 05 | 3 | INPT-02 | unit | `npx vitest run src/__tests__/jd-input-ui.test.ts` | ❌ W0 | ⬜ pending |
| 04-06-01 | 06 | 4 | TAIL-02 | unit | `npx vitest run src/__tests__/match-score.test.ts` | ❌ W0 | ⬜ pending |
| 04-07-01 | 07 | 5 | ALL | integration | `npx vitest run src/__tests__/tailoring-integration.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `diff` npm package — word-level diffing
- [ ] Test stubs created within each plan's TDD tasks

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Inline diff visual quality | TAIL-05 | Red/green highlighting requires visual check | Tailor a resume, verify diffs are clear and readable |
| Intensity level differentiation | TAIL-03 | Requires human judgment on output quality | Run all 4 levels on same resume/JD, verify meaningfully different |
| Match score accuracy | TAIL-02 | Scoring correctness requires domain judgment | Compare score against manual keyword analysis |
| Swap suggestion relevance | TAIL-04 | Relevance requires human evaluation | Check that suggested swaps actually match JD requirements |
| 30-second response time | TAIL-01 | Timing perception | Tailor a resume, verify results appear within 30 seconds |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-03-11
