/**
 * ResumeCardGrid component
 *
 * Responsive CSS grid layout for resume cards.
 * 1 column on mobile, 2 on md, 3 on lg, 4 on xl.
 */

import type { ReactNode } from 'react';

interface ResumeCardGridProps {
  children: ReactNode;
}

export function ResumeCardGrid({ children }: ResumeCardGridProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  );
}
