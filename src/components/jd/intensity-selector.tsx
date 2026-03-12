'use client';

/**
 * IntensitySelector - Visual selector for 4 tailoring intensity levels.
 *
 * Each level shows a title, description, and visual indicator of change magnitude.
 * The selected level is highlighted with a distinct border/background.
 */

import { cn } from '@/lib/utils';
import type { IntensityLevel } from '@/types/job-description';

export interface IntensitySelectorProps {
  /** Currently selected intensity level */
  selected: IntensityLevel;
  /** Callback when user selects a level */
  onSelect: (level: IntensityLevel) => void;
}

interface IntensityOption {
  level: IntensityLevel;
  title: string;
  description: string;
  magnitude: string;
  dots: number; // 1-4 visual magnitude indicator
  color: string; // Tailwind color class for the indicator
}

const intensityOptions: IntensityOption[] = [
  {
    level: 'keyword',
    title: 'Keyword',
    description: 'Lightly rephrase to include job keywords. Smallest changes.',
    magnitude: 'Minimal',
    dots: 1,
    color: 'bg-green-500',
  },
  {
    level: 'minor',
    title: 'Minor',
    description: 'Rewrite bullet points for better targeting. Same structure.',
    magnitude: 'Light',
    dots: 2,
    color: 'bg-yellow-500',
  },
  {
    level: 'balanced',
    title: 'Balanced',
    description:
      'Restructure + rewrite + suggest experience swaps. Moderate changes.',
    magnitude: 'Moderate',
    dots: 3,
    color: 'bg-orange-500',
  },
  {
    level: 'restart',
    title: 'Restart',
    description:
      'Guided rebuild using your full experience bank. Largest changes.',
    magnitude: 'Major',
    dots: 4,
    color: 'bg-red-500',
  },
];

export function IntensitySelector({
  selected,
  onSelect,
}: IntensitySelectorProps) {
  return (
    <div className="space-y-3" data-testid="intensity-selector">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {intensityOptions.map((option) => {
          const isSelected = selected === option.level;
          return (
            <button
              key={option.level}
              type="button"
              onClick={() => onSelect(option.level)}
              className={cn(
                'flex flex-col gap-2 rounded-xl border-2 p-4 text-left transition-all hover:shadow-md',
                isSelected
                  ? 'border-blue-600 bg-blue-50 shadow-sm dark:border-blue-400 dark:bg-blue-950/30'
                  : 'border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900'
              )}
              data-testid={`intensity-${option.level}`}
            >
              {/* Title + magnitude indicator */}
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    'text-sm font-semibold',
                    isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-900 dark:text-gray-100'
                  )}
                >
                  {option.title}
                </span>
                <span className="text-xs text-muted-foreground">
                  {option.magnitude}
                </span>
              </div>

              {/* Visual dots indicating magnitude */}
              <div className="flex gap-1">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'h-1.5 w-5 rounded-full transition-colors',
                      i < option.dots ? option.color : 'bg-gray-200 dark:bg-gray-700'
                    )}
                  />
                ))}
              </div>

              {/* Description */}
              <p className="text-xs text-muted-foreground leading-relaxed">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
