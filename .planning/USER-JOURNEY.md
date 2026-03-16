# ResumeForge v2 — User Journey & Design Spec

**Created:** 2026-03-16
**Status:** Ready for implementation

## Design Direction

- **Tone:** Premium/exclusive meets friendly SaaS — sleek but approachable
- **Theme:** Dark AND light mode (user toggle)
- **Inspiration:** Claude decides — leverage ui-ux-pro-max, frontend-design, accessibility skills
- **Accessibility:** WCAG compliant (contrast-checker, use-of-color, link-purpose, refactor skills)
- **Stack:** Next.js + React + Tailwind + shadcn/ui (existing)

---

## Complete User Journey

### 1. Landing Page
- Marketing page with value proposition
- Before/after resume example
- "Get Started" CTA → auth
- Dark/light mode toggle
- Claude decides: interactive demo vs screenshots+video

### 2. Auth
- Email/password signup + Google OAuth
- First-time users → onboarding
- Returning users → dashboard

### 3. Onboarding (first time only)
- Upload first resume (.tex / .zip / PDF / start from templates)
- Parse → review → accept
- Seed experience bank
- → Dashboard

### 4. Dashboard (home screen)
- **Activity feed:** Claude picks most useful feed items
- **Stats cards at top:** Total resumes, active applications, avg match score
- **Application pipeline below:** Kanban-style counts (Saved / Applied / Phone Screen / Onsite / Offer / Rejected)
- **Quick actions:** "New Resume", "New Application", "Upload Resume"

### 5. Resume Bank
- Multiple base resumes as cards
- **Card info:** Minimal — name, last edited date, ATS score badge
- Actions per card: Edit, Duplicate, Delete, Tailor for JD
- "New Resume" button (upload or start from template)

### 6. Applications (JD Bank + Tracker)
- **Kanban board:** Drag cards between columns
- **Columns:** Saved → Applied → Phone Screen → Onsite → Offer | Rejected
- **Each application card:** Company, role, JD, linked resume variant, match score, status, notes
- Creating new application: paste JD → pick base resume → tailor → save

### 7. Experience Bank
- Full professional inventory (existing functionality)
- Auto-dedup + bullet merging across resume versions (#119)
- Category tabs, CRUD, seeding from parsed resumes

### 8. Tailoring Flow
- Stays as separate /jd page
- Pick base resume → paste/select JD → keywords → intensity → start
- Results in editor with inline diffs
- Save as application when done

### 9. Editor
- **Resume tabs:** Tab bar at top showing open resumes (like browser tabs)
- **Layout:** Claude improves based on UX best practices (current split-pane as baseline)
- Split-pane: visual editor + live PDF preview
- ATS indicators on bullets/sections
- Section feedback scores
- Tailoring toolbar when suggestions active

### 10. Settings
- Profile (name, email, avatar)
- API key management
- Theme (dark/light/system)
- Default template
- Default intensity level
- Notification preferences
- Export format preferences

---

## Navigation Structure

Claude designs — options considered:
- Sidebar nav (persistent left)
- Top nav + tabs
- Hybrid

Must include: Dashboard, Resumes, Applications, Experience Bank, Settings

---

## New Features Required (not in v1)

| Feature | Priority | Notes |
|---------|----------|-------|
| Landing page | High | Marketing + CTA |
| Auth (email + Google) | High | NextAuth or similar |
| Dashboard with activity feed | High | Home screen |
| Resume Bank (multiple resumes) | High | Currently single resume |
| Application tracker (kanban) | High | JD + resume + status |
| Settings page | Medium | Config, theme, API key |
| Resume tabs in editor | Medium | Quick-switch between resumes |
| Dark mode across all screens | High | Currently light only |

---

## Implementation Approach

Build everything — new screens + redesign existing screens for a complete v2 experience.
Use all available design skills: frontend-design, ui-ux-pro-max, contrast-checker, web-design-guidelines, composition-patterns, react-best-practices.

---

*Journey mapped: 2026-03-16*
*All decisions from user discussion*
