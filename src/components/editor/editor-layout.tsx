'use client';

/**
 * EditorLayout component
 *
 * Split-pane layout using react-resizable-panels (via shadcn Resizable).
 * Editor on the left, preview on the right, with a draggable resize handle.
 * Layout is persisted to localStorage via autoSaveId.
 */

import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/resizable';
import { EditorPanel } from './editor-panel';
import { PreviewPanel } from './preview-panel';

export function EditorLayout() {
  return (
    <div className="h-[calc(100vh-57px)]" data-testid="editor-layout">
      <ResizablePanelGroup
        direction="horizontal"
        autoSaveId="resume-editor-layout"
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
  );
}
