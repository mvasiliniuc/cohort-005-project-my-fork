import { db as appDb } from "~/db";
import type { Db } from "./lib/db";
import {
  loadLessonPage,
  type FoundCourseDecisions,
} from "./lib/load-lesson-page.server";
import { markLessonComplete } from "./lib/progress";
import { getCommentById } from "./lib/thread.server";
import { computeResult, findLessonQuiz } from "./lib/quiz";

/**
 * What a Student sees and does on a lesson page, behind the permission check
 * the route has already made. The app uses `lessonViewer`; tests build their
 * own against a test database.
 */
export function createLessonViewer(db: Db) {
  return {
    /** The page's data, or null when the lesson is not in this course. */
    loadPage(decisions: FoundCourseDecisions, lessonId: number) {
      return loadLessonPage(db, decisions, lessonId);
    },

    markComplete(userId: number, lessonId: number, now: Date) {
      return markLessonComplete(db, { userId, lessonId }, now);
    },

    /** A comment on this lesson; undefined for one on any other lesson. */
    findComment(commentId: number, lessonId: number) {
      const comment = getCommentById(db, commentId);
      return comment?.lessonId === lessonId ? comment : undefined;
    },

    /**
     * Scores and records an attempt at the quiz on this lesson. `found` is
     * false for a quiz on any other lesson; `result` is null when scoring fails.
     */
    submitQuiz(
      attempt: { userId: number; lessonId: number; quizId: number },
      selectedAnswers: Record<number, number>
    ) {
      const { userId, lessonId, quizId } = attempt;
      if (!findLessonQuiz(db, quizId, lessonId)) {
        return { found: false as const };
      }
      return {
        found: true as const,
        result: computeResult(db, userId, quizId, selectedAnswers),
      };
    },
  };
}

export const lessonViewer = /* @__PURE__ */ createLessonViewer(appDb);
