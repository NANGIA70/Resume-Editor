'use client';

/**
 * EditorTabs — Browser-style tab bar for the resume editor.
 *
 * Renders a horizontal bar with one tab per open resume. Each tab shows the
 * resume name and a close (X) button. The active tab is visually highlighted.
 * Scrolls horizontally when many tabs are open (hidden scrollbar).
 *
 * Sits between the editor header and the editor panels (like VS Code / Chrome tabs).
 */

import { useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { useEditorTabsStore } from '@/lib/store/editor-tabs-store';

interface EditorTabsProps {
  onTabChange: (id: string) => void;
  onTabClose: (id: string) => void;
}

export function EditorTabs({ onTabChange, onTabClose }: EditorTabsProps) {
  const tabs = useEditorTabsStore((s) => s.tabs);
  const activeTabId = useEditorTabsStore((s) => s.activeTabId);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to keep active tab visible
  useEffect(() => {
    if (!scrollRef.current || !activeTabId) return;
    const activeEl = scrollRef.current.querySelector(
      `[data-tab-id="${activeTabId}"]`
    );
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [activeTabId]);

  // Don't render if no tabs
  if (tabs.length === 0) return null;

  return (
    <div
      ref={scrollRef}
      className="flex flex-shrink-0 items-end gap-0 overflow-x-auto border-b border-border bg-muted/30"
      style={{ scrollbarWidth: 'none' }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;

        return (
          <button
            key={tab.id}
            data-tab-id={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`group/tab relative flex h-9 min-w-0 max-w-[200px] flex-shrink-0 items-center gap-1.5 border-r border-border px-3 text-sm transition-colors ${
              isActive
                ? 'bg-background text-foreground border-b-2 border-b-brand'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <span className="truncate">{tab.name}</span>
            <span
              role="button"
              tabIndex={0}
              aria-label={`Close ${tab.name}`}
              onClick={(e) => {
                e.stopPropagation();
                onTabClose(tab.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onTabClose(tab.id);
                }
              }}
              className={`ml-auto flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-sm transition-opacity hover:bg-foreground/10 ${
                isActive
                  ? 'opacity-100'
                  : 'opacity-0 group-hover/tab:opacity-100'
              }`}
            >
              <X className="h-3 w-3" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
