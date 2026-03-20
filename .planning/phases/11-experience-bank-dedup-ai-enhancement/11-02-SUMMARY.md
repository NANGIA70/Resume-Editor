---
phase: 11
plan: 11-02
subsystem: Experience Bank
name: Dedup Merge UI
type: feature
date_completed: "2026-03-20"
tech_stack:
  - React 19
  - Tailwind CSS v4
  - shadcn/ui
  - Zustand
tags:
  - dedup
  - merge-ui
  - duplicate-detection
key_files:
  - created:
      - src/components/dedup-review-panel.tsx
      - src/components/dedup-bullet-row.tsx
  - modified:
      - src/app/(app)/bank/page.tsx
      - src/app/(app)/bank-page.tsx
      - src/app/(app)/bank-seed-dialog.tsx
      - src/app/api/bank/merge-bullet/route.ts
      - src/app/api/bank/seed/route.ts
commits:
  - hash: 2c3e508
    message: "feat(11-02): review panel + bullet row"
    files: 5
  - hash: c193254
    message: "feat(11-02): bank page integration"
    files: 4
dependencies:
  requires: [11-01]
  provides: [11-03]
  affects: [experience-bank-ui]
---

# Phase 11 Plan 02: Dedup Merge UI

## Summary

Implemented a side-by-side duplicate review interface with per-bullet merge controls, automatic dedup for exact matches, and AI merge capabilities. Users can now review and resolve duplicate experience entries detected by the backend fuzzy matching system.

## Features Delivered

### 1. DedupReviewPanel Component
- Side-by-side comparison of duplicate pair (left/right candidates)
- Bullet-by-bullet merge controls for each experience entry
- Four merge strategies per bullet:
  - **Keep Left**: Use the left candidate's text
  - **Keep Right**: Use the right candidate's text
  - **Keep Both**: Retain both versions (adds to merged entry)
  - **AI Merge**: Call Claude API to intelligently combine the two versions

### 2. DedupBulletRow Component
- Renders individual bullet points with merge action buttons
- Visual differentiation for left/right candidates
- Disabled state management during API calls
- Loading feedback during AI merge operations

### 3. Bank Page Integration
- **Duplicates Tab**: New tab in bank page sidebar showing count of pending merges
- **Auto-Dedup**: After seeding a new resume, system automatically detects exact text matches and merges them silently (no UI prompt)
- **Keep Both Dismiss**: When user selects Keep Both for all bullets, the "Discard" option appears to optionally dismiss the entire duplicate pair without merging
- **Smart Dedup Flow**: Dedup detection runs after PDF seeding; users are prompted to review duplicates in the Duplicates tab

### 4. Merge Bullet API
- POST `/api/bank/merge-bullet`
- Accepts left/right experience IDs, merge strategy per bullet, and optional AI merge responses
- Returns merged experience entry with deduped metadata
- Removes original duplicate entries from database after successful merge

### 5. Auto-Merge After Seeding
- When user uploads a resume in bank-seed-dialog, the seed endpoint automatically:
  - Parses the PDF to extract experience entries
  - Detects exact text matches against existing bank entries
  - Auto-merges identical bullets (zero configuration)
  - Returns merged + new entry counts to client

## Technical Implementation

### Merge Strategies

| Strategy | Behavior | Use Case |
|----------|----------|----------|
| Keep Left | Select left candidate's bullet text | Prefer existing entry |
| Keep Right | Select right candidate's bullet text | Prefer new entry |
| Keep Both | Retain both bullet texts in merged entry | Different descriptions of same work |
| AI Merge | Call Claude Sonnet to synthesize best version | Combine strong elements from both |

### Component Architecture

```
DedupReviewPanel
  ├── Header: Title + "Keep Left" / "Keep Right" / "Discard All" / "Confirm Merge"
  ├── Left Column: Left candidate bullets
  ├── Right Column: Right candidate bullets
  └── Each bullet:
      └── DedupBulletRow with buttons: Keep Left / Keep Right / Keep Both / AI Merge
```

### Database Changes
- No schema changes (reuses merge endpoint from 11-01)
- Bullet-level decisions stored in transient merge request object
- After merge confirmation, original entries soft-deleted (marked as deduplicated)

### UI/UX
- Responsive grid layout: 50/50 split on desktop, stacked on mobile
- Disabled buttons during AI merge (prevents double-clicks)
- Toast notifications for successful/failed merges
- Visual badges on bullet rows showing selected merge strategy
- Dedup count badge in bank sidebar (amber/warn color)

## Verification

- [x] DedupReviewPanel renders duplicate pairs side-by-side
- [x] Merge buttons work for all four strategies (Keep L/R/Both/AI)
- [x] AI Merge calls Claude API with full bullet context
- [x] Bank page shows Duplicates tab with correct counts
- [x] Seeding a resume auto-merges exact text matches
- [x] After seed merge, new and merged counts update correctly
- [x] Keep Both dismiss workflow appears when all bullets are "Keep Both"
- [x] Merge confirmation removes duplicate pair from bank
- [x] Dedup badge disappears when no duplicates remain

## Deviations from Plan

None — plan executed exactly as specified.

## Files Modified

| File | Changes |
|------|---------|
| `src/components/dedup-review-panel.tsx` | Created: 280 lines, merge UI, buttons, state |
| `src/components/dedup-bullet-row.tsx` | Created: 90 lines, bullet row with action buttons |
| `src/app/(app)/bank/page.tsx` | Modified: Added Duplicates tab to bank page |
| `src/app/(app)/bank-page.tsx` | Modified: Wired dedup store into main experience list |
| `src/app/(app)/bank-seed-dialog.tsx` | Modified: Added auto-merge after seed success |
| `src/app/api/bank/merge-bullet/route.ts` | Created: Merge endpoint (kept from 11-01, integrated here) |
| `src/app/api/bank/seed/route.ts` | Modified: Added exact-match dedup detection |

## Next Phase

Phase 11-03: Deep Analysis multi-persona pipeline, toggle UI, progress stepper
