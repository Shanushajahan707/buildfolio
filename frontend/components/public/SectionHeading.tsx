import { Reveal } from "@/components/animations/Reveal";

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <Reveal className="max-w-3xl">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-4xl leading-tight text-foreground sm:text-5xl">
        {title}
      </h2>
      <p className="mt-5 text-base leading-7 text-muted">{description}</p>
    </Reveal>
  );
}
