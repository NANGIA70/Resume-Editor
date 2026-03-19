# Phase 10: Dashboard & Settings - Context

**Gathered:** 2026-03-19
**Status:** Ready for planning

<domain>
## Phase Boundary

Dashboard home page with stats, pipeline summary, quick actions, and recent activity. Settings page with profile editing, encrypted API key management, theme persistence to DB, and default template/intensity. Does NOT include activity feed logging (deferred), billing, or notification systems.

</domain>

<decisions>
## Implementation Decisions

### Dashboard layout
- Bento grid layout — mixed-size cards for stats, pipeline, quick actions, recent activity
- Pipeline summary: horizontal colored bar with proportional segments per status, counts below each segment. Clicking a segment navigates to /applications filtered to that column
- Quick actions: "New Resume" + "New Application" buttons (reuse same dialogs as /resumes and /applications)
- Recent activity: two compact lists — "Recent Resumes" (name + last edited, clickable to editor) and "Recent Applications" (company + status + date, clickable to drawer)

### Dashboard empty state
- Guided onboarding cards instead of empty stats: "Upload your first resume" → /resumes, "Set up your API key" → /settings, "Start tracking applications" → /applications
- Cards disappear as each step is completed (resume exists, API key set, application exists)
- Persistent amber warning banner at top if no API key set: "AI features require a Claude API key. Add one in Settings." Dismissible per session but re-appears until key is set

### Settings page structure
- Single scrollable page with 4 sections separated by dividers (not tabs)
- Sections: Profile, Claude API Key, Appearance, Defaults

### Settings: Profile
- Name: editable text input
- Email: editable text input (email change triggers re-verification)
- "Save Changes" button per section
- Google OAuth users see their Google name/email, both editable

### Settings: API Key
- Password-style input (type=password with dots)
- "Show" toggle to reveal the key
- On save: encrypt with AES-256-GCM (existing module at src/lib/crypto/api-key-encryption.ts), store in user_settings table
- Display as masked: sk-ant-••••••••
- "Update Key" to change, "Remove" button to delete
- Validation: check format starts with "sk-ant-" before saving

### Settings: Appearance
- Three-button toggle: Light / Dark / System
- Active state highlighted
- Theme preference saved to user_settings table in DB (source of truth)
- next-themes localStorage handles immediate response, DB syncs on save
- On login from new device: read DB preference and apply

### Settings: Defaults
- Default template: dropdown of available templates (Classic, Modern, Minimal)
- Default tailoring intensity: dropdown (Keyword, Minor, Balanced, Restart)
- Saved to user_settings table
- Applied when creating a new resume or starting a new tailoring session

### Data loading
- Fetch all dashboard data on page load, no auto-refresh or polling
- Dedicated /api/dashboard endpoint returning all data in one call: resume count, application counts by status, avg match score, 5 recent resumes, 5 recent applications
- Single round-trip, optimized aggregation query

### Claude's Discretion
- Exact bento grid proportions and card sizes
- Pipeline bar animation/transitions
- Loading skeleton design
- Settings save feedback (toast vs inline confirmation)
- How to handle email re-verification flow
- API key validation error messages
- Exact breakpoints for responsive bento grid

</decisions>

<specifics>
## Specific Ideas

- Bento grid should feel premium — not a flat row of identical cards. Pipeline bar is the visual centerpiece, stats cards are smaller accent pieces
- Onboarding cards should be encouraging, not scolding — "Get started" tone, not "You haven't done this yet"
- API key banner is important — users need to know AI features won't work without it, but it shouldn't feel alarming
- Pipeline clickable segments are a nice shortcut — don't have to navigate to /applications first

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/crypto/api-key-encryption.ts` — AES-256-GCM encrypt/decrypt for API keys (Phase 6)
- `src/lib/db/schema.ts` — user_settings table with anthropic_api_key_encrypted column
- `src/lib/store/application-store.ts` — getApplicationsByStatus() for pipeline counts
- `src/components/applications/create-application-dialog.tsx` — reuse for dashboard "New Application" quick action
- `src/components/resumes/` — NewResumeDialog pattern for dashboard "New Resume" quick action
- `useSession()` from Better Auth client — user profile data (name, email, image)
- `src/components/ui/card.tsx` — Card components for dashboard stats
- `src/components/theme-toggle.tsx` — ThemeToggle component (dropdown with Light/Dark/System)

### Established Patterns
- Optimistic CRUD with revert on failure (resumes, applications)
- userId-scoped repositories with requireAuth() in API routes
- Semantic tokens for dark/light mode
- Zustand stores for client state

### Integration Points
- `src/app/(app)/dashboard/page.tsx` — currently empty state placeholder, becomes the real dashboard
- `src/app/(app)/settings/page.tsx` — currently empty state placeholder, becomes the real settings page
- `src/app/(app)/layout.tsx` — sidebar already has Dashboard and Settings nav items
- `src/lib/db/schema.ts` — user_settings needs theme_preference, default_template, default_intensity columns

</code_context>

<deferred>
## Deferred Ideas

- Activity feed with chronological events — requires logging infrastructure across all features. Defer to v2.x
- Dashboard stats with trends ("+3 this week") — needs accumulated data over time. Defer to v2.x
- Password change flow — separate from profile editing. Defer

</deferred>

---

*Phase: 10-dashboard-settings*
*Context gathered: 2026-03-19*
