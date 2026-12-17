import { Link } from "react-router";
import { ArrowRight, BookOpen, User } from "lucide-react";
import { Button } from "~/components/ui/button";
import { CourseImage } from "~/components/course-image";
import type {
  CatalogueStats,
  FeaturedCourse,
} from "~/modules/landing-page/index.server";

export function LandingHero({
  stats,
  newestCourse,
  signedIn,
}: {
  stats: CatalogueStats;
  newestCourse: FeaturedCourse | undefined;
  signedIn: boolean;
}) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-[1.15fr_1fr] lg:py-28">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm font-medium text-muted-foreground">
          <span className="size-2 rounded-full bg-chart-1" />
          {stats.courses} courses · {stats.lessons} lessons
        </p>
        <h1 className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
          Learn to code,
          <br />
          <span className="underline decoration-chart-1 decoration-4 underline-offset-8">
            at your own pace.
          </span>
        </h1>
        <p className="mt-8 max-w-xl text-lg text-muted-foreground">
          Structured courses built by experienced instructors. Track your
          progress, take quizzes, and build real-world skills.
        </p>
        <HeroActions signedIn={signedIn} />
      </div>
      {newestCourse && <NewestCourseCard course={newestCourse} />}
    </section>
  );
}

function HeroActions({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3">
      {signedIn ? (
        <>
          <Button asChild size="lg">
            <Link to="/dashboard">
              Continue learning
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/courses">Browse courses</Link>
          </Button>
        </>
      ) : (
        <>
          <Button asChild size="lg">
            <Link to="/courses">
              Browse courses
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/signup">Create an account</Link>
          </Button>
        </>
      )}
    </div>
  );
}

function NewestCourseCard({ course }: { course: FeaturedCourse }) {
  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group block rounded-2xl border border-border bg-card p-3 shadow-sm transition-shadow hover:shadow-lg"
    >
      <CourseImage
        src={course.coverImageUrl}
        alt={course.title}
        className="aspect-video w-full rounded-xl object-cover"
      />
      <div className="px-3 pb-3 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-chart-1">
          Newest · {course.categoryName}
        </p>
        <h2 className="mt-2 text-xl font-semibold leading-snug group-hover:underline">
          {course.title}
        </h2>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
          {course.description}
        </p>
        <div className="mt-4 flex items-center gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <User className="size-3" />
            {course.instructorName}
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="size-3" />
            {course.lessonCount} lessons
          </span>
        </div>
      </div>
    </Link>
  );
}
