/**
 * ResumeForge brand logo -- a resume document being forged on an anvil
 * with a hammer striking from above.
 *
 * Design concept:
 * - Bottom: Classic anvil silhouette (wide base, narrow waist, broad face)
 * - Middle: A resume document sitting on the anvil face, with text lines
 *   and a folded corner for instant "document" recognition
 * - Top-right: A hammer angled diagonally, mid-strike, with motion sparks
 *   emanating from the strike point
 *
 * The composition tells the story: "we forge your resume."
 *
 * Constraints:
 * - 32x32 viewBox, bold strokes for crisp rendering at 20px
 * - Uses only semantic brand tokens via Tailwind classes
 * - No inline colors -- auto-adapts to light/dark mode
 */

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ResumeForge logo"
    >
      {/* === ANVIL === */}

      {/* Anvil base -- wide trapezoidal foot for stability */}
      <path
        d="M4 29h24l-3-3H7L4 29z"
        className="fill-brand"
      />

      {/* Anvil waist -- narrow column */}
      <rect
        x="11" y="23" width="10" height="3"
        rx="0.5"
        className="fill-brand/70"
      />

      {/* Anvil face -- the broad working surface */}
      <path
        d="M5 23h22a1 1 0 001-1v-1.5a1 1 0 00-1-1H5a1 1 0 00-1 1V22a1 1 0 001 1z"
        className="fill-brand"
      />

      {/* Anvil horn -- small triangular projection on left */}
      <path
        d="M5 21.5L2 20.5v1a1 1 0 001 1h2z"
        className="fill-brand/80"
      />

      {/* === RESUME DOCUMENT (sitting on the anvil face) === */}

      {/* Document body with folded corner */}
      <path
        d="M9 5h8l4 4v10.5H9V5z"
        className="fill-background stroke-brand"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Corner fold */}
      <path
        d="M17 5v3.5a.5.5 0 00.5.5H21"
        className="stroke-brand/60"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Text lines on the resume */}
      <line x1="11.5" y1="11.5" x2="18.5" y2="11.5" className="stroke-brand" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="11.5" y1="14.5" x2="17" y2="14.5" className="stroke-brand/60" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="11.5" y1="17" x2="16" y2="17" className="stroke-brand/50" strokeWidth="1.3" strokeLinecap="round" />

      {/* === HAMMER (striking from upper-right, angled ~30deg) === */}

      {/* Hammer handle -- angled line from upper right */}
      <line
        x1="24" y1="2" x2="19" y2="9"
        className="stroke-brand"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Hammer head -- rectangular block at the end of the handle */}
      <rect
        x="16.5" y="7" width="6.5" height="3.5"
        rx="0.8"
        className="fill-brand"
        transform="rotate(-30 19.75 8.75)"
      />

      {/* === SPARKS (strike effect near the hammer impact) === */}

      {/* Spark 1 -- short diagonal line */}
      <line
        x1="22" y1="12" x2="24" y2="10.5"
        className="stroke-brand"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Spark 2 */}
      <line
        x1="23" y1="14" x2="25.5" y2="13"
        className="stroke-brand/70"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Spark 3 -- small dot */}
      <circle
        cx="25" cy="11" r="0.8"
        className="fill-brand"
      />
    </svg>
  );
}
