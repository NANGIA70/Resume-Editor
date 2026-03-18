'use client';

/**
 * OptionCard component
 *
 * A reusable card for each onboarding option. Displays an icon,
 * title, description, and optional badge (e.g. "Recommended").
 * The full card is clickable and shows hover elevation.
 */

import type { ReactNode } from 'react';

interface OptionCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  badge?: string;
  badgeVariant?: 'default' | 'secondary';
  onClick: () => void;
  children?: ReactNode;
  testId?: string;
}

export function OptionCard({
  icon,
  title,
  description,
  badge,
  badgeVariant = 'default',
  onClick,
  children,
  testId,
}: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="group flex w-full flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 text-center transition-all hover:border-primary/30 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
    >
      {/* Badge */}
      {badge && (
        <span
          data-testid={testId ? `${testId}-badge` : undefined}
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            badgeVariant === 'secondary'
              ? 'bg-muted text-foreground'
              : 'bg-primary/15 text-primary'
          }`}
        >
          {badge}
        </span>
      )}

      {/* Icon */}
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
        {icon}
      </div>

      {/* Title */}
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>

      {/* Description */}
      <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>

      {/* Optional children (e.g., a dropzone) */}
      {children}
    </button>
  );
}
