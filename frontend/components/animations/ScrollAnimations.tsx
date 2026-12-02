"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function ScrollAnimations() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let context: gsap.Context | undefined;
    let cancelled = false;

    const init = () => {
      if (cancelled) {
        return;
      }
      const elements = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      if (elements.length === 0) {
        return;
      }
      context = gsap.context(() => {
        elements.forEach((element) => {
          gsap.from(element, {
            y: 28,
            opacity: 0,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          });
        });
      });
    };

    // Defer until the document finishes loading so GSAP never mutates DOM
    // nodes that React has not hydrated yet (prevents hydration mismatches).
    const onLoad = () => requestAnimationFrame(init);
    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
      context?.revert();
    };
  }, []);

  return null;
}
