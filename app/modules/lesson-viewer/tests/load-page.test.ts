import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as schema from "~/db/schema";
import { LessonProgressStatus } from "~/db/schema";
import { saveNote } from "~/lib/notes.server";
import { toggleBookmark } from "~/lib/bookmarks.server";
import {
  setUpCourse,
  studentDecisions,
  watch,
  type CourseFixture,
} from "./fixtures";

const NOW = new Date("2027-02-18T12:00:00Z");

let course: CourseFixture;

beforeEach(() => {
  course = setUpCourse();
});

async function loadFull(
  lessonId: number,
  decisions = studentDecisions(course)
) {
  const page = await course.viewer.loadPage(decisions, lessonId);
  if (page?.view !== "full") throw new Error("expected the full lesson");
  return page;
}

describe("loadPage", () => {
  it("is null for a lesson that does not exist", async () => {
    expect(
      await course.viewer.loadPage(studentDecisions(course), 9999)
    ).toBeNull();
  });

  it("gives someone who cannot view only the outline and the reason", async () => {
    const reason = { kind: "not-enrolled" } as const;
    const page = await course.viewer.loadPage(
      studentDecisions(course, {
        enrolled: false,
        view: { allowed: false, reason },
      }),
      course.lessons.two.id
    );

    expect(page).toEqual({
      view: "locked",
      course: {
        id: course.base.course.id,
        title: "Test Course",
        slug: "test-course",
      },
      curriculum: [
        {
          id: course.modules.basics.id,
          title: "Basics",
          lessons: [
            { id: course.lessons.one.id, title: "One" },
            { id: course.lessons.two.id, title: "Two" },
          ],
        },
        {
          id: course.modules.deeper.id,
          title: "Deeper",
          lessons: [{ id: course.lessons.three.id, title: "Three" }],
        },
      ],
      module: { id: course.modules.basics.id, title: "Basics" },
      lesson: { id: course.lessons.two.id, title: "Two" },
      enrolled: false,
      lockedReason: reason,
    });
  });

  it("links the previous and next lesson across modules", async () => {
    const middle = await loadFull(course.lessons.two.id);
    expect(middle.prevLesson?.title).toBe("One");
    expect(middle.nextLesson).toMatchObject({
      title: "Three",
      moduleTitle: "Deeper",
    });

    const first = await loadFull(course.lessons.one.id);
    expect(first.prevLesson).toBeNull();
    const last = await loadFull(course.lessons.three.id);
    expect(last.nextLesson).toBeNull();
  });

  it("renders the lesson and names the instructor", async () => {
    const page = await loadFull(course.lessons.one.id);
    expect(page.contentHtml).toContain("Hello</h1>");
    expect(page.instructorName).toBe("Test Instructor");
    expect(page.canModerate).toBe(false);
    expect(page.currentUserId).toBe(course.base.user.id);
    expect((await loadFull(course.lessons.two.id)).contentHtml).toBeNull();
  });

  it("marks the lesson in progress for a Student who can take it", async () => {
    const page = await loadFull(course.lessons.two.id);
    expect(page.lessonStatus).toBe(LessonProgressStatus.InProgress);
    expect(page.lessonProgressMap).toEqual({
      [course.lessons.two.id]: LessonProgressStatus.InProgress,
    });
  });

  it("does not undo a completed lesson when it is viewed again", async () => {
    course.viewer.markComplete(course.base.user.id, course.lessons.two.id, NOW);
    const page = await loadFull(course.lessons.two.id);
    expect(page.lessonStatus).toBe(LessonProgressStatus.Completed);
  });

  it("records no progress for someone who can view but not take", async () => {
    const page = await loadFull(
      course.lessons.one.id,
      studentDecisions(course, {
        take: { allowed: false, reason: { kind: "not-enrolled" } },
      })
    );
    expect(page.lessonStatus).toBeNull();
    expect(page.lessonProgressMap).toEqual({});
    expect(page.watchProgress).toBe(0);
  });

  it("resumes the video where the Student left off, capped at 100%", async () => {
    const event = {
      userId: course.base.user.id,
      lessonId: course.lessons.one.id,
    };
    watch(course.db, event, 150);
    expect((await loadFull(course.lessons.one.id)).watchProgress).toBe(25);

    watch(course.db, event, 900);
    const page = await loadFull(course.lessons.one.id);
    expect(page.watchProgress).toBe(100);
    expect(page.lastWatchPosition).toBe(900);
  });

  it("includes the Student's own note and bookmark", async () => {
    const userId = course.base.user.id;
    const lessonId = course.lessons.one.id;
    expect(await loadFull(lessonId)).toMatchObject({
      note: null,
      bookmarked: false,
    });

    saveNote(course.db, userId, lessonId, "Remember this", new Date());
    toggleBookmark(course.db, userId, lessonId, new Date());
    const page = await loadFull(lessonId);
    expect(page.note?.body).toBe("Remember this");
    expect(page.bookmarked).toBe(true);
  });

  it("shows a signed-out visitor the lesson without personal data", async () => {
    const page = await loadFull(
      course.lessons.one.id,
      studentDecisions(course, { person: null })
    );
    expect(page).toMatchObject({
      currentUserId: null,
      note: null,
      bookmarked: false,
      lessonStatus: null,
    });
  });
});

describe("markComplete", () => {
  it("completes a lesson the Student has not opened, and one in progress", async () => {
    const userId = course.base.user.id;
    course.viewer.markComplete(userId, course.lessons.three.id, NOW);
    await loadFull(course.lessons.two.id);
    course.viewer.markComplete(userId, course.lessons.two.id, NOW);

    const page = await loadFull(course.lessons.one.id);
    expect(page.lessonProgressMap).toMatchObject({
      [course.lessons.two.id]: LessonProgressStatus.Completed,
      [course.lessons.three.id]: LessonProgressStatus.Completed,
    });
  });

  it("stamps completion with the time it is given", () => {
    course.viewer.markComplete(course.base.user.id, course.lessons.two.id, NOW);
    const row = course.db
      .select()
      .from(schema.lessonProgress)
      .where(eq(schema.lessonProgress.lessonId, course.lessons.two.id))
      .get();
    expect(row?.completedAt).toBe(NOW.toISOString());
  });
});
