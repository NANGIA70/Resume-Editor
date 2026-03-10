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
      className="group flex w-full flex-col items-center gap-4 rounded-xl border border-gray-200 bg-white p-6 text-center transition-all hover:border-blue-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
    >
      {/* Badge */}
      {badge && (
        <span
          data-testid={testId ? `${testId}-badge` : undefined}
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            badgeVariant === 'secondary'
              ? 'bg-gray-100 text-gray-700'
              : 'bg-blue-100 text-blue-700'
          }`}
        >
          {badge}
        </span>
      )}

      {/* Icon */}
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
        {icon}
      </div>

      {/* Title */}
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>

      {/* Description */}
      <p className="text-sm leading-relaxed text-gray-500">{description}</p>

      {/* Optional children (e.g., a dropzone) */}
      {children}
    </button>
  );
}
