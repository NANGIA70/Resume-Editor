'use client';

/**
 * SectionList component
 *
 * Renders all resume sections as collapsible accordion items.
 * Each section header shows the section title and type badge.
 * The section body contains entries rendered via SectionEntryForm,
 * plus add/remove controls for entries and the section itself.
 */

import { useState } from 'react';
import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeSectionType } from '@/types/resume';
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

  const [newSectionType, setNewSectionType] = useState<ResumeSectionType>('experience');

  return (
    <div className="space-y-4">
      <Accordion defaultValue={sections.map((s) => s.id)}>
        {sections.map((section) => (
          <AccordionItem key={section.id} value={section.id}>
            <AccordionTrigger className="hover:no-underline">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{section.title}</span>
                <Badge variant="secondary">{section.type}</Badge>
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

              {/* Entries */}
              <div className="space-y-4">
                {section.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border bg-muted/30 p-4"
                  >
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
                ))}
              </div>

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
        ))}
      </Accordion>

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
