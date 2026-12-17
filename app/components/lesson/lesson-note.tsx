import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { MAX_NOTE_LENGTH } from "~/lib/notes";
import {
  noteDraftStatus,
  type NoteDraftStatus,
  type NoteStatusTone,
} from "~/modules/lesson-notes";
import type { FullLessonData } from "~/modules/lesson-viewer";
import { LessonSection } from "~/components/lesson-section";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { NotebookPen } from "lucide-react";
import { cn } from "~/lib/utils";

export function LessonNote({ note }: { note: FullLessonData["note"] }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [draft, setDraft] = useState(note?.body ?? "");
  const now = useMinuteClock();
  const status = noteDraftStatus({
    saved: note ?? null,
    draft,
    isSaving: fetcher.state !== "idle",
    error: fetcher.data?.error,
    maxLength: MAX_NOTE_LENGTH,
    now,
  });

  return (
    <LessonSection
      icon={NotebookPen}
      title="Your notes"
      description="Jot things down while you watch. Only you can read these."
    >
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="save-note" />
        <Textarea
          name="body"
          aria-label="Your notes"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="What clicked? What do you want to come back to?"
          className="min-h-32 resize-y"
        />
        <NoteStatusRow status={status} />
      </fetcher.Form>
    </LessonSection>
  );
}

function NoteStatusRow({ status }: { status: NoteDraftStatus }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      <output
        suppressHydrationWarning
        className={cn("text-sm", NOTE_TONE_CLASS[status.tone])}
      >
        {status.message}
      </output>
      <span
        className={cn(
          "ml-auto text-xs tabular-nums",
          NOTE_TONE_CLASS[status.countTone]
        )}
      >
        {status.count}
      </span>
      <Button type="submit" size="sm" disabled={!status.canSave}>
        Save note
      </Button>
    </div>
  );
}

const NOTE_TONE_CLASS: Record<NoteStatusTone, string> = {
  muted: "text-muted-foreground",
  warning: "text-amber-600 dark:text-amber-500",
  error: "text-red-600",
};

/** The time now, read again each minute so "Saved 5m ago" keeps counting. */
function useMinuteClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
