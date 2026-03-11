'use client';

/**
 * Category tabs for filtering experience bank entries.
 * Renders a horizontal tab bar with optional count badges.
 */

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

const CATEGORIES = [
  { label: 'All', value: 'all' },
  { label: 'Jobs', value: 'job' },
  { label: 'Projects', value: 'project' },
  { label: 'Education', value: 'education' },
  { label: 'Skills', value: 'skill' },
  { label: 'Certifications', value: 'certification' },
  { label: 'Awards', value: 'award' },
  { label: 'Volunteer', value: 'volunteer' },
  { label: 'Publications', value: 'publication' },
] as const;

interface BankCategoryTabsProps {
  activeCategory: string;
  onChange: (category: string) => void;
  counts?: Record<string, number>;
}

export function BankCategoryTabs({
  activeCategory,
  onChange,
  counts,
}: BankCategoryTabsProps) {
  return (
    <Tabs
      value={activeCategory}
      onValueChange={(value) => onChange(value as string)}
      data-testid="bank-category-tabs"
    >
      <TabsList variant="line" className="flex-wrap">
        {CATEGORIES.map(({ label, value }) => {
          const count = value === 'all'
            ? counts ? Object.values(counts).reduce((sum, c) => sum + c, 0) : undefined
            : counts?.[value];

          return (
            <TabsTrigger key={value} value={value} data-testid={`tab-${value}`}>
              {label}
              {count !== undefined && count > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1.5 text-[10px]">
                  {count}
                </Badge>
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}

export { CATEGORIES };
