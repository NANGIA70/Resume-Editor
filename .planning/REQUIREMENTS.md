# Requirements: ResumeForge

**Defined:** 2026-03-09
**Core Value:** Given a resume and a job description, produce a meaningfully better-targeted resume — not just keyword stuffing, but intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Input & Parsing

- [ ] **INPT-01**: User can upload a resume as PDF and have it parsed into structured data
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

| Requirement | Phase | Phase Name | Status |
|-------------|-------|------------|--------|
| INPT-01 | 3 | PDF Ingestion & Experience Bank | In Progress |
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

**Coverage:**
- v1 requirements: 15 total
- Mapped to phases: 15
- Unmapped: 0

---
*Requirements defined: 2026-03-09*
*Last updated: 2026-03-09 after roadmap creation*
