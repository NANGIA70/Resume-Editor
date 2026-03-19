/**
 * ResumeForge brand logo -- a resume document being forged on an anvil
 * with a prominent hammer striking from above.
 *
 * Design: The hammer is the dominant visual element, clearly recognizable
 * even at small sizes. The anvil is a clean, iconic silhouette. The document
 * sits between them, being shaped. Sparks fly from the strike point.
 *
 * v2: Hammer enlarged and repositioned for instant recognition. Anvil
 * simplified for clarity at small sizes. Bolder strokes throughout.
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
      {/* === ANVIL (simplified, bold) === */}

      {/* Anvil base */}
      <path
        d="M5 29h22l-2.5-2.5H7.5L5 29z"
        className="fill-brand"
      />

      {/* Anvil waist */}
      <rect
        x="11" y="24" width="10" height="2.5"
        rx="0.5"
        className="fill-brand/70"
      />

      {/* Anvil face -- broad working surface */}
      <path
        d="M6 24h20a1 1 0 001-1v-1a1 1 0 00-1-1H6a1 1 0 00-1 1v1a1 1 0 001 1z"
        className="fill-brand"
      />

      {/* Anvil horn */}
      <path
        d="M6 22.5L3 21.5v0.5a0.5 0.5 0 00.5.5H6z"
        className="fill-brand/80"
      />

      {/* === RESUME DOCUMENT (on the anvil) === */}

      <path
        d="M10 8h7l3 3v10H10V8z"
        className="fill-background stroke-brand"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Corner fold */}
      <path
        d="M17 8v2.5a.5.5 0 00.5.5H20"
        className="stroke-brand/60"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Text lines */}
      <line x1="12" y1="13.5" x2="18" y2="13.5" className="stroke-brand" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="16" x2="16.5" y2="16" className="stroke-brand/60" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="12" y1="18.5" x2="15.5" y2="18.5" className="stroke-brand/50" strokeWidth="1.2" strokeLinecap="round" />

      {/* === HAMMER (large, dominant, instantly recognizable) === */}

      {/* Hammer handle -- thick, angled from top-right */}
      <line
        x1="26" y1="1" x2="18.5" y2="9.5"
        className="stroke-brand"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Hammer head -- large rectangular block, clearly a hammerhead */}
      <rect
        x="14" y="5.5" width="9" height="4.5"
        rx="1"
        className="fill-brand"
        transform="rotate(-32 18.5 7.75)"
      />

      {/* === SPARKS (impact effect) === */}

      <line
        x1="22.5" y1="12.5" x2="25" y2="10.5"
        className="stroke-brand"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      <line
        x1="24" y1="14.5" x2="27" y2="13"
        className="stroke-brand/70"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      <circle
        cx="26.5" cy="11" r="1"
        className="fill-brand"
      />

      <line
        x1="25" y1="8" x2="27.5" y2="7"
        className="stroke-brand/60"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}
