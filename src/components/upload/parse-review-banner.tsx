'use client';

/**
 * ParseReviewBanner component
 *
 * Shown when the store is in reviewMode (after a PDF has been parsed).
 * Displays a banner with accept/discard controls so the user can
 * review the parsed resume before committing to it.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';

export function ParseReviewBanner() {
  const reviewMode = useResumeStore((s) => s.reviewMode);
  const acceptParse = useResumeStore((s) => s.acceptParse);
  const discardParse = useResumeStore((s) => s.discardParse);

  if (!reviewMode) return null;

  return (
    <div
      className="flex items-center justify-between border-b border-primary/30 bg-primary/10 px-4 py-2.5"
      data-testid="parse-review-banner"
    >
      <div className="flex-1">
        <p className="text-sm font-medium text-primary">
          Resume parsed successfully!
        </p>
        <p className="text-xs text-primary/80">
          Review the result below and make any corrections, then accept or
          discard.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={discardParse}
          className="border-red-300 text-red-700 hover:bg-red-50"
          data-testid="discard-parse-btn"
        >
          <X className="mr-1 h-3.5 w-3.5" />
          Discard
        </Button>
        <Button
          size="sm"
          onClick={acceptParse}
          className="bg-green-600 text-white hover:bg-green-700"
          data-testid="accept-parse-btn"
        >
          <Check className="mr-1 h-3.5 w-3.5" />
          Accept
        </Button>
      </div>
    </div>
  );
}
