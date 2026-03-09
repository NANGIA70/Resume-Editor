// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';

// Guard: skip tests requiring pdflatex if not installed
const hasPdflatex = (() => {
  try {
    execSync('which pdflatex', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();
const describeIfLatex = hasPdflatex ? describe : describe.skip;

describeIfLatex('ATS Parseability Validation', () => {
  it('validateATSParseability returns isValid: true for sampleResume PDF', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);
    const pdfBuffer = await compileLatex(texSource);
    const result = await validateATSParseability(pdfBuffer, sampleResume);

    expect(result.isValid).toBe(true);
    expect(result.textExtracted).toBe(true);
    expect(result.textLength).toBeGreaterThan(50);
    expect(result.missingFields).toHaveLength(0);
  });

  it('extracted text contains the full name', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);
    const pdfBuffer = await compileLatex(texSource);
    const result = await validateATSParseability(pdfBuffer, sampleResume);

    // Name should not be in missingFields
    expect(result.missingFields).not.toContain('Name');
  });

  it('extracted text contains the email', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);
    const pdfBuffer = await compileLatex(texSource);
    const result = await validateATSParseability(pdfBuffer, sampleResume);

    expect(result.missingFields).not.toContain('Email');
  });

  it('section titles appear in the correct order in extracted text', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);
    const pdfBuffer = await compileLatex(texSource);
    const result = await validateATSParseability(pdfBuffer, sampleResume);

    expect(result.sectionOrderCorrect).toBe(true);
  });

  it('sample bullet text is extractable from the PDF', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);
    const pdfBuffer = await compileLatex(texSource);
    const result = await validateATSParseability(pdfBuffer, sampleResume);

    // No warnings about bullet text not being extractable
    const bulletWarnings = result.warnings.filter((w) =>
      w.includes('Bullet text may not be extractable')
    );
    expect(bulletWarnings).toHaveLength(0);
  });

  it('all 3 templates pass ATS validation', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { templates } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const templateIds = Object.keys(templates);
    expect(templateIds.length).toBeGreaterThanOrEqual(3);

    for (const templateId of templateIds) {
      const doc = { ...sampleResume, templateId };
      const texSource = templates[templateId].render(doc);
      const pdfBuffer = await compileLatex(texSource);
      const result = await validateATSParseability(pdfBuffer, doc);

      expect(
        result.isValid,
        `Template "${templateId}" failed ATS validation: missing=[${result.missingFields.join(', ')}] warnings=[${result.warnings.join('; ')}]`
      ).toBe(true);
      expect(
        result.sectionOrderCorrect,
        `Template "${templateId}" has incorrect section order`
      ).toBe(true);
    }
  }, 30000); // 30s timeout for compiling all 3 templates

  it('returns isValid: false with warning for empty/invalid PDF buffer', async () => {
    const { validateATSParseability } = await import(
      '@/lib/validation/ats-check'
    );
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const emptyBuffer = Buffer.from('');
    const result = await validateATSParseability(emptyBuffer, sampleResume);

    expect(result.isValid).toBe(false);
    expect(result.textExtracted).toBe(false);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some((w) => w.includes('no extractable text'))).toBe(
      true
    );
  });
});
