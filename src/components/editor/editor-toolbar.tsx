'use client';

/**
 * EditorToolbar component
 *
 * Toolbar strip at the top of the editor panel with undo/redo buttons,
 * keyboard shortcut hints, and state counters. Connects to the zundo
 * temporal store for history navigation.
 */

import { useEffect, useCallback } from 'react';
import { useResumeStore } from '@/lib/store/resume-store';
import { useStore } from 'zustand';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';

export function EditorToolbar() {
  const { undo, redo, pastStates, futureStates } = useStore(
    useResumeStore.temporal,
    (state) => state
  );

  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;

  // Keyboard shortcuts: Ctrl+Z / Cmd+Z for undo, Ctrl+Y / Cmd+Shift+Z for redo
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC');
      const mod = isMac ? e.metaKey : e.ctrlKey;

      if (mod && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      }
      if (mod && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (canRedo) redo();
      }
    },
    [canUndo, canRedo, undo, redo]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div
      className="flex items-center gap-1 border-b bg-white px-3 py-1.5"
      data-testid="editor-toolbar"
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => undo()}
                disabled={!canUndo}
                aria-label="Undo"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 7v6h6" />
                  <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                </svg>
                <span className="ml-1">Undo</span>
              </Button>
            }
          />
          <TooltipContent>Ctrl+Z (Cmd+Z on Mac)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => redo()}
                disabled={!canRedo}
                aria-label="Redo"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 7v6h-6" />
                  <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                </svg>
                <span className="ml-1">Redo</span>
              </Button>
            }
          />
          <TooltipContent>Ctrl+Y (Cmd+Shift+Z on Mac)</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <span className="text-xs text-gray-400">
        {canUndo
          ? `${pastStates.length} undo${pastStates.length > 1 ? 's' : ''}`
          : ''}
      </span>
    </div>
  );
}
