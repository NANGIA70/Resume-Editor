'use client';

/**
 * KeywordTagEditor - Editable tag component for reviewing/modifying extracted keywords.
 *
 * Displays keywords as removable Badge tags with an input field for adding new ones.
 * Supports add (Enter key), remove (X button), and deduplication (case-insensitive).
 */

import { useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export interface KeywordTagEditorProps {
  /** Current list of keywords */
  keywords: string[];
  /** Callback when keywords change (add/remove) */
  onKeywordsChange: (keywords: string[]) => void;
}

export function KeywordTagEditor({
  keywords,
  onKeywordsChange,
}: KeywordTagEditorProps) {
  const [inputValue, setInputValue] = useState('');

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    const trimmed = inputValue.trim();
    if (!trimmed) return;

    // Case-insensitive deduplication
    const isDuplicate = keywords.some(
      (kw) => kw.toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) return;

    onKeywordsChange([...keywords, trimmed]);
    setInputValue('');
  }

  function handleRemove(index: number) {
    const updated = keywords.filter((_, i) => i !== index);
    onKeywordsChange(updated);
  }

  const countText =
    keywords.length === 1
      ? '1 keyword extracted'
      : `${keywords.length} keywords extracted`;

  return (
    <div className="space-y-3" data-testid="keyword-tag-editor">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{countText}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {keywords.map((keyword, index) => (
          <Badge
            key={`${keyword}-${index}`}
            variant="secondary"
            className="gap-1 pl-2.5 pr-1"
          >
            {keyword}
            <button
              type="button"
              onClick={() => handleRemove(index)}
              className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
              aria-label={`Remove ${keyword}`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>

      <Input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add keyword..."
        className="max-w-xs"
        data-testid="keyword-input"
      />
    </div>
  );
}
