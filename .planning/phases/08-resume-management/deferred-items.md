# Deferred Items - Phase 08: Resume Management

## From Plan 08-03

1. **JD page tailoring redirect** - `/jd` page (`src/app/(app)/jd/page.tsx` line 160) still does `router.push('/editor')` instead of `/editor/[id]`. The pendingTailoring sessionStorage flow is temporarily broken because `/editor` now redirects to `/resumes`. Needs update when integrating /jd with resume IDs.
