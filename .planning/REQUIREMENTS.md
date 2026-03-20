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

## v2 Requirements (Complete)

### Authentication

- [x] **AUTH-01**: User can sign up with email and password
- [x] **AUTH-02**: User can sign in with Google OAuth
- [x] **AUTH-03**: User session persists across browser refresh
- [x] **AUTH-04**: Unauthenticated users are redirected to login from protected routes
- [x] **AUTH-05**: User can log out

### UI Shell & Theme

- [x] **SHELL-01**: Landing page with value proposition, before/after example, and CTA
- [x] **SHELL-02**: Sidebar navigation with Dashboard, Resumes, Applications, Experience Bank, Settings
- [x] **SHELL-03**: Dark and light mode with system theme detection
- [x] **SHELL-04**: Theme toggle accessible from navigation

### Resume Management

- [x] **RESM-01**: User can view all resumes as a card grid (Resume Bank)
- [x] **RESM-02**: User can create a new resume (upload or template)
- [x] **RESM-03**: User can duplicate, edit, or delete a resume from the card grid
- [x] **RESM-04**: User can switch between open resumes via tabs in the editor

### Input & Parsing

- [x] **INPT-04**: User can upload a Word document (.docx) and have it parsed into structured data

### Application Tracking

- [x] **APPL-01**: User can create an application linked to a resume and JD
- [x] **APPL-02**: User can view applications as a kanban board (Saved/Applied/Phone Screen/Onsite/Offer/Rejected)
- [x] **APPL-03**: User can drag applications between kanban columns to update status
- [x] **APPL-04**: Application cards display company, role, match score badge, and last activity

### Dashboard

- [x] **DASH-01**: Dashboard shows stats cards (total resumes, active applications, avg match score)
- [x] **DASH-02**: Dashboard shows application pipeline summary by stage
- [x] **DASH-03**: Dashboard provides quick actions (New Resume, New Application)

### Settings

- [x] **SETT-01**: User can view and edit profile (name, email)
- [x] **SETT-02**: User can manage their Claude API key (encrypted storage, masked display)
- [x] **SETT-03**: User can set theme preference (dark/light/system) persisted to account
- [x] **SETT-04**: User can set default template and tailoring intensity

### Experience Bank Enhancement

- [x] **EXPB-01**: System detects near-duplicate experience entries across resume versions
- [x] **EXPB-02**: User can review and merge duplicate entries with side-by-side comparison

### AI Enhancement

- [x] **AITL-01**: User can toggle "Deep Analysis" mode before selecting tailoring intensity
- [x] **AITL-02**: Deep Analysis runs multi-persona review (recruiter, hiring manager, ATS, domain expert) and generates ideal reference versions before producing suggestions
- [x] **AITL-03**: User can generate a cover letter from their resume, experience bank, and target JD (table format — user's personal template to be provided)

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

### v2 (Complete)

| Requirement | Phase | Phase Name | Status |
|-------------|-------|------------|--------|
| AUTH-01 | 6 | Auth & Database Foundation | Complete |
| AUTH-02 | 6 | Auth & Database Foundation | Complete |
| AUTH-03 | 6 | Auth & Database Foundation | Complete |
| AUTH-04 | 6 | Auth & Database Foundation | Complete |
| AUTH-05 | 6 | Auth & Database Foundation | Complete |
| SHELL-01 | 7 | UI Shell & Theme System | Complete |
| SHELL-02 | 7 | UI Shell & Theme System | Complete |
| SHELL-03 | 7 | UI Shell & Theme System | Complete |
| SHELL-04 | 7 | UI Shell & Theme System | Complete |
| RESM-01 | 8 | Resume Management | Complete |
| RESM-02 | 8 | Resume Management | Complete |
| RESM-03 | 8 | Resume Management | Complete |
| RESM-04 | 8 | Resume Management | Complete |
| INPT-04 | 8 | Resume Management | Complete |
| APPL-01 | 9 | Application Tracker | Complete |
| APPL-02 | 9 | Application Tracker | Complete |
| APPL-03 | 9 | Application Tracker | Complete |
| APPL-04 | 9 | Application Tracker | Complete |
| DASH-01 | 10 | Dashboard & Settings | Complete |
| DASH-02 | 10 | Dashboard & Settings | Complete |
| DASH-03 | 10 | Dashboard & Settings | Complete |
| SETT-01 | 10 | Dashboard & Settings | Complete |
| SETT-02 | 10 | Dashboard & Settings | Complete |
| SETT-03 | 10 | Dashboard & Settings | Complete |
| SETT-04 | 10 | Dashboard & Settings | Complete |
| EXPB-01 | 11 | Experience Bank Dedup & AI Enhancement | Complete |
| EXPB-02 | 11 | Experience Bank Dedup & AI Enhancement | Complete |
| AITL-01 | 11 | Experience Bank Dedup & AI Enhancement | Complete |
| AITL-02 | 11 | Experience Bank Dedup & AI Enhancement | Complete |
| AITL-03 | 11 | Experience Bank Dedup & AI Enhancement | Complete |

**Coverage:**
- v1 requirements: 15 total (all complete)
- v2 requirements: 30 total (all complete — Phases 6-11 shipped 2026-03-20)
- Mapped to phases: 30/30 (100%)
- Unmapped: 0
- Note: Phase 11.1 is a quality overhaul of existing features, not a new requirement

---
*Requirements defined: 2026-03-09*
*Last updated: 2026-03-20 after Phase 11 complete — all 30 v2 requirements shipped*
