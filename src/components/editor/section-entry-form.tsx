'use client';

/**
 * SectionEntryForm component
 *
 * Dispatcher that renders the correct form component based on section.type.
 * Maps each ResumeSectionType to its type-specific entry form.
 */

import type { ResumeSection, ResumeEntry } from '@/types/resume';
import { ExperienceEntryForm } from './experience-entry-form';
import { EducationEntryForm } from './education-entry-form';
import { SkillsEntryForm } from './skills-entry-form';
import { ProjectEntryForm } from './project-entry-form';
import { CertificationEntryForm } from './certification-entry-form';
import { CustomEntryForm } from './custom-entry-form';

interface SectionEntryFormProps {
  section: ResumeSection;
  entry: ResumeEntry;
}

export function SectionEntryForm({ section, entry }: SectionEntryFormProps) {
  switch (section.type) {
    case 'experience':
    case 'volunteer':
      return <ExperienceEntryForm section={section} entry={entry} />;
    case 'education':
      return <EducationEntryForm section={section} entry={entry} />;
    case 'skills':
      return <SkillsEntryForm section={section} entry={entry} />;
    case 'projects':
      return <ProjectEntryForm section={section} entry={entry} />;
    case 'certifications':
      return <CertificationEntryForm section={section} entry={entry} />;
    default:
      return <CustomEntryForm section={section} entry={entry} />;
  }
}
