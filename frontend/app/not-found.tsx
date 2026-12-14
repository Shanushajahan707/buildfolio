import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-5 py-24 text-center sm:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
        404
      </p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-foreground sm:text-5xl">
        This page does not exist.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-muted">
        The link may be outdated, or the project may have moved.
      </p>
      <div className="mt-8 flex flex-col gap-4 sm:flex-row">
        <Link
          href="/"
          className="inline-flex w-fit items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
        >
          Back to home
        </Link>
        <Link
          href="/projects"
          className="inline-flex w-fit items-center justify-center rounded-full border border-border px-6 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
        >
          Browse projects
        </Link>
      </div>
    </section>
  );
}
