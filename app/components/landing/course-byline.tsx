import { BookOpen, User } from "lucide-react";
import type { FeaturedCourse } from "~/modules/landing-page/index.server";

export function CourseByline({ course }: { course: FeaturedCourse }) {
  return (
    <>
      <span className="flex items-center gap-1">
        <User className="size-3" />
        {course.instructorName}
      </span>
      <span className="flex items-center gap-1">
        <BookOpen className="size-3" />
        {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
      </span>
    </>
  );
}
