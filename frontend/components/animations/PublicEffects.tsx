"use client";

import dynamic from "next/dynamic";

const SmoothScroll = dynamic(() => import("./SmoothScroll"), { ssr: false });

export function PublicEffects() {
  return <SmoothScroll />;
}
