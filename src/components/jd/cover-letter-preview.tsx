'use client';

/**
 * Cover Letter Preview — Structured Editor + Live Preview
 *
 * Two-panel layout:
 * - Left: Format-specific structured editor fields
 * - Right: Live formatted preview approximating the LaTeX PDF output
 *
 * Table format: intro textarea + repeatable row pairs + gap disclosure
 * Prose format: 4 paragraph textareas (opening, technical, impact, closing)
 *
 * PDF download builds LaTeX from current structured content via buildCoverLetterLatex.
 */

import { useState, useCallback } from 'react';
import { Download, Loader2, X, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  buildCoverLetterLatex,
  type CoverLetterResult,
  type TableCoverLetterContent,
  type ProseCoverLetterContent,
} from '@/lib/ai/cover-letter-service';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface CoverLetterPreviewProps {
  result: CoverLetterResult;
  userName: string;
  userEmail: string;
  userPhone: string;
  userLinkedin: string;
  companyName: string;
  recipientName: string;
  onClose: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CoverLetterPreview({
  result,
  userName,
  userEmail,
  userPhone,
  userLinkedin,
  companyName,
  recipientName,
  onClose,
}: CoverLetterPreviewProps) {
  const [structuredContent, setStructuredContent] = useState(
    result.structuredContent,
  );
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const formatLabel =
    result.format === 'table' ? 'Table Format' : 'Standard Prose';

  // -------------------------------------------------------------------------
  // Table content helpers
  // -------------------------------------------------------------------------

  const isTable = result.format === 'table';
  const tableContent = isTable
    ? (structuredContent as TableCoverLetterContent)
    : null;
  const proseContent = !isTable
    ? (structuredContent as ProseCoverLetterContent)
    : null;

  const updateTableField = useCallback(
    (field: keyof TableCoverLetterContent, value: string) => {
      setStructuredContent((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const updateTableRow = useCallback(
    (
      index: number,
      field: 'requirement' | 'experience',
      value: string,
    ) => {
      setStructuredContent((prev) => {
        const tc = prev as TableCoverLetterContent;
        const rows = [...tc.rows];
        rows[index] = { ...rows[index], [field]: value };
        return { ...tc, rows };
      });
    },
    [],
  );

  const addRow = useCallback(() => {
    setStructuredContent((prev) => {
      const tc = prev as TableCoverLetterContent;
      return {
        ...tc,
        rows: [...tc.rows, { requirement: '', experience: '' }],
      };
    });
  }, []);

  const removeRow = useCallback((index: number) => {
    setStructuredContent((prev) => {
      const tc = prev as TableCoverLetterContent;
      if (tc.rows.length <= 1) return prev; // keep at least 1 row
      return { ...tc, rows: tc.rows.filter((_, i) => i !== index) };
    });
  }, []);

  // -------------------------------------------------------------------------
  // Prose content helpers
  // -------------------------------------------------------------------------

  const updateProseField = useCallback(
    (field: keyof ProseCoverLetterContent, value: string) => {
      setStructuredContent((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  // -------------------------------------------------------------------------
  // Download PDF
  // -------------------------------------------------------------------------

  const handleDownloadPdf = useCallback(async () => {
    setDownloading(true);
    setDownloadError(null);

    try {
      const latex = buildCoverLetterLatex(
        result.format,
        structuredContent,
        userName,
        userEmail,
        userPhone,
        userLinkedin,
        companyName,
        recipientName,
      );

      const res = await fetch('/api/cover-letter/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latex }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(
          errData?.error || `PDF compilation failed (${res.status})`,
        );
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cover-letter.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Download failed',
      );
    } finally {
      setDownloading(false);
    }
  }, [
    structuredContent,
    result.format,
    userName,
    userEmail,
    userPhone,
    userLinkedin,
    companyName,
    recipientName,
  ]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Header bar */}
      <header className="flex flex-shrink-0 items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            Cover Letter Editor
          </h2>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {formatLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {downloadError && (
            <span className="text-sm text-destructive">{downloadError}</span>
          )}
          <Button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="gap-2"
          >
            {downloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Compiling PDF...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PDF
              </>
            )}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </div>
      </header>

      {/* Two-panel layout */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left panel: Structured editor */}
        <div className="flex w-1/2 flex-col overflow-y-auto border-r border-border p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            Edit Content
          </h3>

          {isTable && tableContent ? (
            <TableEditor
              content={tableContent}
              onUpdateField={updateTableField}
              onUpdateRow={updateTableRow}
              onAddRow={addRow}
              onRemoveRow={removeRow}
            />
          ) : proseContent ? (
            <ProseEditor
              content={proseContent}
              onUpdateField={updateProseField}
            />
          ) : null}
        </div>

        {/* Right panel: Live preview */}
        <div className="flex w-1/2 flex-col overflow-y-auto bg-muted/30 p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            Preview
          </h3>
          <LetterPreview
            format={result.format}
            content={structuredContent}
            userName={userName}
            userEmail={userEmail}
            userPhone={userPhone}
            userLinkedin={userLinkedin}
            recipientName={recipientName}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Table Format Editor
// ---------------------------------------------------------------------------

function TableEditor({
  content,
  onUpdateField,
  onUpdateRow,
  onAddRow,
  onRemoveRow,
}: {
  content: TableCoverLetterContent;
  onUpdateField: (
    field: keyof TableCoverLetterContent,
    value: string,
  ) => void;
  onUpdateRow: (
    index: number,
    field: 'requirement' | 'experience',
    value: string,
  ) => void;
  onAddRow: () => void;
  onRemoveRow: (index: number) => void;
}) {
  return (
    <div className="space-y-5">
      {/* Intro paragraph */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Introduction
        </Label>
        <Textarea
          value={content.intro}
          onChange={(e) => onUpdateField('intro', e.target.value)}
          rows={3}
          className="text-sm leading-relaxed"
          placeholder="Opening paragraph connecting your background to the role..."
        />
      </div>

      {/* Table rows */}
      <div className="space-y-3">
        <Label className="text-xs font-medium text-muted-foreground">
          Requirement / Experience Rows
        </Label>

        {content.rows.map((row, i) => (
          <div
            key={i}
            className="relative rounded-lg border border-border bg-card p-3"
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Row {i + 1}
              </span>
              {content.rows.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => onRemoveRow(i)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="sr-only">Remove row</span>
                </Button>
              )}
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <span className="text-[11px] text-muted-foreground">
                  What they are looking for
                </span>
                <Input
                  value={row.requirement}
                  onChange={(e) =>
                    onUpdateRow(i, 'requirement', e.target.value)
                  }
                  className="text-sm"
                  placeholder="JD requirement..."
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-muted-foreground">
                  Where my experience overlaps
                </span>
                <Textarea
                  value={row.experience}
                  onChange={(e) =>
                    onUpdateRow(i, 'experience', e.target.value)
                  }
                  rows={2}
                  className="text-sm leading-relaxed"
                  placeholder="Your matching experience..."
                />
              </div>
            </div>
          </div>
        ))}

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={onAddRow}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Row
        </Button>
      </div>

      {/* Gap disclosure */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          Gap Disclosure
        </Label>
        <Textarea
          value={content.gapDisclosure}
          onChange={(e) =>
            onUpdateField('gapDisclosure', e.target.value)
          }
          rows={3}
          className="text-sm leading-relaxed"
          placeholder="Honest statement about any gaps..."
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Prose Format Editor
// ---------------------------------------------------------------------------

function ProseEditor({
  content,
  onUpdateField,
}: {
  content: ProseCoverLetterContent;
  onUpdateField: (
    field: keyof ProseCoverLetterContent,
    value: string,
  ) => void;
}) {
  const fields: Array<{
    key: keyof ProseCoverLetterContent;
    label: string;
    rows: number;
    placeholder: string;
  }> = [
    {
      key: 'opening',
      label: 'Opening Paragraph',
      rows: 4,
      placeholder: 'Why this role excites you + value proposition...',
    },
    {
      key: 'technical',
      label: 'Technical Experience',
      rows: 6,
      placeholder:
        'Relevant technical accomplishments mapped to JD requirements...',
    },
    {
      key: 'impact',
      label: 'Impact & Leadership',
      rows: 6,
      placeholder:
        'Business outcomes, team contributions, cross-functional work...',
    },
    {
      key: 'closing',
      label: 'Closing',
      rows: 4,
      placeholder: 'Enthusiasm, availability, and call to action...',
    },
  ];

  return (
    <div className="space-y-5">
      {fields.map((f) => (
        <div key={f.key} className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {f.label}
          </Label>
          <Textarea
            value={content[f.key]}
            onChange={(e) => onUpdateField(f.key, e.target.value)}
            rows={f.rows}
            className="text-sm leading-relaxed"
            placeholder={f.placeholder}
          />
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Live Letter Preview (HTML approximation of LaTeX output)
// ---------------------------------------------------------------------------

function LetterPreview({
  format,
  content,
  userName,
  userEmail,
  userPhone,
  userLinkedin,
  recipientName,
}: {
  format: 'table' | 'prose';
  content: TableCoverLetterContent | ProseCoverLetterContent;
  userName: string;
  userEmail: string;
  userPhone: string;
  userLinkedin: string;
  recipientName: string;
}) {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const tc = format === 'table' ? (content as TableCoverLetterContent) : null;
  const pc = format === 'prose' ? (content as ProseCoverLetterContent) : null;

  return (
    <div
      className="mx-auto w-full max-w-[640px] rounded-sm bg-white shadow-lg"
      style={{
        fontFamily: '"Charter", "Georgia", serif',
        padding: '1in',
        minHeight: '700px',
        color: '#111',
        fontSize: '11px',
        lineHeight: '1.5',
      }}
    >
      {/* Shaded header banner */}
      <div
        style={{
          background: 'rgb(225, 225, 225)',
          margin: '-1in -1in 0 -1in',
          padding: '0.6in 1in 0.25in 1in',
        }}
      >
        {/* Name */}
        <div
          style={{
            textAlign: 'center',
            fontSize: '24px',
            fontVariant: 'small-caps',
            fontWeight: 400,
            letterSpacing: '0.5px',
            marginBottom: '6px',
          }}
        >
          {userName}
        </div>
        {/* Contact line */}
        <div
          style={{
            textAlign: 'center',
            fontSize: '10px',
            color: '#333',
            display: 'flex',
            justifyContent: 'center',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <span>{userEmail}</span>
          {userLinkedin && (
            <span>linkedin.com/in/{userLinkedin}</span>
          )}
          {userPhone && <span>{userPhone}</span>}
        </div>
      </div>

      {/* Date and greeting */}
      <div style={{ marginTop: '0.3in' }}>
        <div style={{ marginBottom: '0.15in' }}>{today}</div>
        <div>Dear {recipientName || 'Hiring Manager'},</div>
      </div>

      {/* Body */}
      <div style={{ marginTop: '0.15in' }}>
        {tc && (
          <>
            {/* Intro */}
            <p style={{ margin: '0 0 8px 0', fontSize: '10px' }}>
              {tc.intro || (
                <span style={{ color: '#999', fontStyle: 'italic' }}>
                  (intro paragraph)
                </span>
              )}
            </p>

            {/* Table */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '10px',
                marginBottom: '10px',
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      width: '36%',
                      textAlign: 'left',
                      fontWeight: 700,
                      borderBottom: '1px solid #555',
                      paddingBottom: '4px',
                    }}
                  >
                    What you are looking for
                  </th>
                  <th
                    style={{
                      textAlign: 'left',
                      fontWeight: 700,
                      borderBottom: '1px solid #555',
                      paddingBottom: '4px',
                    }}
                  >
                    Where my experience overlaps
                  </th>
                </tr>
              </thead>
              <tbody>
                {tc.rows.map((row, i) => (
                  <tr key={i}>
                    <td
                      style={{
                        verticalAlign: 'top',
                        padding: '4px 8px 4px 0',
                        borderBottom:
                          i < tc.rows.length - 1
                            ? '1px solid #ddd'
                            : '1px solid #555',
                      }}
                    >
                      {row.requirement || (
                        <span
                          style={{
                            color: '#999',
                            fontStyle: 'italic',
                          }}
                        >
                          (requirement)
                        </span>
                      )}
                    </td>
                    <td
                      style={{
                        verticalAlign: 'top',
                        padding: '4px 0',
                        borderBottom:
                          i < tc.rows.length - 1
                            ? '1px solid #ddd'
                            : '1px solid #555',
                      }}
                    >
                      {row.experience || (
                        <span
                          style={{
                            color: '#999',
                            fontStyle: 'italic',
                          }}
                        >
                          (experience)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Gap disclosure */}
            <p style={{ margin: '8px 0 0 0', fontSize: '10px' }}>
              {tc.gapDisclosure || (
                <span style={{ color: '#999', fontStyle: 'italic' }}>
                  (gap disclosure)
                </span>
              )}
            </p>
          </>
        )}

        {pc && (
          <div style={{ fontSize: '11px' }}>
            {[pc.opening, pc.technical, pc.impact, pc.closing].map(
              (para, i) => (
                <p
                  key={i}
                  style={{
                    margin: i === 0 ? '0 0 10px 0' : '10px 0',
                    textIndent: '24px',
                  }}
                >
                  {para || (
                    <span style={{ color: '#999', fontStyle: 'italic' }}>
                      (paragraph {i + 1})
                    </span>
                  )}
                </p>
              ),
            )}
          </div>
        )}
      </div>

      {/* Closer */}
      <div style={{ marginTop: '0.2in', textAlign: 'right' }}>
        <div>Kind Regards,</div>
        <div style={{ marginTop: '8px' }}>{userName}</div>
      </div>
    </div>
  );
}
