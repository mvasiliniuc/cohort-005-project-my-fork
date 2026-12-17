import { beforeEach, describe, expect, it } from "vitest";
import { createComment, deleteComment } from "~/lib/comments.server";
import { fakeNotifications } from "~/lib/notifications.fake.server";
import { setUpCourse, studentDecisions, type CourseFixture } from "./fixtures";

let course: CourseFixture;

beforeEach(() => {
  course = setUpCourse();
});

async function post(
  authorId: number,
  body: string,
  parentId: number | null = null
) {
  const created = await createComment(
    course.db,
    authorId,
    course.lessons.one.id,
    parentId,
    body,
    new Date(),
    fakeNotifications()
  );
  if (!created.ok) throw new Error(created.error);
  return created.comment.id;
}

async function remove(commentId: number, userId: number) {
  await deleteComment(
    course.db,
    commentId,
    userId,
    false,
    new Date(),
    fakeNotifications()
  );
}

async function thread() {
  const page = await course.viewer.loadPage(
    studentDecisions(course),
    course.lessons.one.id
  );
  if (page?.view !== "full") throw new Error("expected the full lesson");
  return page.comments;
}

describe("the lesson's discussion", () => {
  it("nests replies under their question and marks the instructor", async () => {
    const student = course.base.user.id;
    const question = await post(student, "Why **this**?");
    await post(course.base.instructor.id, "Because.", question);

    const [only, ...rest] = await thread();
    expect(rest).toEqual([]);
    expect(only).toMatchObject({
      id: question,
      deleted: false,
      author: { id: student, isInstructor: false, isPlatformAdmin: false },
    });
    expect(only.bodyHtml).toContain("<strong>this</strong>");
    expect(only.replies).toHaveLength(1);
    expect(only.replies[0].author).toMatchObject({
      name: "Test Instructor",
      isInstructor: true,
    });
  });

  it("drops a deleted question with no replies", async () => {
    const question = await post(course.base.user.id, "Never mind");
    await remove(question, course.base.user.id);
    expect(await thread()).toEqual([]);
  });

  it("keeps a deleted question that has replies, with its body blanked", async () => {
    const student = course.base.user.id;
    const question = await post(student, "Secret question");
    await post(course.base.instructor.id, "An answer", question);
    await remove(question, student);

    const [only] = await thread();
    expect(only).toMatchObject({ deleted: true, bodyHtml: "", editedAt: null });
    expect(only.body).toBe("");
    expect(only.replies).toHaveLength(1);
  });

  it("hides a deleted reply", async () => {
    const question = await post(course.base.user.id, "A question");
    const reply = await post(course.base.instructor.id, "Oops", question);
    await remove(reply, course.base.instructor.id);
    expect((await thread())[0].replies).toEqual([]);
  });
});

describe("findComment", () => {
  it("finds a comment on this lesson and nothing on another", async () => {
    const id = await post(course.base.user.id, "Here");
    expect(course.viewer.findComment(id, course.lessons.one.id)?.id).toBe(id);
    expect(
      course.viewer.findComment(id, course.lessons.two.id)
    ).toBeUndefined();
    expect(
      course.viewer.findComment(9999, course.lessons.one.id)
    ).toBeUndefined();
  });
});
