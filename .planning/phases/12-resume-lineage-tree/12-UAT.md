---
status: complete
phase: 12-resume-lineage-tree
source: 12-01-SUMMARY.md, 12-02-SUMMARY.md, 12-03-SUMMARY.md, 12-04-SUMMARY.md, 12-05-SUMMARY.md
started: 2026-04-02T06:00:00Z
updated: 2026-04-07T12:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Cold Start Smoke Test
expected: Server boots, dashboard loads, /resumes loads.
result: pass

### 2. Resume Card Grid Grouping
expected: Tree icon with child count, expandable children, collapsed by default.
result: pass

### 3. Lineage Tree Page
expected: Horizontal L-to-R tree, card-style nodes, hover tooltips.
result: pass

### 4. Tree Node Click Navigation
expected: Click node navigates to /editor/{id}.
result: pass

### 5. Clone-on-Tailor (Non-Destructive)
expected: Tailoring creates child resume, editor switches to new tab.
result: pass

### 6. Parent Breadcrumb in Editor
expected: "Tailored from: [Parent]" link below tab bar, click opens parent.
result: pass

### 7. Cancel Tailor Deletes Child
expected: Navigate away before accepting suggestions, empty child cleaned up.
result: pass

### 8. Side-by-Side Diff View
expected: Two columns, word-level highlighting, section grouping.
result: pass

### 9. Cherry-Pick Between Resumes
expected: Hover arrows for bidirectional copy.
result: issue
reported: "No undo/revert/ctrl-z when cherry picking"
severity: minor

### 10. Post-Tailor Cover Letter Prompt
expected: Prompt after all suggestions decided, CL dialog with child pre-selected.
result: issue
reported: "Cover letter table format goes beyond one page"
severity: major

### 11. Smart Gap Disclosure
expected: Gap disclosure only mentions remaining gaps after tailoring.
result: pass

### 12. Kanban Resume Badge
expected: Resume badge on application cards, hover shows name + ATS.
result: issue
reported: "Naming cascades -- tailoring a child appends another suffix (e.g. Resume -- Company Role -- Tailored Apr 2 -- Tailored Apr 6)"
severity: minor

### 13. Application Drawer JD Section
expected: Expandable JD section in application drawer.
result: pass

### 14. Delete Protection for Parents
expected: Warning dialog prevents deleting parent with children.
result: pass

### 15. Sidebar Lineage Entry
expected: Lineage nav item between Resumes and Applications.
result: pass

## Summary

total: 15
passed: 12
issues: 3
pending: 0
skipped: 0

## Gaps

- truth: "Cherry-pick has undo/revert capability"
  status: failed
  reason: "User reported: No undo/revert/ctrl-z when cherry picking"
  severity: minor
  test: 9
  root_cause: ""
  artifacts: []
  missing: []
  debug_session: ""

- truth: "Cover letter table format fits on one page"
  status: failed
  reason: "User reported: Cover letter table format goes beyond one page"
  severity: major
  test: 10
  root_cause: "AI generates verbose content despite prompt constraints. Prompt tightened to 4 rows max with char limits, hard cap added in service."
  artifacts:
    - path: "src/lib/ai/prompts/cover-letter-table.ts"
      issue: "Prompt constraints may still be insufficient"
  missing:
    - "Verify 4-row cap + concise content fits on one page consistently"
  debug_session: ""

- truth: "Child resume naming doesn't cascade suffixes"
  status: failed
  reason: "User reported: Naming cascades -- tailoring a child appends another suffix"
  severity: minor
  test: 12
  root_cause: "cloneForTailoring uses current resume name as rootAncestorName. When tailoring a child, the child's full name (already containing suffixes) becomes the base for the next suffix."
  artifacts:
    - path: "src/app/(app)/editor/[id]/page.tsx"
      issue: "rootAncestorName should use findRootAncestor to get the original base name"
  missing:
    - "Call findRootAncestor API to get the true root name instead of using the current resume name"
  debug_session: ""
