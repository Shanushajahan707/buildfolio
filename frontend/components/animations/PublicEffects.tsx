"use client";

import dynamic from "next/dynamic";

const ScrollAnimations = dynamic(() => import("./ScrollAnimations"), { ssr: false });
const SmoothScroll = dynamic(() => import("./SmoothScroll"), { ssr: false });

export function PublicEffects() {
  return (
    <>
      <SmoothScroll />
      <ScrollAnimations />
    </>
  );
}
