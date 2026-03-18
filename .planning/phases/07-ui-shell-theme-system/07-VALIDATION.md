---
phase: 7
slug: ui-shell-theme-system
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-18
---

# Phase 7 — Validation Strategy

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
| (populated during planning) | | | SHELL-01 | visual+unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | SHELL-02 | component | `npx vitest run` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | SHELL-03 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | SHELL-04 | component | `npx vitest run` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Theme toggle component tests
- [ ] Sidebar navigation component tests
- [ ] Route structure tests (landing public, dashboard protected)

*Existing vitest infrastructure covers unit testing. UI component test utilities from Phase 6 available.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Landing page visual quality | SHELL-01 | Subjective design review | Visit /, verify hero, before/after visual, CTAs, dark background aesthetic |
| Dark mode renders all components correctly | SHELL-03/04 | Visual contrast across 41 migrated files | Toggle dark/light mode, navigate all pages, verify no broken contrast |
| Sidebar collapse animation | SHELL-02 | Animation smoothness | Collapse/expand sidebar, verify icon-only rail, verify mobile hamburger |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
