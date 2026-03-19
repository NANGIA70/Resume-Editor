'use client';

/**
 * EditorLayout component
 *
 * Responsive layout for the resume editor:
 * - Desktop (>=768px): Split-pane with resizable panels (editor left, preview right)
 * - Mobile (<768px): Tabbed view toggling between editor and preview
 *
 * Layout is persisted to localStorage via autoSaveId on desktop.
 */

import { useState } from 'react';
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/resizable';
import { Button } from '@/components/ui/button';
import { EditorPanel } from './editor-panel';
import { PreviewPanel } from './preview-panel';

export function EditorLayout() {
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');

  return (
    <>
      {/* Desktop: split pane (>=768px) */}
      <div
        className="hidden flex-1 min-h-0 md:block"
        data-testid="editor-layout"
      >
        <ResizablePanelGroup
          orientation="horizontal"
          id="resume-editor-layout"
          className="h-full"
        >
          <ResizablePanel defaultSize={55} minSize={30}>
            <EditorPanel />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={45} minSize={25}>
            <PreviewPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* Mobile: tabbed view (<768px) */}
      <div className="flex flex-1 min-h-0 flex-col md:hidden">
        <div className="flex border-b bg-card" data-testid="mobile-tab-bar">
          <Button
            variant={mobileView === 'editor' ? 'default' : 'ghost'}
            className="flex-1 rounded-none"
            onClick={() => setMobileView('editor')}
          >
            Editor
          </Button>
          <Button
            variant={mobileView === 'preview' ? 'default' : 'ghost'}
            className="flex-1 rounded-none"
            onClick={() => setMobileView('preview')}
          >
            Preview
          </Button>
        </div>
        <div className="flex-1 overflow-hidden">
          {mobileView === 'editor' ? <EditorPanel /> : <PreviewPanel />}
        </div>
      </div>
    </>
  );
}
