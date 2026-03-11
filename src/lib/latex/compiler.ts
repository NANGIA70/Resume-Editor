/**
 * LaTeX Compiler Service
 *
 * Compiles .tex source strings to PDF using pdflatex.
 * Creates an isolated temp directory per compilation and cleans up after.
 * For local development, pdflatex is called directly via child_process.
 * Production will use a Docker container (deferred to deployment).
 */

import { execFile } from 'child_process';
import { writeFile, readFile, mkdir, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { randomBytes } from 'crypto';

const COMPILATION_TIMEOUT_MS = 15_000; // 15 second hard limit

/**
 * Compile a LaTeX source string to a PDF buffer.
 *
 * @param texSource - Complete .tex source string
 * @returns PDF file contents as a Buffer
 * @throws Error if compilation fails or times out
 */
export async function compileLatex(texSource: string): Promise<Buffer> {
  // Create isolated temp directory
  const workDir = join(tmpdir(), `resume-${randomBytes(8).toString('hex')}`);
  await mkdir(workDir, { recursive: true });

  const texPath = join(workDir, 'resume.tex');
  const pdfPath = join(workDir, 'resume.pdf');

  try {
    // Write the .tex source
    await writeFile(texPath, texSource, 'utf-8');

    // Compile with pdflatex
    await runPdfLatex(workDir, texPath);

    // Read and return the PDF
    const pdfBuffer = await readFile(pdfPath);
    return pdfBuffer;
  } finally {
    // Clean up temp directory
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Run pdflatex on a .tex file in the given work directory.
 */
function runPdfLatex(workDir: string, texPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      'pdflatex',
      [
        '-interaction=nonstopmode',
        '-halt-on-error',
        `-output-directory=${workDir}`,
        texPath,
      ],
      {
        timeout: COMPILATION_TIMEOUT_MS,
        cwd: workDir,
        env: {
          ...process.env,
          // Ensure TeX binaries are discoverable (macOS BasicTeX / MacTeX)
          PATH: `${process.env.PATH || ''}:/Library/TeX/texbin:/usr/local/texlive/2025/bin/universal-darwin`,
          // Paranoid mode: restrict file I/O to current directory
          openin_any: 'p',
          openout_any: 'p',
        },
      },
      (error, stdout) => {
        if (error) {
          // Extract useful error message from LaTeX log
          const logMessage = extractLatexError(stdout || '');
          reject(
            new Error(
              `LaTeX compilation failed: ${logMessage || error.message}`
            )
          );
        } else {
          resolve();
        }
      }
    );
  });
}

/**
 * Extract the first meaningful error message from a LaTeX log.
 * Exported for testability.
 *
 * @param log - Raw pdflatex stdout/log output
 * @returns A human-readable error description
 */
export function extractLatexError(log: string): string {
  // Check for missing package/file errors first (most common with user LaTeX)
  const fileNotFound = log.match(/^! LaTeX Error: File `(.+)' not found/m);
  if (fileNotFound) {
    const pkg = fileNotFound[1].replace(/\.sty$/, '');
    return `Missing LaTeX package: ${pkg}. Try running: sudo tlmgr install ${pkg}`;
  }

  // Look for the first ! error line in the LaTeX log
  const errorMatch = log.match(/^! (.+)$/m);
  if (errorMatch) return errorMatch[1];

  // Look for "Emergency stop" or "Fatal error"
  if (log.includes('Emergency stop'))
    return 'Emergency stop -- likely a syntax error in the LaTeX source';
  if (log.includes('Fatal error')) return 'Fatal error during compilation';

  return 'Unknown compilation error (check LaTeX log)';
}
