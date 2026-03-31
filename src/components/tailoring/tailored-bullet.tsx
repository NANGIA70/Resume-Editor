'use client';

/**
 * TailoredBullet component
 *
 * Wrapper that renders either the normal bullet editing UI or the
 * tailoring diff UI depending on whether a suggestion exists for
 * this bullet. Used inside entry forms to overlay inline diffs.
 */

import { useTailoringStore } from '@/lib/store/tailoring-store';
import type { SuggestionDecision } from '@/lib/store/tailoring-store';
import type { BulletSuggestion } from '@/types/tailoring';
import { InlineDiffBullet } from './inline-diff-bullet';
import { AcceptRejectControls } from './accept-reject-controls';

interface TailoredBulletProps {
  sectionId: string;
  entryId: string;
  bulletId: string;
  /** The normal editing UI to render when no suggestion exists */
  children: React.ReactNode;
}

/** Generate a unique key for a suggestion based on its target location */
function suggestionKey(sectionId: string, entryId: string, bulletId: string): string {
  return `${sectionId}:${entryId}:${bulletId}`;
}

export function TailoredBullet({
  sectionId,
  entryId,
  bulletId,
  children,
}: TailoredBulletProps) {
  const suggestions = useTailoringStore((s) => s.suggestions);
  const decisions = useTailoringStore((s) => s.suggestionDecisions);
  const acceptSuggestion = useTailoringStore((s) => s.acceptSuggestion);
  const rejectSuggestion = useTailoringStore((s) => s.rejectSuggestion);

  // Check if tailoring is active (any suggestions at all)
  if (suggestions.length === 0) {
    return <>{children}</>;
  }

  // Find a suggestion for this specific bullet
  const key = suggestionKey(sectionId, entryId, bulletId);
  const suggestion = suggestions.find(
    (s: BulletSuggestion) =>
      s.sectionId === sectionId &&
      s.entryId === entryId &&
      s.bulletId === bulletId
  );

  // Debug: log suggestion matching (only first render per bullet to avoid spam)
  if (typeof window !== 'undefined' && !(window as unknown as Record<string, unknown>).__tailoredBulletLogged) {
    console.log('[TailoredBullet] Looking for suggestion matching key:', key);
    console.log('[TailoredBullet] Available suggestion keys:', suggestions.map((s: BulletSuggestion) =>
      `${s.sectionId}:${s.entryId}:${s.bulletId ?? 'new'}`
    ));
    (window as unknown as Record<string, unknown>).__tailoredBulletLogged = true;
  }

  if (!suggestion) {
    return <>{children}</>;
  }

  // "keep" means no change needed — show normal bullet, not a diff
  if (suggestion.action === 'keep') {
    return <>{children}</>;
  }

  const decision: SuggestionDecision = (decisions[key] as SuggestionDecision) ?? 'pending';

  // After accepting or rejecting, show normal editor so user can make further edits
  if (decision === 'accepted' || decision === 'rejected') {
    return <>{children}</>;
  }

  return (
    <div className="flex items-start gap-2 rounded-md border border-primary/30 bg-card p-2 shadow-sm">
      <div className="flex-1 min-w-0">
        <InlineDiffBullet suggestion={suggestion} decision={decision} />
      </div>
      <AcceptRejectControls
        suggestionId={key}
        decision={decision}
        onAccept={acceptSuggestion}
        onReject={rejectSuggestion}
      />
    </div>
  );
}
