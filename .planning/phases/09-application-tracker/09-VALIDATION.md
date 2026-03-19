---
phase: 9
slug: application-tracker
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-19
---

# Phase 9 — Validation Strategy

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
| (populated during planning) | | | APPL-01 | integration | `npx vitest run src/__tests__/application` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | APPL-02 | component | `npx vitest run src/__tests__/application` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | APPL-03 | component | `npx vitest run src/__tests__/application` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | APPL-04 | component | `npx vitest run src/__tests__/application` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/application-repository.test.ts` — repository CRUD tests
- [ ] `src/__tests__/kanban-board.test.tsx` — kanban drag-and-drop tests

*Existing vitest infrastructure covers unit testing. Application-specific test utilities needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Drag-and-drop between columns | APPL-03 | Browser DnD events hard to simulate fully | Drag card from Saved to Applied, verify it moves and persists after refresh |
| Detail drawer interactions | APPL-04 | Complex drawer interactions with editable fields | Click card, edit notes, change status via dropdown, verify timeline updates |
| Post-tailoring prompt | APPL-01 | End-to-end flow across editor→tracker | Download tailored PDF, check "Track this?" prompt, verify application created |
| Mobile column tabs | APPL-02 | Mobile viewport behavior | Resize to mobile, verify tab-based column switching |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
