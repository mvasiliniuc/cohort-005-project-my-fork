import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { createLandingPage } from "../index.server";

// Courses, modules and lessons are authored elsewhere; the landing page only
// reads them, so the rows go in directly.

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  db.update(schema.courses).set({ createdAt: "2020-01-01T00:00:00Z" }).run();
});

function addCourse(
  slug: string,
  createdAt: string,
  overrides: Partial<typeof schema.courses.$inferInsert> = {}
) {
  return db
    .insert(schema.courses)
    .values({
      title: slug,
      slug,
      description: `About ${slug}`,
      salesCopy: markdown(`## ${slug}`),
      instructorId: base.instructor.id,
      categoryId: base.category.id,
      status: CourseStatus.Published,
      createdAt,
      ...overrides,
    })
    .returning()
    .get();
}

function addLessons(courseId: number, count: number) {
  const module = db
    .insert(schema.modules)
    .values({ courseId, title: "Module", position: 1 })
    .returning()
    .get();
  for (let position = 1; position <= count; position++) {
    db.insert(schema.lessons)
      .values({ moduleId: module.id, title: `Lesson ${position}`, position })
      .run();
  }
}

function addInstructor(email: string) {
  return db
    .insert(schema.users)
    .values({ name: email, email, role: schema.UserRole.Instructor })
    .returning()
    .get();
}

function addCategory(slug: string) {
  return db
    .insert(schema.categories)
    .values({ name: slug, slug })
    .returning()
    .get();
}

const load = () => createLandingPage(db).load();

describe("featuredCourses", () => {
  it("lists the three newest published courses, newest first", () => {
    addCourse("oldest", "2027-01-01T00:00:00Z");
    addCourse("newest", "2027-04-01T00:00:00Z");
    addCourse("middle", "2027-02-01T00:00:00Z");
    addCourse("third", "2027-01-15T00:00:00Z");

    expect(load().featuredCourses.map((course) => course.slug)).toEqual([
      "newest",
      "middle",
      "third",
    ]);
  });

  it("leaves out drafts and archived courses", () => {
    addCourse("draft", "2027-01-01T00:00:00Z", { status: CourseStatus.Draft });
    addCourse("archived", "2027-01-02T00:00:00Z", {
      status: CourseStatus.Archived,
    });

    expect(load().featuredCourses.map((course) => course.slug)).toEqual([
      "test-course",
    ]);
  });

  it("carries the instructor, the category and the lesson count of each", () => {
    const course = addCourse("with-lessons", "2027-01-01T00:00:00Z", {
      coverImageUrl: "/covers/x.png",
    });
    addLessons(course.id, 2);
    addLessons(course.id, 3);

    expect(load().featuredCourses).toEqual([
      {
        id: course.id,
        title: "with-lessons",
        slug: "with-lessons",
        description: "About with-lessons",
        coverImageUrl: "/covers/x.png",
        instructorName: "Test Instructor",
        categoryName: "Programming",
        lessonCount: 5,
      },
      expect.objectContaining({ slug: "test-course", lessonCount: 0 }),
    ]);
  });

  it("is empty when nothing is published", () => {
    db.update(schema.courses).set({ status: CourseStatus.Draft }).run();

    expect(load().featuredCourses).toEqual([]);
  });
});

describe("stats", () => {
  it("counts only what is published", () => {
    const other = addInstructor("other@example.com");
    const design = addCategory("design");
    const published = addCourse("published", "2027-01-01T00:00:00Z", {
      instructorId: other.id,
      categoryId: design.id,
    });
    addLessons(published.id, 4);
    addLessons(base.course.id, 2);
    const draft = addCourse("draft", "2027-01-02T00:00:00Z", {
      status: CourseStatus.Draft,
      instructorId: addInstructor("draft@example.com").id,
      categoryId: addCategory("drafts").id,
    });
    addLessons(draft.id, 7);

    expect(load().stats).toEqual({
      courses: 2,
      categories: 2,
      instructors: 2,
      lessons: 6,
    });
  });

  it("counts an instructor or a category once however many courses share it", () => {
    addCourse("second", "2027-01-01T00:00:00Z");
    addCourse("third", "2027-01-02T00:00:00Z");

    expect(load().stats).toEqual({
      courses: 3,
      categories: 1,
      instructors: 1,
      lessons: 0,
    });
  });

  it("is all zeros for an empty catalogue", () => {
    db.update(schema.courses).set({ status: CourseStatus.Archived }).run();

    expect(load().stats).toEqual({
      courses: 0,
      categories: 0,
      instructors: 0,
      lessons: 0,
    });
  });
});
