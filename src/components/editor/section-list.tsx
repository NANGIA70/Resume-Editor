'use client';

/**
 * SectionList component
 *
 * Renders all resume sections as collapsible accordion items with
 * drag-and-drop reordering via @dnd-kit. Sections can be reordered
 * by dragging section headers. Entries within each section can also
 * be reordered via nested DndContext.
 */

import { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { useResumeStore } from '@/lib/store/resume-store';
import { useAnalysisStore } from '@/lib/store/analysis-store';
import { useAnalysis } from '@/hooks/use-analysis';
import type { ResumeSection, ResumeSectionType } from '@/types/resume';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SectionEntryForm } from './section-entry-form';
import { SortableSection } from './sortable-section';
import { SortableEntry } from './sortable-entry';
import { ATSIndicator } from '@/components/analysis/ats-indicator';
import { SectionFeedbackPanel } from '@/components/analysis/section-feedback-panel';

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

export function SectionList() {
  const sections = useResumeStore((s) => s.document.sections);
  const updateSection = useResumeStore((s) => s.updateSection);
  const addSection = useResumeStore((s) => s.addSection);
  const removeSection = useResumeStore((s) => s.removeSection);
  const addEntry = useResumeStore((s) => s.addEntry);
  const removeEntry = useResumeStore((s) => s.removeEntry);
  const reorderSections = useResumeStore((s) => s.reorderSections);
  const reorderEntries = useResumeStore((s) => s.reorderEntries);

  // Activate real-time analysis scoring (computes on every document change)
  useAnalysis();

  const atsResult = useAnalysisStore((s) => s.atsResult);
  const sectionScores = useAnalysisStore((s) => s.sectionScores);

  const [newSectionType, setNewSectionType] = useState<ResumeSectionType>('experience');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleSectionDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderSections(active.id as string, over.id as string);
    }
  }

  function handleEntryDragEnd(section: ResumeSection) {
    return (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        reorderEntries(section.id, active.id as string, over.id as string);
      }
    };
  }

  const sectionIds = sections.map((s) => s.id);

  // Controlled accordion state — avoids controlled/uncontrolled console warning.
  // New sections open automatically via useEffect that detects added IDs.
  const [openSections, setOpenSections] = useState<(string | null)[]>(sectionIds);

  useEffect(() => {
    setOpenSections((prev) => {
      const newIds = sectionIds.filter((id) => !prev.includes(id));
      if (newIds.length === 0) return prev;
      return [...prev, ...newIds];
    });
  }, [sectionIds.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4 pl-6">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleSectionDragEnd}
      >
        <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
          <Accordion multiple value={openSections} onValueChange={setOpenSections}>
            {sections.map((section) => (
              <SortableSection key={section.id} id={section.id}>
                <AccordionItem value={section.id}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{section.title}</span>
                      <Badge variant="secondary">{section.type}</Badge>
                      <ATSIndicator
                        sectionId={section.id}
                        issues={atsResult?.sectionIssues[section.id] ?? []}
                      />
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    {/* Section title edit */}
                    <div className="mb-4">
                      <Input
                        value={section.title}
                        onChange={(e) =>
                          updateSection(section.id, { title: e.target.value })
                        }
                        placeholder="Section title"
                      />
                    </div>

                    {/* Entries with nested DndContext for entry reordering */}
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      modifiers={[restrictToVerticalAxis]}
                      onDragEnd={handleEntryDragEnd(section)}
                    >
                      <SortableContext
                        items={section.entries.map((e) => e.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-4 pl-5">
                          {section.entries.map((entry) => (
                            <SortableEntry key={entry.id} id={entry.id}>
                              <div className="rounded-lg border bg-muted/30 p-4">
                                <SectionEntryForm section={section} entry={entry} />
                                <div className="mt-3 flex justify-end">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive"
                                    onClick={() => removeEntry(section.id, entry.id)}
                                  >
                                    Remove Entry
                                  </Button>
                                </div>
                              </div>
                            </SortableEntry>
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>

                    {/* Section controls */}
                    <div className="mt-4 flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addEntry(section.id)}
                      >
                        + Add Entry
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => removeSection(section.id)}
                      >
                        Remove Section
                      </Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </SortableSection>
            ))}
          </Accordion>
        </SortableContext>
      </DndContext>

      {/* Section Feedback Panel -- per-section quality scores */}
      {sectionScores.length > 0 && (
        <SectionFeedbackPanel scores={sectionScores} />
      )}

      {/* Add Section control */}
      <div className="flex items-center gap-2">
        <select
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          value={newSectionType}
          onChange={(e) => setNewSectionType(e.target.value as ResumeSectionType)}
        >
          {sectionTypes.map((type) => (
            <option key={type} value={type}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>
        <Button
          variant="default"
          size="sm"
          onClick={() => addSection(newSectionType)}
        >
          + Add Section
        </Button>
      </div>
    </div>
  );
}
