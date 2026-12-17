import { and, countDistinct, desc, eq, inArray, sql } from "drizzle-orm";
import {
  categories,
  courses,
  CourseStatus,
  lessons,
  modules,
  users,
} from "~/db/schema";
import type { Db } from "./db";

export const FEATURED_COURSE_COUNT = 3;

const isPublished = eq(courses.status, CourseStatus.Published);
const lessonCount = sql<number>`count(${lessons.id})`;

function newestPublishedCourses(db: Db) {
  return db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
      categoryName: categories.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .innerJoin(categories, eq(courses.categoryId, categories.id))
    .where(isPublished)
    .orderBy(desc(courses.createdAt), desc(courses.id))
    .limit(FEATURED_COURSE_COUNT)
    .all();
}

function lessonCountsByCourse(db: Db, courseIds: number[]) {
  const rows = db
    .select({
      courseId: modules.courseId,
      count: lessonCount,
    })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId)
    .all();
  return new Map(rows.map((row) => [row.courseId, row.count]));
}

function catalogueStats(db: Db) {
  const catalogue = db
    .select({
      courses: countDistinct(courses.id),
      categories: countDistinct(courses.categoryId),
      instructors: countDistinct(courses.instructorId),
    })
    .from(courses)
    .where(isPublished)
    .all()[0];
  const lessonTotal = db
    .select({ lessons: lessonCount })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .innerJoin(courses, and(eq(modules.courseId, courses.id), isPublished))
    .all()[0];

  return { ...catalogue, lessons: lessonTotal.lessons };
}

export function loadLandingPage(db: Db) {
  const newest = newestPublishedCourses(db);
  const lessonCounts = lessonCountsByCourse(
    db,
    newest.map((course) => course.id)
  );

  return {
    featuredCourses: newest.map((course) => ({
      ...course,
      lessonCount: lessonCounts.get(course.id) ?? 0,
    })),
    stats: catalogueStats(db),
  };
}

export type LandingPage = ReturnType<typeof loadLandingPage>;
export type FeaturedCourse = LandingPage["featuredCourses"][number];
export type CatalogueStats = LandingPage["stats"];
