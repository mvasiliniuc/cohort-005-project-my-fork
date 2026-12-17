import { describe, expect, it } from "vitest";
import { noteDraftStatus } from "../index";

const NOW = new Date("2027-02-18T12:00:00Z").getTime();
const saved = {
  body: "Result types beat throw",
  updatedAt: "2027-02-18T11:55:00Z",
};

function status(overrides: Partial<Parameters<typeof noteDraftStatus>[0]>) {
  return noteDraftStatus({
    saved: null,
    draft: "",
    isSaving: false,
    error: undefined,
    maxLength: 100,
    now: NOW,
    ...overrides,
  });
}

describe("noteDraftStatus", () => {
  it("tells a Student with no note that nothing is saved, and offers no save", () => {
    expect(status({})).toEqual({
      message: "Nothing saved yet.",
      tone: "muted",
      count: "0 / 100",
      countTone: "muted",
      canSave: false,
    });
  });

  it("says when a saved note was last edited, and offers no save until it changes", () => {
    const result = status({ saved, draft: saved.body });
    expect(result.message).toBe("Saved 5m ago");
    expect(result.tone).toBe("muted");
    expect(result.canSave).toBe(false);
  });

  it("flags unsaved changes and lets the Student save them", () => {
    const result = status({ saved, draft: `${saved.body}!` });
    expect(result.message).toBe("Unsaved changes");
    expect(result.tone).toBe("warning");
    expect(result.canSave).toBe(true);
  });

  it("treats a first draft as unsaved", () => {
    expect(status({ draft: "hello" })).toMatchObject({
      message: "Unsaved changes",
      canSave: true,
    });
  });

  it("ignores surrounding whitespace, because saving trims it", () => {
    expect(status({ saved, draft: `  ${saved.body}\n` })).toMatchObject({
      message: "Saved 5m ago",
      canSave: false,
    });
    expect(status({ draft: "  ab  " }).count).toBe("2 / 100");
    expect(status({ draft: ` ${"a".repeat(100)} ` }).canSave).toBe(true);
  });

  it("will not save a draft that is only whitespace", () => {
    expect(status({ saved, draft: "" }).canSave).toBe(false);
    expect(status({ draft: "   \n" }).canSave).toBe(false);
  });

  it("shows Saving while the save is in flight, and blocks a second save", () => {
    expect(status({ draft: "hello", isSaving: true })).toMatchObject({
      message: "Saving…",
      tone: "muted",
      canSave: false,
    });
  });

  it("shows the error the last save returned", () => {
    expect(status({ draft: "hello", error: "Nope." })).toMatchObject({
      message: "Nope.",
      tone: "error",
      canSave: true,
    });
  });

  it("says a draft is over the limit even after a save failed", () => {
    expect(status({ draft: "a".repeat(101), error: "Nope." })).toMatchObject({
      message: "1 character over the limit",
      tone: "error",
      canSave: false,
    });
  });

  it("counts characters with thousands separators", () => {
    expect(status({ draft: "a".repeat(1500), maxLength: 2000 }).count).toBe(
      "1,500 / 2,000"
    );
  });

  it("turns the count amber at 90% of the limit, not before", () => {
    expect(status({ draft: "a".repeat(89) }).countTone).toBe("muted");
    expect(status({ draft: "a".repeat(90) }).countTone).toBe("warning");
    expect(status({ draft: "a".repeat(100) })).toMatchObject({
      message: "Unsaved changes",
      countTone: "warning",
      canSave: true,
    });
  });

  it("refuses a draft over the limit and says by how much", () => {
    expect(status({ draft: "a".repeat(101) })).toMatchObject({
      message: "1 character over the limit",
      tone: "error",
      countTone: "error",
      canSave: false,
    });
    expect(status({ draft: "a".repeat(1103), maxLength: 100 }).message).toBe(
      "1,003 characters over the limit"
    );
  });
});
