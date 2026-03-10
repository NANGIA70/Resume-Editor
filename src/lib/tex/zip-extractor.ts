/**
 * Zip LaTeX Project Extractor
 *
 * Extracts .tex files from zip archives, identifies the main .tex file
 * (the one containing \documentclass), and collects supporting files
 * (.cls, .sty, .bib) for compilation.
 */

import JSZip from 'jszip';

/** Maximum zip file size: 50MB (may contain fonts/images) */
export const MAX_ZIP_SIZE = 50 * 1024 * 1024;

/** Maximum number of files in a zip archive (prevent zip bombs) */
export const MAX_FILES_IN_ZIP = 100;

/** Extensions to extract as text files */
const TEXT_EXTENSIONS = ['.tex', '.cls', '.sty', '.bib', '.bst', '.cfg'];

/** Preferred main file names when multiple .tex files contain \documentclass */
const PREFERRED_MAIN_NAMES = ['main.tex', 'resume.tex', 'cv.tex'];

/** Result of zip extraction */
export interface ZipExtractionResult {
  /** Full content of the main .tex file */
  mainTexContent: string;
  /** Path within the zip archive (e.g., "resume/main.tex") */
  mainTexFilename: string;
  /** All text files extracted (filename -> content) */
  allFiles: Map<string, string>;
}

/**
 * Extract .tex files from a zip buffer and identify the main .tex file.
 *
 * The main .tex file is the one containing \documentclass. If multiple
 * .tex files contain \documentclass, prefers files named "main.tex" or
 * "resume.tex", otherwise picks the first found.
 *
 * @param zipBuffer - Raw zip file bytes
 * @returns Extraction result with main .tex content and all files
 * @throws Error if no .tex files found or no file with \documentclass
 */
export async function extractTexFromZip(zipBuffer: Buffer): Promise<ZipExtractionResult> {
  const zip = await JSZip.loadAsync(zipBuffer);

  // Count total files to prevent zip bombs
  let fileCount = 0;
  zip.forEach(() => {
    fileCount++;
  });

  if (fileCount > MAX_FILES_IN_ZIP) {
    throw new Error(
      `Too many files in zip archive (${fileCount}). Maximum is ${MAX_FILES_IN_ZIP}.`
    );
  }

  // Collect text files
  const allFiles = new Map<string, string>();
  const texFiles: Array<{ name: string; content: string }> = [];

  const filePromises: Promise<void>[] = [];

  zip.forEach((relativePath, zipEntry) => {
    // Skip directories
    if (zipEntry.dir) return;

    // Check if this is a text file we care about
    const lowerPath = relativePath.toLowerCase();
    const isTextFile = TEXT_EXTENSIONS.some((ext) => lowerPath.endsWith(ext));

    if (isTextFile) {
      filePromises.push(
        zipEntry.async('text').then((content) => {
          allFiles.set(relativePath, content);

          if (lowerPath.endsWith('.tex')) {
            texFiles.push({ name: relativePath, content });
          }
        })
      );
    }
  });

  await Promise.all(filePromises);

  // Validate that .tex files exist
  if (texFiles.length === 0) {
    throw new Error('No .tex files found in the zip archive.');
  }

  // Find .tex files containing \documentclass
  const mainCandidates = texFiles.filter((f) =>
    f.content.includes('\\documentclass')
  );

  if (mainCandidates.length === 0) {
    throw new Error(
      'No main LaTeX file found. The zip must contain a .tex file with \\documentclass.'
    );
  }

  // Pick the best candidate
  let mainFile = mainCandidates[0];

  if (mainCandidates.length > 1) {
    // Prefer files with preferred names
    for (const preferredName of PREFERRED_MAIN_NAMES) {
      const preferred = mainCandidates.find((f) => {
        const basename = f.name.split('/').pop()?.toLowerCase();
        return basename === preferredName;
      });
      if (preferred) {
        mainFile = preferred;
        break;
      }
    }
  }

  return {
    mainTexContent: mainFile.content,
    mainTexFilename: mainFile.name,
    allFiles,
  };
}
