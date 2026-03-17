# Requirements: ResumeForge

**Defined:** 2026-03-09
**Core Value:** Given a resume and a job description, produce a meaningfully better-targeted resume — not just keyword stuffing, but intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## v1 Requirements (Shipped)

### Input & Parsing

- [x] **INPT-01**: User can upload a resume as PDF and have it parsed into structured data
- [x] **INPT-02**: User can paste or type a target job description
- [x] **INPT-03**: User can create and manage a full experience bank (projects, jobs, skills, certifications, education)

### AI Tailoring

- [x] **TAIL-01**: User can receive AI-powered content rewriting of their resume via Claude API
- [x] **TAIL-02**: User can see a match score showing how well their resume aligns with the JD
- [x] **TAIL-03**: User can choose from four intensity levels: keyword alignment, minor tweaks, balanced restructure, complete restart
- [x] **TAIL-04**: AI suggests content swaps from the experience bank based on JD relevance
- [x] **TAIL-05**: User can see inline change annotations and accept/reject each suggestion individually

### Editor & Output

- [x] **EDIT-01**: User can edit resume content through a visual editor (LaTeX hidden behind the scenes)
- [x] **EDIT-02**: LaTeX-based PDF generation produces professional, ATS-friendly output
- [x] **EDIT-03**: User can choose from 3-5 ATS-friendly resume templates

### Analysis & Feedback

- [x] **ANLZ-01**: User receives ATS compatibility checks on their resume
- [x] **ANLZ-02**: User receives section-by-section feedback (summary, experience, skills, education)
- [x] **ANLZ-03**: Each AI suggestion includes an explanation of why the change was recommended
- [x] **ANLZ-04**: ATS score updates in real-time as the user edits

## v2 Requirements (Active)

### Authentication

- [ ] **AUTH-01**: User can sign up with email and password
- [ ] **AUTH-02**: User can sign in with Google OAuth
- [ ] **AUTH-03**: User session persists across browser refresh
- [ ] **AUTH-04**: Unauthenticated users are redirected to login from protected routes
- [ ] **AUTH-05**: User can log out

### UI Shell & Theme

- [ ] **SHELL-01**: Landing page with value proposition, before/after example, and CTA
- [ ] **SHELL-02**: Sidebar navigation with Dashboard, Resumes, Applications, Experience Bank, Settings
- [ ] **SHELL-03**: Dark and light mode with system theme detection
- [ ] **SHELL-04**: Theme toggle accessible from navigation

### Resume Management

- [ ] **RESM-01**: User can view all resumes as a card grid (Resume Bank)
- [ ] **RESM-02**: User can create a new resume (upload or template)
- [ ] **RESM-03**: User can duplicate, edit, or delete a resume from the card grid
- [ ] **RESM-04**: User can switch between open resumes via tabs in the editor

### Input & Parsing

- [ ] **INPT-04**: User can upload a Word document (.docx) and have it parsed into structured data

### Application Tracking

- [ ] **APPL-01**: User can create an application linked to a resume and JD
- [ ] **APPL-02**: User can view applications as a kanban board (Saved/Applied/Phone Screen/Onsite/Offer/Rejected)
- [ ] **APPL-03**: User can drag applications between kanban columns to update status
- [ ] **APPL-04**: Application cards display company, role, match score badge, and last activity

### Dashboard

- [ ] **DASH-01**: Dashboard shows stats cards (total resumes, active applications, avg match score)
- [ ] **DASH-02**: Dashboard shows application pipeline summary by stage
- [ ] **DASH-03**: Dashboard provides quick actions (New Resume, New Application)

### Settings

- [ ] **SETT-01**: User can view and edit profile (name, email)
- [ ] **SETT-02**: User can manage their Claude API key (encrypted storage, masked display)
- [ ] **SETT-03**: User can set theme preference (dark/light/system) persisted to account
- [ ] **SETT-04**: User can set default template and tailoring intensity

### Experience Bank Enhancement

- [ ] **EXPB-01**: System detects near-duplicate experience entries across resume versions
- [ ] **EXPB-02**: User can review and merge duplicate entries with side-by-side comparison

### AI Enhancement

