# Requirements: ResumeForge

**Defined:** 2026-03-09
**Core Value:** Given a resume and a job description, produce a meaningfully better-targeted resume — not just keyword stuffing, but intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Input & Parsing

- [ ] **INPT-01**: User can upload a resume as PDF and have it parsed into structured data
- [ ] **INPT-02**: User can paste or type a target job description
- [ ] **INPT-03**: User can create and manage a full experience bank (projects, jobs, skills, certifications, education)

### AI Tailoring

- [ ] **TAIL-01**: User can receive AI-powered content rewriting of their resume via Claude API
- [ ] **TAIL-02**: User can see a match score showing how well their resume aligns with the JD
- [ ] **TAIL-03**: User can choose from four intensity levels: keyword alignment, minor tweaks, balanced restructure, complete restart
- [ ] **TAIL-04**: AI suggests content swaps from the experience bank based on JD relevance
- [ ] **TAIL-05**: User can see inline change annotations and accept/reject each suggestion individually

### Editor & Output

- [ ] **EDIT-01**: User can edit resume content through a visual editor (LaTeX hidden behind the scenes)
- [ ] **EDIT-02**: LaTeX-based PDF generation produces professional, ATS-friendly output
- [ ] **EDIT-03**: User can choose from 3-5 ATS-friendly resume templates

### Analysis & Feedback

- [ ] **ANLZ-01**: User receives ATS compatibility checks on their resume
- [ ] **ANLZ-02**: User receives section-by-section feedback (summary, experience, skills, education)
- [ ] **ANLZ-03**: Each AI suggestion includes an explanation of why the change was recommended
- [ ] **ANLZ-04**: ATS score updates in real-time as the user edits

## v2 Requirements

### Editor

- **EDIT-04**: User can access a raw LaTeX editor for power-user editing
- **EDIT-05**: User can manage multiple resume versions for different applications

### AI Features

- **TAIL-06**: Chatbot interface for iterative refinement of resume content
- **TAIL-07**: Multiple output variations displayed side-by-side for comparison
- **TAIL-08**: AI-powered cover letter generation based on JD and experience bank

### Platform

- **PLAT-01**: User accounts with authentication for multi-user access
- **PLAT-02**: Payment and billing system for public launch
- **PLAT-03**: LinkedIn profile import to auto-populate experience bank
- **PLAT-04**: Job application tracker integrated with resume versions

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

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INPT-01 | — | Pending |
| INPT-02 | — | Pending |
| INPT-03 | — | Pending |
| TAIL-01 | — | Pending |
| TAIL-02 | — | Pending |
| TAIL-03 | — | Pending |
| TAIL-04 | — | Pending |
| TAIL-05 | — | Pending |
| EDIT-01 | — | Pending |
| EDIT-02 | — | Pending |
| EDIT-03 | — | Pending |
| ANLZ-01 | — | Pending |
| ANLZ-02 | — | Pending |
| ANLZ-03 | — | Pending |
| ANLZ-04 | — | Pending |

**Coverage:**
- v1 requirements: 15 total
- Mapped to phases: 0
- Unmapped: 15 ⚠️

---
*Requirements defined: 2026-03-09*
*Last updated: 2026-03-09 after initial definition*
