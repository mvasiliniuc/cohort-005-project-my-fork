import { Link } from "react-router";

const linkClass =
  "text-muted-foreground transition-colors hover:text-foreground";

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 text-sm sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/" className="text-lg font-bold tracking-tight">
            Cadence
          </Link>
          <p className="mt-2 max-w-xs text-muted-foreground">
            Structured courses for developers, taken at your own pace.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-8 gap-y-3">
          <Link to="/courses" className={linkClass}>
            Courses
          </Link>
          {signedIn ? (
            <Link to="/dashboard" className={linkClass}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={linkClass}>
                Log in
              </Link>
              <Link to="/signup" className={linkClass}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
