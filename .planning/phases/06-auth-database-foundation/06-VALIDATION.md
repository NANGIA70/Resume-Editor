---
phase: 6
slug: auth-database-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 6 — Validation Strategy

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
| (populated during planning) | | | AUTH-01 | integration | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | AUTH-02 | integration | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | AUTH-03 | unit | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | AUTH-04 | integration | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |
| (populated during planning) | | | AUTH-05 | integration | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/auth/` — test directory for auth integration tests
- [ ] Auth test helpers — mock session, mock user factory
- [ ] Database test helpers — migration runner for in-memory test DB

*Existing vitest infrastructure covers unit testing. Auth-specific test utilities needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Google OAuth flow | AUTH-02 | Requires real Google OAuth consent screen | Click "Continue with Google", authorize, verify redirect to app |
| Email verification delivery | AUTH-01 | Requires real Resend email delivery | Sign up, check email inbox, click verification link |
| Session persistence across refresh | AUTH-03 | Browser state interaction | Log in, close tab, reopen, verify still authenticated |

*Core auth logic (password hashing, session creation, route protection) has automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
