"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "section";
};

export function Reveal({ children, className, as }: RevealProps) {
  const Tag = (as ?? "div") as ElementType;
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      element.style.opacity = "1";
      return;
    }

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    const animate = () => {
      void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
        ([gsapModule, scrollTriggerModule]) => {
          if (cancelled) {
            return;
          }
          const gsap = gsapModule.default;
          const { ScrollTrigger } = scrollTriggerModule;
          gsap.registerPlugin(ScrollTrigger);

          const tween = gsap.fromTo(
            element,
            { opacity: 0, y: 28 },
            {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: "power3.out",
              scrollTrigger: {
                trigger: element,
                start: "top 88%",
              },
            },
          );

          cleanup = () => {
            tween.scrollTrigger?.kill();
            tween.kill();
          };
        },
      );
    };

    // Defer the gsap chunk until the element nears the viewport so pages
    // with many reveals don't pull animation code into the critical path.
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer?.disconnect();
            animate();
          }
        },
        { rootMargin: "300px 0px" },
      );
      observer.observe(element);
    } else {
      animate();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal
      className={className}
      style={{ opacity: 0 }}
    >
      {children}
    </Tag>
  );
}
