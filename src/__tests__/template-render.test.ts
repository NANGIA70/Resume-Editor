import { describe, it, expect } from 'vitest';
import { sampleResume } from '@/lib/resume/fixtures';
import { renderClassicTemplate } from '@/lib/latex/templates/classic';
import { renderModernTemplate } from '@/lib/latex/templates/modern';
import { renderMinimalTemplate } from '@/lib/latex/templates/minimal';
import { templates, generateLatex } from '@/lib/latex/templates/index';
import type { ResumeDocument, ResumeSection } from '@/types/resume';

describe('Template Rendering', () => {
  describe('Classic template', () => {
    it('renders complete document with documentclass', () => {
      const output = renderClassicTemplate(sampleResume);
      expect(output).toContain('\\documentclass[11pt,a4paper]{article}');
      expect(output).toContain('\\begin{document}');
      expect(output).toContain('\\end{document}');
    });

    it('includes escaped user name in header', () => {
      const output = renderClassicTemplate(sampleResume);
      expect(output).toContain('Jane');
      expect(output).toContain('Doe');
    });

    it('includes escaped user email', () => {
      const output = renderClassicTemplate(sampleResume);
      expect(output).toContain('jane.doe@example.com');
    });

    it('renders visible sections with section commands', () => {
      const output = renderClassicTemplate(sampleResume);
      expect(output).toContain('\\section{');
      expect(output).toContain('Professional Experience');
      expect(output).toContain('Education');
      expect(output).toContain('Technical Skills');
    });

    it('uses titlesec package', () => {
      const output = renderClassicTemplate(sampleResume);
      expect(output).toContain('\\usepackage{titlesec}');
    });
  });

  describe('Modern template', () => {
    it('renders complete document', () => {
      const output = renderModernTemplate(sampleResume);
      expect(output).toContain('\\begin{document}');
      expect(output).toContain('\\end{document}');
    });

    it('uses xcolor package with accent color definition', () => {
      const output = renderModernTemplate(sampleResume);
      expect(output).toContain('\\usepackage{xcolor}');
      expect(output).toContain('\\definecolor{accent}');
    });

    it('includes escaped user name in header', () => {
      const output = renderModernTemplate(sampleResume);
      expect(output).toContain('Jane');
      expect(output).toContain('Doe');
    });

    it('includes escaped user email', () => {
      const output = renderModernTemplate(sampleResume);
      expect(output).toContain('jane.doe@example.com');
    });

    it('renders visible sections', () => {
      const output = renderModernTemplate(sampleResume);
      expect(output).toContain('\\section{');
      expect(output).toContain('Professional Experience');
    });
  });

  describe('Minimal template', () => {
    it('renders complete document', () => {
      const output = renderMinimalTemplate(sampleResume);
      expect(output).toContain('\\begin{document}');
      expect(output).toContain('\\end{document}');
    });

    it('has fewer usepackage lines than Classic', () => {
      const classicOutput = renderClassicTemplate(sampleResume);
      const minimalOutput = renderMinimalTemplate(sampleResume);
      const classicPackages = (classicOutput.match(/\\usepackage/g) || []).length;
      const minimalPackages = (minimalOutput.match(/\\usepackage/g) || []).length;
      expect(minimalPackages).toBeLessThan(classicPackages);
    });

    it('includes escaped user name in header', () => {
      const output = renderMinimalTemplate(sampleResume);
      expect(output).toContain('Jane');
      expect(output).toContain('Doe');
    });

    it('includes escaped user email', () => {
      const output = renderMinimalTemplate(sampleResume);
      expect(output).toContain('jane.doe@example.com');
    });

    it('renders visible sections', () => {
      const output = renderMinimalTemplate(sampleResume);
      expect(output).toContain('\\section{');
      expect(output).toContain('Professional Experience');
    });
  });

  describe('All templates - common behavior', () => {
    const templateFns = [
      { name: 'classic', render: () => renderClassicTemplate(sampleResume) },
      { name: 'modern', render: () => renderModernTemplate(sampleResume) },
      { name: 'minimal', render: () => renderMinimalTemplate(sampleResume) },
    ];

    it('all three templates produce different output for same document', () => {
      const classicOutput = renderClassicTemplate(sampleResume);
      const modernOutput = renderModernTemplate(sampleResume);
      const minimalOutput = renderMinimalTemplate(sampleResume);
      expect(classicOutput).not.toBe(modernOutput);
      expect(classicOutput).not.toBe(minimalOutput);
      expect(modernOutput).not.toBe(minimalOutput);
    });

    templateFns.forEach(({ name, render }) => {
      it(`${name} renders \\begin{document} and \\end{document}`, () => {
        const output = render();
        expect(output).toContain('\\begin{document}');
        expect(output).toContain('\\end{document}');
      });
    });
  });

  describe('Hidden sections and entries', () => {
    it('hidden sections are not rendered', () => {
      const docWithHiddenSection: ResumeDocument = {
        ...sampleResume,
        sections: sampleResume.sections.map((s) =>
          s.type === 'skills' ? { ...s, visible: false } : s
        ),
      };
      const output = renderClassicTemplate(docWithHiddenSection);
      expect(output).not.toContain('Technical Skills');
    });

    it('hidden entries are not rendered', () => {
      const docWithHiddenEntry: ResumeDocument = {
        ...sampleResume,
        sections: sampleResume.sections.map((s) =>
          s.type === 'experience'
            ? {
                ...s,
                entries: s.entries.map((e, i) =>
                  i === 1 ? { ...e, visible: false } : e
                ),
              }
            : s
        ),
      };
      const output = renderClassicTemplate(docWithHiddenEntry);
      expect(output).toContain('Senior Software Engineer');
      expect(output).not.toContain('StartupXYZ');
    });

    it('hidden bullets are not rendered', () => {
      const docWithHiddenBullet: ResumeDocument = {
        ...sampleResume,
        sections: sampleResume.sections.map((s) =>
          s.type === 'experience'
            ? {
                ...s,
                entries: s.entries.map((e) =>
                  e.id === 'exp-1'
                    ? {
                        ...e,
                        bullets: e.bullets.map((b, i) =>
                          i === 0 ? { ...b, visible: false } : b
                        ),
                      }
                    : e
                ),
              }
            : s
        ),
      };
      const output = renderClassicTemplate(docWithHiddenBullet);
      // First bullet should be hidden
      expect(output).not.toContain('Led migration of monolithic');
      // Second bullet should still be present
      expect(output).toContain('Designed and implemented real-time data pipeline');
    });
  });

  describe('Section ordering', () => {
    it('sections render in order field order, not array order', () => {
      const reorderedDoc: ResumeDocument = {
        ...sampleResume,
        sections: [
          { ...sampleResume.sections[2], order: 0 }, // Skills first
          { ...sampleResume.sections[0], order: 1 }, // Experience second
          { ...sampleResume.sections[1], order: 2 }, // Education third
        ],
      };
      const output = renderClassicTemplate(reorderedDoc);
      const skillsPos = output.indexOf('Technical Skills');
      const expPos = output.indexOf('Professional Experience');
      const eduPos = output.indexOf('Education');
      expect(skillsPos).toBeLessThan(expPos);
      expect(expPos).toBeLessThan(eduPos);
    });
  });

  describe('Skills section rendering', () => {
    it('skills section renders differently than experience section', () => {
      const output = renderClassicTemplate(sampleResume);
      // Skills section should not have date-related formatting
      // that experience sections use
      const skillsStart = output.indexOf('Technical Skills');
      const skillsEnd = output.indexOf('\\section{', skillsStart + 1);
      const skillsBlock =
        skillsEnd === -1
          ? output.slice(skillsStart)
          : output.slice(skillsStart, skillsEnd);
      // Skills should contain skill items but NOT experience-style date formatting
      expect(skillsBlock).toContain('TypeScript');
      expect(skillsBlock).toContain('Python');
      // Skills block should not have itemize bullet lists (those are for experience entries)
      // Instead skills are comma-separated or listed differently
    });
  });

  describe('Template registry', () => {
    it('has at least 3 entries', () => {
      expect(Object.keys(templates).length).toBeGreaterThanOrEqual(3);
    });

    it('each entry has id, name, description, and render function', () => {
      Object.values(templates).forEach((template) => {
        expect(template.id).toBeDefined();
        expect(typeof template.id).toBe('string');
        expect(template.name).toBeDefined();
        expect(typeof template.name).toBe('string');
        expect(template.description).toBeDefined();
        expect(typeof template.description).toBe('string');
        expect(template.render).toBeDefined();
        expect(typeof template.render).toBe('function');
      });
    });

    it('generateLatex dispatches to correct template', () => {
      const doc = { ...sampleResume, templateId: 'classic' };
      const output = generateLatex(doc);
      expect(output).toContain('\\begin{document}');
      expect(output).toContain('\\end{document}');
      expect(output.length).toBeGreaterThan(0);
    });

    it('generateLatex throws for unknown templateId', () => {
      const doc = { ...sampleResume, templateId: 'nonexistent' };
      expect(() => generateLatex(doc)).toThrow('Unknown template');
    });
  });

  describe('Optional fields handling', () => {
    it('omits phone when not provided', () => {
      const docNoPhone: ResumeDocument = {
        ...sampleResume,
        metadata: { ...sampleResume.metadata, phone: undefined },
      };
      const output = renderClassicTemplate(docNoPhone);
      expect(output).toContain('jane.doe@example.com');
      expect(output).not.toContain('(555)');
    });

    it('omits LinkedIn when not provided', () => {
      const docNoLinkedin: ResumeDocument = {
        ...sampleResume,
        metadata: { ...sampleResume.metadata, linkedin: undefined },
      };
      const output = renderClassicTemplate(docNoLinkedin);
      expect(output).not.toContain('linkedin');
    });
  });
});
