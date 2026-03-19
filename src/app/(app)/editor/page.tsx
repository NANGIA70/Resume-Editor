/**
 * /editor (without ID) - Redirect to /resumes
 *
 * The editor now requires a resume ID (/editor/[id]).
 * This redirect handles old bookmarks and links gracefully.
 */

import { redirect } from 'next/navigation';

export default function EditorRedirectPage() {
  redirect('/resumes');
}
