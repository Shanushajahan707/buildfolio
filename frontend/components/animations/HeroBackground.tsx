"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { DeferredMount, shouldSkipHeavyEffects } from "./DeferredMount";

const UniverseScene = dynamic(() => import("./UniverseScene"), {
  ssr: false,
  loading: () => null,
});

export default function HeroBackground() {
  const [skip] = useState(() => shouldSkipHeavyEffects());
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(45,212,191,0.18),transparent_35%),radial-gradient(circle_at_80%_75%,rgba(167,243,208,0.12),transparent_32%),linear-gradient(180deg,#0b0f0e_0%,#101613_55%,#0b0f0e_100%)]" />
      <DeferredMount skip={skip}>
        <UniverseScene />
      </DeferredMount>
    </div>
  );
}
