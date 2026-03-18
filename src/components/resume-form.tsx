'use client';

/**
 * ResumeForm component
 *
 * Renders a form for editing all fields of a ResumeDocument.
 * Reads from and writes to the Zustand resume store.
 * Phase 1 basic form -- functional, not polished.
 */

import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeSectionType } from '@/types/resume';

const sectionTypes: ResumeSectionType[] = [
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'awards',
  'volunteer',
  'publications',
  'custom',
];

const inputClass =
  'w-full rounded border border-border px-3 py-2 text-sm text-foreground bg-background focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
const labelClass = 'block text-sm font-medium text-foreground mb-1';
const btnSecondary =
  'rounded bg-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/80 transition-colors';
const btnDanger =
  'rounded bg-red-50 dark:bg-red-900/20 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors';

export function ResumeForm() {
  const {
    document,
    updateMetadata,
    updateSection,
    addSection,
    removeSection,
    addEntry,
    removeEntry,
    updateEntry,
    addBullet,
    removeBullet,
    updateBullet,
  } = useResumeStore();

  const { metadata, sections } = document;

  return (
    <div className="space-y-8">
      {/* Personal Information */}
      <fieldset className="rounded-lg border border-border p-4">
        <legend className="px-2 text-lg font-semibold text-foreground">
          Personal Information
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>First Name</label>
            <input
              type="text"
              className={inputClass}
              value={metadata.firstName}
              onChange={(e) => updateMetadata({ firstName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Last Name</label>
            <input
              type="text"
              className={inputClass}
              value={metadata.lastName}
              onChange={(e) => updateMetadata({ lastName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              className={inputClass}
              value={metadata.email}
              onChange={(e) => updateMetadata({ email: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input
              type="tel"
              className={inputClass}
              value={metadata.phone ?? ''}
              onChange={(e) => updateMetadata({ phone: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Location</label>
            <input
              type="text"
              className={inputClass}
              value={metadata.location ?? ''}
              onChange={(e) => updateMetadata({ location: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>LinkedIn</label>
            <input
              type="url"
              className={inputClass}
              value={metadata.linkedin ?? ''}
              onChange={(e) => updateMetadata({ linkedin: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>GitHub</label>
            <input
              type="url"
              className={inputClass}
              value={metadata.github ?? ''}
              onChange={(e) => updateMetadata({ github: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Website</label>
            <input
              type="url"
              className={inputClass}
              value={metadata.website ?? ''}
              onChange={(e) => updateMetadata({ website: e.target.value })}
            />
          </div>
        </div>
      </fieldset>

      {/* Summary */}
      <fieldset className="rounded-lg border border-border p-4">
        <legend className="px-2 text-lg font-semibold text-foreground">
          Summary
        </legend>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={metadata.summary ?? ''}
          onChange={(e) => updateMetadata({ summary: e.target.value })}
          rows={3}
          placeholder="Brief professional summary..."
        />
      </fieldset>

      {/* Sections */}
      {sections.map((section) => (
        <fieldset
          key={section.id}
          className="rounded-lg border border-border p-4"
        >
          <legend className="flex items-center gap-2 px-2 text-lg font-semibold text-foreground">
            <input
              type="text"
              className="border-b border-transparent bg-transparent font-semibold text-foreground focus:border-primary focus:outline-none"
              value={section.title}
              onChange={(e) =>
                updateSection(section.id, { title: e.target.value })
              }
            />
            <span className="rounded bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
              {section.type}
            </span>
          </legend>

          <div className="mt-3 space-y-4">
            {section.entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded border border-border bg-muted p-3"
              >
                {section.type === 'skills' ? (
                  /* Skills section: just category name + comma-separated skills */
                  <div className="space-y-3">
                    <div>
                      <label className={labelClass}>Category</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={entry.title}
                        placeholder="e.g., Languages, Frameworks, Tools"
                        onChange={(e) =>
                          updateEntry(section.id, entry.id, {
                            title: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>
                        Skills (comma-separated)
                      </label>
                      <input
                        type="text"
                        className={inputClass}
                        value={entry.skills.join(', ')}
                        placeholder="e.g., TypeScript, Python, Go"
                        onChange={(e) =>
                          updateEntry(section.id, entry.id, {
                            skills: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    </div>
                  </div>
                ) : (
                  /* Standard entry: title, org, location, dates */
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Title</label>
                        <input
                          type="text"
                          className={inputClass}
                          value={entry.title}
                          onChange={(e) =>
                            updateEntry(section.id, entry.id, {
                              title: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Organization</label>
                        <input
                          type="text"
                          className={inputClass}
                          value={entry.organization ?? ''}
                          onChange={(e) =>
                            updateEntry(section.id, entry.id, {
                              organization: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Location</label>
                        <input
                          type="text"
                          className={inputClass}
                          value={entry.location ?? ''}
                          onChange={(e) =>
                            updateEntry(section.id, entry.id, {
                              location: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className={labelClass}>Start Date</label>
                          <input
                            type="text"
                            className={inputClass}
                            value={entry.startDate ?? ''}
                            placeholder="YYYY-MM"
                            onChange={(e) =>
                              updateEntry(section.id, entry.id, {
                                startDate: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="flex-1">
                          <label className={labelClass}>End Date</label>
                          <input
                            type="text"
                            className={inputClass}
                            value={entry.endDate ?? ''}
                            placeholder="YYYY-MM or Present"
                            onChange={(e) =>
                              updateEntry(section.id, entry.id, {
                                endDate: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Bullets */}
                <div className="mt-3 space-y-2">
                  {entry.bullets.map((bullet) => (
                    <div key={bullet.id} className="flex gap-2">
                      <textarea
                        className={`${inputClass} min-h-[40px] flex-1`}
                        value={bullet.text}
                        onChange={(e) =>
                          updateBullet(
                            section.id,
                            entry.id,
                            bullet.id,
                            e.target.value
                          )
                        }
                        rows={2}
                      />
                      <button
                        type="button"
                        className={btnDanger}
                        onClick={() =>
                          removeBullet(section.id, entry.id, bullet.id)
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => addBullet(section.id, entry.id)}
                  >
                    + Add Bullet
                  </button>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    className={btnDanger}
                    onClick={() => removeEntry(section.id, entry.id)}
                  >
                    Remove Entry
                  </button>
                </div>
              </div>
            ))}

            <div className="flex gap-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => addEntry(section.id)}
              >
                + Add Entry
              </button>
              <button
                type="button"
                className={btnDanger}
                onClick={() => removeSection(section.id)}
              >
                Remove Section
              </button>
            </div>
          </div>
        </fieldset>
      ))}

      {/* Add Section */}
      <div className="flex items-center gap-2">
        <select
          id="add-section-type"
          className={inputClass + ' max-w-[200px]'}
          defaultValue="experience"
        >
          {sectionTypes.map((type) => (
            <option key={type} value={type}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          onClick={() => {
            const select = window.document.getElementById(
              'add-section-type'
            ) as HTMLSelectElement;
            addSection(select.value as ResumeSectionType);
          }}
        >
          + Add Section
        </button>
      </div>
    </div>
  );
}
