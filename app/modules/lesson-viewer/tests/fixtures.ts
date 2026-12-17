import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { markdown } from "~/lib/text";
import type {
  CourseDecisions,
  DenialReason,
} from "~/modules/permissions/course-permissions.server";
import { createLessonViewer } from "../index.server";

type FoundDecisions = Extract<CourseDecisions, { found: true }>;

/**
 * A course with two modules: "Basics" holds lessons one and two, "Deeper"
 * holds lesson three. Course structure is authored elsewhere, so the rows go
 * in directly.
 */
export function setUpCourse() {
  const db = createTestDb();
  const base = seedBaseData(db);
  const addModule = (title: string, position: number) =>
    db
      .insert(schema.modules)
      .values({ courseId: base.course.id, title, position })
      .returning()
      .get();
  const addLesson = (
    moduleId: number,
    lesson: Omit<typeof schema.lessons.$inferInsert, "moduleId">
  ) =>
    db
      .insert(schema.lessons)
      .values({ moduleId, ...lesson })
      .returning()
      .get();

  const basics = addModule("Basics", 1);
  const deeper = addModule("Deeper", 2);
  const one = addLesson(basics.id, {
    title: "One",
    position: 1,
    content: markdown("# Hello"),
    videoUrl: "https://youtu.be/abc",
    durationMinutes: 10,
  });
  const two = addLesson(basics.id, { title: "Two", position: 2 });
  const three = addLesson(deeper.id, { title: "Three", position: 1 });

  return {
    db,
    base,
    viewer: createLessonViewer(db),
    modules: { basics, deeper },
    lessons: { one, two, three },
  };
}

export type CourseFixture = ReturnType<typeof setUpCourse>;

/** Decisions for a Student who can view and take the course. */
export function studentDecisions(
  fixture: CourseFixture,
  overrides: Partial<FoundDecisions> = {}
): FoundDecisions {
  return {
    found: true,
    course: fixture.base.course,
    person: { id: fixture.base.user.id, role: "student", country: null },
    enrolled: true,
    view: { allowed: true },
    take: { allowed: true },
    manage: { allowed: false, reason: NOT_OWNER },
    ...overrides,
  };
}

const NOT_OWNER: DenialReason = {
  kind: "not-owning-instructor-or-platform-admin",
};

export function watch(
  db: TestDb,
  event: { userId: number; lessonId: number },
  positionSeconds: number
) {
  db.insert(schema.videoWatchEvents)
    .values({ ...event, eventType: "progress", positionSeconds })
    .run();
}

/**
 * A two-question quiz on a lesson: a multiple choice question and a
 * true/false question, each with one correct option.
 */
export function addQuiz(db: TestDb, lessonId: number) {
  const quiz = db
    .insert(schema.quizzes)
    .values({ lessonId, title: "Check", passingScore: 0.7 })
    .returning()
    .get();
  const question = (
    questionText: string,
    questionType: schema.QuestionType,
    position: number
  ) =>
    db
      .insert(schema.quizQuestions)
      .values({ quizId: quiz.id, questionText, questionType, position })
      .returning()
      .get();
  const option = (questionId: number, optionText: string, isCorrect: boolean) =>
    db
      .insert(schema.quizOptions)
      .values({ questionId, optionText, isCorrect })
      .returning()
      .get();

  const choice = question("Pick one", schema.QuestionType.MultipleChoice, 1);
  const choiceWrong = option(choice.id, "Wrong", false);
  const choiceRight = option(choice.id, "Right", true);
  const truth = question("True?", schema.QuestionType.TrueFalse, 2);
  const truthRight = option(truth.id, "True", true);
  const truthWrong = option(truth.id, "False", false);

  return {
    quiz,
    choice: { question: choice, right: choiceRight, wrong: choiceWrong },
    truth: { question: truth, right: truthRight, wrong: truthWrong },
  };
}
