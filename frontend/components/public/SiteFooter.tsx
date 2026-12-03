import Link from "next/link";
import { ApiConnectionIndicator } from "@/components/public/ApiConnectionIndicator";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          Project Universe — an independent archive of software projects, experiments,
          and unfinished ideas.{" "}
          <Link
            href="/console/login"
            className="text-muted/40 transition-colors hover:text-muted"
            tabIndex={-1}
            aria-label="Console"
          >
            console
          </Link>
        </p>
        <ApiConnectionIndicator />
      </div>
    </footer>
  );
}
