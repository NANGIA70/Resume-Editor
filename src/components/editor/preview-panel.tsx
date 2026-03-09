'use client';

/**
 * PreviewPanel component
 *
 * Right panel stub for PDF preview. Plan 02-02 will add the
 * iframe with debounced compilation and blob URL management.
 */

export function PreviewPanel() {
  return (
    <div
      className="flex h-full items-center justify-center bg-gray-100 p-4"
      data-testid="preview-panel"
    >
      <div className="text-center text-gray-500">
        <p className="text-lg font-medium">PDF Preview</p>
        <p className="text-sm">Live preview will appear here</p>
      </div>
    </div>
  );
}
