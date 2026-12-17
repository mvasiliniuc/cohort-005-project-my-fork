import { formatRelativeTime } from "~/lib/utils";

export type NoteStatusTone = "muted" | "warning" | "error";

/** The note as last saved. */
export type SavedNote = { body: string; updatedAt: string };

export type NoteDraftStatus = {
  message: string;
  tone: NoteStatusTone;
  count: string;
  countTone: NoteStatusTone;
  canSave: boolean;
};

/** Past this share of the limit the count turns amber, before it is too late. */
const NEAR_LIMIT_SHARE = 0.9;

export function describeNoteDraft({
  saved,
  draft,
  isSaving,
  error,
  maxLength,
  now,
}: {
  saved: SavedNote | null;
  draft: string;
  isSaving: boolean;
  error: string | undefined;
  maxLength: number;
  now: number;
}): NoteDraftStatus {
  // Saving trims the note, so compare and count what would be saved: a
  // trailing newline is not an unsaved change.
  const body = draft.trim();
  const length = body.length;
  const overBy = length - maxLength;
  const isDirty = body !== (saved?.body ?? "");
  const isBlank = body === "";

  const count = `${length.toLocaleString("en")} / ${maxLength.toLocaleString("en")}`;
  const countTone: NoteStatusTone =
    overBy > 0
      ? "error"
      : length >= maxLength * NEAR_LIMIT_SHARE
        ? "warning"
        : "muted";

  const canSave = !isSaving && isDirty && !isBlank && overBy <= 0;

  return {
    ...statusLine({ saved, isSaving, error, overBy, isDirty, now }),
    count,
    countTone,
    canSave,
  };
}

function statusLine({
  saved,
  isSaving,
  error,
  overBy,
  isDirty,
  now,
}: {
  saved: SavedNote | null;
  isSaving: boolean;
  error: string | undefined;
  overBy: number;
  isDirty: boolean;
  now: number;
}): { message: string; tone: NoteStatusTone } {
  if (isSaving) return { message: "Saving…", tone: "muted" };
  if (overBy > 0) {
    const unit = overBy === 1 ? "character" : "characters";
    return {
      message: `${overBy.toLocaleString("en")} ${unit} over the limit`,
      tone: "error",
    };
  }
  if (error) return { message: error, tone: "error" };
  if (isDirty) return { message: "Unsaved changes", tone: "warning" };
  if (saved) {
    return {
      message: `Saved ${formatRelativeTime(saved.updatedAt, now)}`,
      tone: "muted",
    };
  }
  return { message: "Nothing saved yet.", tone: "muted" };
}
