"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { DeferredMount, shouldSkipHeavyEffects } from "./DeferredMount";

const SmoothScroll = dynamic(() => import("./SmoothScroll"), { ssr: false });

export function PublicEffects() {
  const [skip] = useState(() => shouldSkipHeavyEffects());
  return (
    <DeferredMount skip={skip}>
      <SmoothScroll />
    </DeferredMount>
  );
}
