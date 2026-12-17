import { describeNoteDraft } from "./lib/note-draft";

export type { NoteDraftStatus, NoteStatusTone } from "./lib/note-draft";

/**
 * What the note editor on a lesson page shows under the textarea: a status
 * line, a character count, and whether Save is worth pressing.
 */
export function noteDraftStatus(input: {
  /** The note as last saved, or null when the Student has none yet. */
  saved: { body: string; updatedAt: string } | null;
  draft: string;
  isSaving: boolean;
  /** The error the last save returned, if it failed. */
  error: string | undefined;
  maxLength: number;
  now: number;
}) {
  return describeNoteDraft(input);
}
