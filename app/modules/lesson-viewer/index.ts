import type { loadLessonPage } from "./lib/load-lesson-page.server";

/** The lesson page's data, as the loader hands it to the page. */
export type LessonPageData = NonNullable<
  Awaited<ReturnType<typeof loadLessonPage>>
>;
export type LockedLessonData = Extract<LessonPageData, { view: "locked" }>;
export type FullLessonData = Extract<LessonPageData, { view: "full" }>;

export type { RenderedComment } from "./lib/rendered-comment";
