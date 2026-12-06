"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // Lenis caches the scrollable limit; streamed/lazy content (Suspense
    // sections, images, client islands) grows the page after init and can
    // leave the limit stale, which clamps downward scrolling. Re-sync whenever
    // the document size changes and after late-loading milestones.
    const resync = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };

    const observer = new ResizeObserver(resync);
    observer.observe(document.documentElement);
    observer.observe(document.body);

    const onWindowResize = () => resync();
    window.addEventListener("resize", onWindowResize);

    const onLoad = () => resync();
    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    // Content can keep streaming in after `load`; catch late growth too.
    const lateTimers = [400, 1500, 4000].map((ms) => window.setTimeout(resync, ms));

    return () => {
      window.clearTimeout(lateTimers[0]);
      window.clearTimeout(lateTimers[1]);
      window.clearTimeout(lateTimers[2]);
      window.removeEventListener("resize", onWindowResize);
      window.removeEventListener("load", onLoad);
      observer.disconnect();
      gsap.ticker.remove(raf);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return null;
}
