import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section className="flex flex-col items-center justify-center py-16 text-center">
      <span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-bold text-accent">
        404
      </span>
      <h1 className="mt-4 font-display text-3xl font-bold">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-ink-600 dark:text-background-300">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-background hover:bg-primary-700"
      >
        Back to SeniorSe
      </Link>
    </section>
  );
}
