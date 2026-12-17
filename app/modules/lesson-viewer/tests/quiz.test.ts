import { beforeEach, describe, expect, it } from "vitest";
import {
  addQuiz,
  setUpCourse,
  studentDecisions,
  type CourseFixture,
} from "./fixtures";

let course: CourseFixture;
let quiz: ReturnType<typeof addQuiz>;

beforeEach(() => {
  course = setUpCourse();
  quiz = addQuiz(course.db, course.lessons.two.id);
});

function submit(
  answers: Record<number, number>,
  lessonId = course.lessons.two.id
) {
  return course.viewer.submitQuiz(
    { userId: course.base.user.id, lessonId, quizId: quiz.quiz.id },
    answers
  );
}

function scored(answers: Record<number, number>) {
  const submitted = submit(answers);
  if (!submitted.found || !submitted.result) throw new Error("not scored");
  return submitted.result;
}

async function loadTwo() {
  const page = await course.viewer.loadPage(
    studentDecisions(course),
    course.lessons.two.id
  );
  if (page?.view !== "full") throw new Error("expected the full lesson");
  return page;
}

describe("the lesson's quiz", () => {
  it("is sent without saying which options are correct", async () => {
    const page = await loadTwo();
    expect(page.quiz).toEqual({
      id: quiz.quiz.id,
      title: "Check",
      passingScore: 0.7,
      questions: [
        {
          id: quiz.choice.question.id,
          questionText: "Pick one",
          questionType: "multiple_choice",
          position: 1,
          options: [
            { id: quiz.choice.wrong.id, optionText: "Wrong" },
            { id: quiz.choice.right.id, optionText: "Right" },
          ],
        },
        {
          id: quiz.truth.question.id,
          questionText: "True?",
          questionType: "true_false",
          position: 2,
          options: [
            { id: quiz.truth.right.id, optionText: "True" },
            { id: quiz.truth.wrong.id, optionText: "False" },
          ],
        },
      ],
    });
    expect(page.bestAttempt).toBeNull();
  });

  it("is absent from a lesson without one", async () => {
    const page = await course.viewer.loadPage(
      studentDecisions(course),
      course.lessons.one.id
    );
    expect(page?.view === "full" && page.quiz).toBeNull();
  });
});

describe("submitQuiz", () => {
  it("passes and grades A when every answer is right", () => {
    expect(
      scored({
        [quiz.choice.question.id]: quiz.choice.right.id,
        [quiz.truth.question.id]: quiz.truth.right.id,
      })
    ).toMatchObject({
      score: 1,
      passed: true,
      grade: "A",
      totalCorrect: 2,
      totalQuestions: 2,
      questionResults: [
        {
          questionId: quiz.choice.question.id,
          correct: true,
          selectedOptionId: quiz.choice.right.id,
          correctOptionId: quiz.choice.right.id,
        },
        {
          questionId: quiz.truth.question.id,
          correct: true,
          selectedOptionId: quiz.truth.right.id,
          correctOptionId: quiz.truth.right.id,
        },
      ],
    });
  });

  it("fails half right, and counts an unanswered question as wrong", () => {
    const result = scored({ [quiz.truth.question.id]: quiz.truth.wrong.id });
    expect(result).toMatchObject({ score: 0, passed: false, grade: "F" });
    expect(result.questionResults[0]).toEqual({
      questionId: quiz.choice.question.id,
      correct: false,
      selectedOptionId: null,
      correctOptionId: null,
    });
    expect(result.questionResults[1]).toMatchObject({
      correct: false,
      correctOptionId: quiz.truth.right.id,
    });

    const half = scored({ [quiz.choice.question.id]: quiz.choice.right.id });
    expect(half).toMatchObject({ score: 0.5, passed: false, grade: "F" });
  });

  it("keeps the best attempt for the page", async () => {
    scored({ [quiz.choice.question.id]: quiz.choice.right.id });
    scored({});
    expect((await loadTwo()).bestAttempt).toEqual({
      score: 0.5,
      passed: false,
    });
  });

  it("will not score a quiz from another lesson", () => {
    expect(submit({}, course.lessons.one.id)).toEqual({ found: false });
  });
});
