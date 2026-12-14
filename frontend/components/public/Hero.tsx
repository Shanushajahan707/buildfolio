import HeroBackground from "@/components/animations/HeroBackground";
import { Reveal } from "@/components/animations/Reveal";

export function Hero() {
  return (
    <section
      id="top"
      className="relative isolate flex min-h-[92svh] items-center overflow-hidden px-5 pb-24 pt-32 sm:px-8"
    >
      <HeroBackground />

      <div className="relative mx-auto w-full max-w-6xl">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-primary">
            Independent project archive
          </p>
          <h1 className="mt-6 max-w-4xl font-display text-6xl leading-[0.95] text-foreground sm:text-7xl lg:text-8xl">
            Every project has a story.
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-8 text-muted sm:text-xl">
            Project Universe is a dedicated space for software projects — the ideas,
            systems, experiments, failures, and real-world usage behind them.
          </p>
        </Reveal>

        <Reveal className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center">
          <a
            href="#projects"
            className="inline-flex w-fit items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
          >
            Explore projects
          </a>
          <a
            href="#discovery"
            className="inline-flex w-fit items-center justify-center rounded-full border border-border px-6 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Search the archive
          </a>
          <a
            href="/world"
            className="inline-flex w-fit items-center justify-center rounded-full border border-primary/50 px-6 py-3 text-sm text-primary transition-colors hover:border-primary hover:text-accent"
          >
            Enter the 3D world
          </a>
        </Reveal>

        <Reveal className="mt-20 grid max-w-3xl gap-6 border-t border-border pt-8 text-sm text-muted sm:grid-cols-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
              Format
            </p>
            <p className="mt-2">Story-first project pages</p>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
              Scope
            </p>
            <p className="mt-2">Client, personal, experimental work</p>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
              Direction
            </p>
            <p className="mt-2">Charcoal, teal, and mint</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