- [ ] **AITL-01**: User can toggle "Deep Analysis" mode before selecting tailoring intensity
- [ ] **AITL-02**: Deep Analysis runs multi-persona review (recruiter, hiring manager, ATS, domain expert) and generates ideal reference versions before producing suggestions
- [ ] **AITL-03**: User can generate a cover letter from their resume, experience bank, and target JD (table format — user's personal template to be provided)

## Future Requirements

Priority-ordered for post-v2 consideration.

1. **TAIL-06**: Chatbot interface for iterative refinement of resume content
2. **EDIT-04**: Raw LaTeX editor for power-user editing
3. **PLAT-03**: LinkedIn profile import to auto-populate experience bank
4. **TAIL-07**: Multiple output variations displayed side-by-side for comparison
5. **PLAT-02**: Payment and billing system for public launch

## Out of Scope

| Feature | Reason |
|---------|--------|
| Keyword stuffing / aggressive keyword injection | Modern ATS detects stuffing; recruiters reject keyword-stuffed resumes |
| Fully automated one-click generation | Produces generic results; removes user agency |
| Auto-apply / mass application | Volume-over-quality approach; ethical concerns |
| AI detection evasion | Unreliable, arms race, ethically questionable |
| Complex multi-column / graphic-heavy templates | Break ATS parsing; focus on clean typography |
| Mobile-native app | Resume editing on mobile is poor UX; web-first |
| Overleaf direct integration | No public API; build own LaTeX editor instead |
| Real-time collaboration / resume sharing | Massive complexity (WebSocket sync, conflict resolution); not core value |
| Chrome extension for job saving | High maintenance browser extension across changing job board DOMs |
| Custom kanban columns | Complicates data model; fixed 6 columns cover 99% of workflows |
| Calendar integration | OAuth scope expansion + timezone edge cases for secondary feature |
| Email notifications / reminders | Email infrastructure overhead; use in-app indicators instead |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

### v1 (Complete)

| Requirement | Phase | Phase Name | Status |
|-------------|-------|------------|--------|
| INPT-01 | 3 | PDF Ingestion & Experience Bank | Complete |
| INPT-02 | 4 | AI Tailoring | Complete |
| INPT-03 | 3 | PDF Ingestion & Experience Bank | Complete |
| TAIL-01 | 4 | AI Tailoring | Complete |
| TAIL-02 | 4 | AI Tailoring | Complete |
| TAIL-03 | 4 | AI Tailoring | Complete |
| TAIL-04 | 4 | AI Tailoring | Complete |
| TAIL-05 | 4 | AI Tailoring | Complete |
| EDIT-01 | 2 | Visual Editor | Complete |
| EDIT-02 | 1 | Document Model & LaTeX Pipeline | Complete |
| EDIT-03 | 1 | Document Model & LaTeX Pipeline | Complete |
| ANLZ-01 | 5 | Analysis & Feedback | Complete |
| ANLZ-02 | 5 | Analysis & Feedback | Complete |
| ANLZ-03 | 5 | Analysis & Feedback | Complete |
| ANLZ-04 | 5 | Analysis & Feedback | Complete |

### v2 (Pending)

| Requirement | Phase | Phase Name | Status |
|-------------|-------|------------|--------|
| AUTH-01 | — | — | Pending |
| AUTH-02 | — | — | Pending |
| AUTH-03 | — | — | Pending |
| AUTH-04 | — | — | Pending |
| AUTH-05 | — | — | Pending |
| SHELL-01 | — | — | Pending |
| SHELL-02 | — | — | Pending |
| SHELL-03 | — | — | Pending |
| SHELL-04 | — | — | Pending |
| RESM-01 | — | — | Pending |
| RESM-02 | — | — | Pending |
| RESM-03 | — | — | Pending |
| RESM-04 | — | — | Pending |
| INPT-04 | — | — | Pending |
| APPL-01 | — | — | Pending |
| APPL-02 | — | — | Pending |
| APPL-03 | — | — | Pending |
| APPL-04 | — | — | Pending |
| DASH-01 | — | — | Pending |
| DASH-02 | — | — | Pending |
| DASH-03 | — | — | Pending |
| SETT-01 | — | — | Pending |
| SETT-02 | — | — | Pending |
| SETT-03 | — | — | Pending |
| SETT-04 | — | — | Pending |
| EXPB-01 | — | — | Pending |
| EXPB-02 | — | — | Pending |
| AITL-01 | — | — | Pending |
| AITL-02 | — | — | Pending |
| AITL-03 | — | — | Pending |

**Coverage:**
- v1 requirements: 15 total (all complete)
- v2 requirements: 27 total
- Mapped to phases: 0 (pending roadmap creation)
- Unmapped: 27

---
*Requirements defined: 2026-03-09*
*Last updated: 2026-03-16 after v2.0 milestone requirements definition*
