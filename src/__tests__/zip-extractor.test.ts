/**
 * Tests for .zip LaTeX project extraction.
 *
 * Uses JSZip to create test zip buffers programmatically.
 */
import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';

async function createZipBuffer(files: Record<string, string>): Promise<Buffer> {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) {
    zip.file(name, content);
  }
  const arrayBuffer = await zip.generateAsync({ type: 'arraybuffer' });
  return Buffer.from(arrayBuffer);
}

describe('extractTexFromZip', () => {
  let extractTexFromZip: (zipBuffer: Buffer) => Promise<{
    mainTexContent: string;
    mainTexFilename: string;
    allFiles: Map<string, string>;
  }>;
  let MAX_FILES_IN_ZIP: number;

  beforeAll(async () => {
    const mod = await import('@/lib/tex/zip-extractor');
    extractTexFromZip = mod.extractTexFromZip;
    MAX_FILES_IN_ZIP = mod.MAX_FILES_IN_ZIP;
  });

  it('extracts a single .tex file containing \\documentclass', async () => {
    const texContent = '\\documentclass{article}\n\\begin{document}\nHello World\n\\end{document}';
    const zipBuffer = await createZipBuffer({
      'resume.tex': texContent,
    });

    const result = await extractTexFromZip(zipBuffer);

    expect(result.mainTexContent).toBe(texContent);
    expect(result.mainTexFilename).toBe('resume.tex');
    expect(result.allFiles.size).toBe(1);
  });

  it('finds the correct main file among multiple .tex files', async () => {
    const mainTex = '\\documentclass{article}\n\\begin{document}\nMain content\n\\end{document}';
    const helperTex = '\\newcommand{\\helper}{helps}';

    const zipBuffer = await createZipBuffer({
      'helpers.tex': helperTex,
      'main.tex': mainTex,
    });

    const result = await extractTexFromZip(zipBuffer);

    expect(result.mainTexContent).toBe(mainTex);
    expect(result.mainTexFilename).toBe('main.tex');
  });

  it('handles nested directory structures', async () => {
    const texContent = '\\documentclass{article}\n\\begin{document}\nNested\n\\end{document}';

    const zipBuffer = await createZipBuffer({
      'project/src/resume.tex': texContent,
    });

    const result = await extractTexFromZip(zipBuffer);

    expect(result.mainTexContent).toBe(texContent);
    expect(result.mainTexFilename).toBe('project/src/resume.tex');
  });

  it('throws when no .tex files are found', async () => {
    const zipBuffer = await createZipBuffer({
      'readme.md': '# Project',
      'image.png': 'fake png data',
    });

    await expect(extractTexFromZip(zipBuffer)).rejects.toThrow(
      /No .tex files found/
    );
  });

  it('throws when no .tex file contains \\documentclass', async () => {
    const zipBuffer = await createZipBuffer({
      'helpers.tex': '\\newcommand{\\helper}{helps}',
      'macros.tex': '\\newcommand{\\macro}{expands}',
    });

    await expect(extractTexFromZip(zipBuffer)).rejects.toThrow(
      /No main LaTeX file found/
    );
  });

  it('prefers main.tex when multiple files have \\documentclass', async () => {
    const mainTex = '\\documentclass{article}\n\\begin{document}\nMain\n\\end{document}';
    const otherTex = '\\documentclass{report}\n\\begin{document}\nOther\n\\end{document}';

    const zipBuffer = await createZipBuffer({
      'other.tex': otherTex,
      'main.tex': mainTex,
    });

    const result = await extractTexFromZip(zipBuffer);

    expect(result.mainTexFilename).toMatch(/main\.tex$/);
    expect(result.mainTexContent).toBe(mainTex);
  });

  it('collects .cls and .sty files in allFiles', async () => {
    const mainTex = '\\documentclass{mycls}\n\\begin{document}\nContent\n\\end{document}';
    const clsFile = '\\ProvidesClass{mycls}';
    const styFile = '\\ProvidesPackage{mystyle}';

    const zipBuffer = await createZipBuffer({
      'resume.tex': mainTex,
      'mycls.cls': clsFile,
      'mystyle.sty': styFile,
    });

    const result = await extractTexFromZip(zipBuffer);

    expect(result.allFiles.has('mycls.cls')).toBe(true);
    expect(result.allFiles.has('mystyle.sty')).toBe(true);
    expect(result.allFiles.get('mycls.cls')).toBe(clsFile);
  });

  it('throws when zip contains more than MAX_FILES_IN_ZIP entries', async () => {
    const files: Record<string, string> = {};
    for (let i = 0; i < MAX_FILES_IN_ZIP + 1; i++) {
      files[`file${i}.txt`] = `content ${i}`;
    }

    const zipBuffer = await createZipBuffer(files);

    await expect(extractTexFromZip(zipBuffer)).rejects.toThrow(
      /Too many files/
    );
  });

  it('prefers resume.tex when multiple files have \\documentclass', async () => {
    const resumeTex = '\\documentclass{article}\n\\begin{document}\nResume\n\\end{document}';
    const otherTex = '\\documentclass{report}\n\\begin{document}\nOther\n\\end{document}';

    const zipBuffer = await createZipBuffer({
      'other.tex': otherTex,
      'resume.tex': resumeTex,
    });

    const result = await extractTexFromZip(zipBuffer);

    expect(result.mainTexFilename).toMatch(/resume\.tex$/);
    expect(result.mainTexContent).toBe(resumeTex);
  });
});
