---
phase: 2
slug: visual-editor
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-09
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (existing from Phase 1) |
| **Config file** | vitest.config.ts (existing) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~20 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | EDIT-01 | unit | `npx vitest run src/__tests__/split-pane.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 1 | EDIT-01 | unit | `npx vitest run src/__tests__/pdf-preview.test.ts` | ❌ W0 | ⬜ pending |
| 02-03-01 | 03 | 2 | EDIT-01 | unit | `npx vitest run src/__tests__/section-forms.test.ts` | ❌ W0 | ⬜ pending |
| 02-04-01 | 04 | 3 | EDIT-01 | unit | `npx vitest run src/__tests__/drag-drop.test.ts` | ❌ W0 | ⬜ pending |
| 02-05-01 | 05 | 4 | EDIT-01 | integration | `npx vitest run src/__tests__/editor-integration.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `@dnd-kit/core` + `@dnd-kit/sortable` — drag-and-drop library
- [ ] `react-resizable-panels` — split-pane layout
- [ ] `zundo` — undo/redo middleware for Zustand
- [ ] Test stubs for all Phase 2 test files

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PDF preview visual fidelity | EDIT-01 | Preview rendering requires browser | Open editor, verify PDF renders in preview panel |
| Drag-and-drop UX smoothness | EDIT-01 | DnD interaction quality requires human judgment | Drag sections and bullets, verify smooth animation |
| Split-pane resize behavior | EDIT-01 | Layout responsiveness needs visual check | Resize panels, verify no content clipping |
| 2-second preview update | EDIT-01 | Timing perception is subjective | Edit field, verify preview updates within 2 seconds |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 20s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
