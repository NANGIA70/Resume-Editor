'use client';

/**
 * KeywordTagEditor - Editable tag component for reviewing/modifying extracted keywords.
 *
 * Displays keywords as tags that support:
 * - Click to edit in-place
 * - X button to remove
 * - Input field to add new keywords (Enter key)
 * - Case-insensitive deduplication
 */

import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { X, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export interface KeywordTagEditorProps {
  keywords: string[];
  onKeywordsChange: (keywords: string[]) => void;
}

export function KeywordTagEditor({
  keywords,
  onKeywordsChange,
}: KeywordTagEditorProps) {
  const [inputValue, setInputValue] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const editRef = useRef<HTMLInputElement>(null);

  // Focus the edit input when editing starts
  useEffect(() => {
    if (editingIndex !== null && editRef.current) {
      editRef.current.focus();
      editRef.current.select();
    }
  }, [editingIndex]);

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    const trimmed = inputValue.trim();
    if (!trimmed) return;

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
    if (editingIndex === index) setEditingIndex(null);
  }

  function startEdit(index: number) {
    setEditingIndex(index);
    setEditValue(keywords[index]);
  }

  function commitEdit() {
    if (editingIndex === null) return;
    const trimmed = editValue.trim();

    if (!trimmed) {
      // Empty = remove
      handleRemove(editingIndex);
    } else {
      // Check for duplicates (excluding the one being edited)
      const isDuplicate = keywords.some(
        (kw, i) => i !== editingIndex && kw.toLowerCase() === trimmed.toLowerCase()
      );
      if (!isDuplicate) {
        const updated = [...keywords];
        updated[editingIndex] = trimmed;
        onKeywordsChange(updated);
      }
    }
    setEditingIndex(null);
  }

  function handleEditKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit();
    } else if (e.key === 'Escape') {
      setEditingIndex(null);
    }
  }

  const countText =
    keywords.length === 1
      ? '1 keyword extracted'
      : `${keywords.length} keywords extracted`;

  return (
    <div className="space-y-3" data-testid="keyword-tag-editor">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{countText}</p>
        <p className="text-xs text-muted-foreground">Click a keyword to edit</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {keywords.map((keyword, index) => (
          editingIndex === index ? (
            <input
              key={`edit-${index}`}
              ref={editRef}
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={handleEditKeyDown}
              onBlur={commitEdit}
              className="rounded-md border border-primary/40 bg-background px-2 py-0.5 text-sm outline-none ring-1 ring-primary/40"
              style={{ width: `${Math.max(editValue.length, 3) + 2}ch` }}
              data-testid={`keyword-edit-${index}`}
            />
          ) : (
            <Badge
              key={`${keyword}-${index}`}
              variant="secondary"
              className="gap-1 pl-2.5 pr-1 cursor-pointer hover:bg-muted-foreground/10 transition-colors"
              onClick={() => startEdit(index)}
            >
              {keyword}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove(index);
                }}
                className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
                aria-label={`Remove ${keyword}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )
        ))}
      </div>

      <Input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type and press Enter to add keyword..."
        className="max-w-xs"
        data-testid="keyword-input"
      />
    </div>
  );
}
