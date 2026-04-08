# ResumeForge

AI-powered resume tailoring application. Given a resume and a job description, produces a meaningfully better-targeted resume through intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

**Stack:** Next.js 16 + React 19 + Tailwind v4 + SQLite + Drizzle ORM + Claude API + Better Auth

## Quick Start

### Prerequisites

| Requirement | Version | Check |
|-------------|---------|-------|
| Node.js | 20+ | `node --version` |
| npm | 9+ | `npm --version` |
| pdflatex | Any | `pdflatex --version` |

**Install pdflatex** (required for PDF generation):
```bash
# macOS
brew install basictex

# Ubuntu/Debian
sudo apt-get install texlive-latex-base texlive-fonts-recommended

# Windows
# Install MikTeX from https://miktex.org/
```

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create environment file
cp .env.example .env.local

# 3. Generate secrets
echo "BETTER_AUTH_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")"
echo "SERVER_ENCRYPTION_KEY=$(openssl rand -hex 32)"

# 4. Fill in .env.local with your API keys (see Environment Variables below)

# 5. Start dev server
npm run dev
```

Open http://localhost:3000

### Environment Variables

Create `.env.local` from `.env.example`:

| Variable | Required | How to get it |
|----------|----------|---------------|
| `BETTER_AUTH_SECRET` | Yes | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `SERVER_ENCRYPTION_KEY` | Yes | `openssl rand -hex 32` (must be 64 hex chars) |
| `ANTHROPIC_API_KEY` | Yes | https://console.anthropic.com/settings/keys |
| `GOOGLE_CLIENT_ID` | Yes | https://console.cloud.google.com/apis/credentials |
| `GOOGLE_CLIENT_SECRET` | Yes | Same as above |
| `RESEND_API_KEY` | Optional | https://resend.com (email verification; falls back to console logging) |
| `BETTER_AUTH_URL` | No | Default: `http://localhost:3000` |
| `NEXT_PUBLIC_APP_URL` | No | Default: `http://localhost:3000` |
| `DATABASE_PATH` | No | Default: `.data/resumeforge.db` |

**Google OAuth redirect URI:** `http://localhost:3000/api/auth/callback/google`

## Architecture

```
src/
├── app/                          # Next.js App Router
│   ├── (app)/                    # Protected routes (auth required)
│   │   ├── dashboard/            # Stats, pipeline, quick actions
│   │   ├── resumes/              # Card grid + lineage view toggle
│   │   ├── lineage/              # React Flow tree visualization
│   │   ├── editor/[id]/          # Visual resume editor + tailoring
│   │   ├── compare/              # Side-by-side diff with cherry-pick
│   │   ├── applications/         # Kanban board tracker
│   │   ├── bank/                 # Experience bank + dedup
│   │   ├── cover-letters/        # Saved cover letters
│   │   ├── settings/             # Profile, API key, theme
│   │   └── jd/                   # JD analysis + tailoring trigger
│   ├── (auth)/auth/              # Login/signup page
│   └── api/                      # API routes (all requireAuth)
├── lib/
│   ├── db/                       # Drizzle ORM schema + repositories
│   ├── ai/                       # Claude API integration + prompts
│   ├── latex/                    # pdflatex compilation
│   ├── store/                    # Zustand stores (client state)
│   └── auth.ts                   # Better Auth config
├── components/                   # React components
├── types/                        # TypeScript types
└── proxy.ts                      # Auth guard (redirects unauth → /auth)
```

### Database

SQLite with Drizzle ORM. Auto-creates `.data/resumeforge.db` on first run. Migrations in `drizzle/` run automatically on startup.

### Authentication

Better Auth with email/password + Google OAuth. Sessions last 30 days. The `proxy.ts` file redirects unauthenticated users to `/auth` for all `(app)` routes.

### AI Pipeline

- **Standard tailoring:** 4 intensity levels (keyword, minor, balanced, restart) via Claude Sonnet
- **Deep Analysis:** Multi-persona pipeline (Recruiter, Hiring Manager, ATS, Domain Expert) → interactive gap report → Opus judge produces final suggestions
- **Cover letters:** Structured JSON generation → LaTeX compilation → PDF download

### Resume Lineage

Non-destructive tailoring: every "Start Tailoring" clones the resume as a child. Full tree visualization at `/lineage`, side-by-side diff at `/compare` with cherry-pick.

## Scripts

```bash
npm run dev          # Development server (http://localhost:3000)
npm run build        # Production build
npm start            # Production server
npm test             # Run tests (vitest, 1000+ tests)
npm run test:watch   # Tests in watch mode
npm run lint         # ESLint
```

## Key Features

- **Visual Editor** — Form-based editing with live PDF preview
- **4-Intensity Tailoring** — Keyword alignment → minor tweaks → balanced restructure → full restart
- **Deep Analysis** — Multi-persona AI review with Opus judge and confidence gating
- **Resume Lineage Tree** — Non-destructive tailoring with parent/child graph, diff view, cherry-pick
- **Cover Letters** — Table + prose formats with structured editors and one-page LaTeX compilation
- **Application Tracker** — 6-column kanban board with drag-and-drop
- **Experience Bank** — Professional inventory with fuzzy dedup detection
- **ATS Scoring** — Real-time compatibility checks with section feedback
- **Dark/Light Mode** — Premium design with Instrument Serif + DM Sans typography

## Troubleshooting

**"pdflatex not found"** — Install BasicTeX: `brew install basictex` (macOS)

**LaTeX font errors** — Run `sudo tlmgr install lm fontawesome5 eso-pic` for required font packages

**Database lock errors** — Kill any running dev servers: `kill $(lsof -ti :3000)`

**Google OAuth not working** — Verify redirect URI matches `http://localhost:3000/api/auth/callback/google` in Google Cloud Console

**Email verification not sending** — If `RESEND_API_KEY` is not set, check the terminal for the verification URL

**Port 3000 in use** — `kill $(lsof -ti :3000)` or set `PORT=3001` before `npm run dev`
