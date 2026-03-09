---
phase: 1
slug: document-model-latex-pipeline
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-09
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | none — Wave 0 installs |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | EDIT-02 | unit | `npx vitest run src/__tests__/resume-model.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-01 | 02 | 1 | EDIT-02 | unit | `npx vitest run src/__tests__/latex-escape.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 1 | EDIT-03 | unit | `npx vitest run src/__tests__/template-render.test.ts` | ❌ W0 | ⬜ pending |
| 01-03-01 | 03 | 2 | EDIT-02 | integration | `npx vitest run src/__tests__/compile-api.test.ts` | ❌ W0 | ⬜ pending |
| 01-03-02 | 03 | 2 | EDIT-02 | integration | `npx vitest run src/__tests__/ats-validation.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest` + `@testing-library/react` — test framework installation
- [ ] `src/__tests__/resume-model.test.ts` — stubs for ResumeDocument model validation
- [ ] `src/__tests__/latex-escape.test.ts` — stubs for LaTeX escaping
- [ ] `src/__tests__/template-render.test.ts` — stubs for template rendering
- [ ] `src/__tests__/compile-api.test.ts` — stubs for compilation API
- [ ] `src/__tests__/ats-validation.test.ts` — stubs for ATS parseability

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PDF visual quality | EDIT-02 | Typography and layout quality requires human judgment | Open generated PDF, verify professional appearance, check spacing/alignment |
| Template visual distinction | EDIT-03 | Template aesthetics require visual comparison | Generate PDFs with all 3 templates, verify they look meaningfully different |
| ATS copy-paste test | EDIT-02 | Simulates real recruiter workflow | Open PDF, Ctrl+A, paste into text editor, verify all content preserved |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
