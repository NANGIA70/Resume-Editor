---
phase: 11
slug: experience-bank-dedup-ai-enhancement
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-19
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 3.x |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Dedup detection quality | EXPB-01 | Fuzzy matching threshold tuning | Parse 2 similar resumes, verify duplicates are detected |
| Side-by-side merge UI | EXPB-02 | Visual layout and interaction quality | Review duplicate pair, merge bullets, verify result |
| Deep Analysis persona quality | AITL-02 | AI output quality is subjective | Run Deep Analysis, verify 4 personas produce distinct insights |
| Cover letter table format | AITL-03 | LaTeX rendering fidelity | Generate table-format cover letter, verify PDF matches user's template |
| Cover letter prose format | AITL-03 | Content quality | Generate prose cover letter, verify professional tone |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
