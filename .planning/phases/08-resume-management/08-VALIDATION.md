---
phase: 8
slug: resume-management
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-18
---

# Phase 8 — Validation Strategy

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

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| (populated during planning) | | | RESM-01 | component | `npx vitest run` | W0 | pending |
| (populated during planning) | | | RESM-02 | integration | `npx vitest run` | W0 | pending |
| (populated during planning) | | | RESM-03 | integration | `npx vitest run` | W0 | pending |
| (populated during planning) | | | RESM-04 | component | `npx vitest run` | W0 | pending |
| (populated during planning) | | | INPT-04 | integration | `npx vitest run` | W0 | pending |

---

## Wave 0 Requirements

- [ ] Resume repository tests (CRUD, userId scoping)
- [ ] Resume API route tests (auth, validation)
- [ ] DOCX parsing tests
- [ ] Editor auto-save tests
- [ ] Tab management tests

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Card grid visual layout | RESM-01 | Subjective design review | Visit /resumes, verify card layout, scores, dates |
| Tab switching UX | RESM-04 | Browser interaction | Open 2+ resumes in tabs, switch between, verify no data loss |
| Auto-save indicator | RESM-04 | Visual feedback timing | Edit a resume, watch for Saving.../Saved indicator |
| DOCX upload end-to-end | INPT-04 | Requires real .docx file | Upload a Word document, verify parsed result |

---

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
