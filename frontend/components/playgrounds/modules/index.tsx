"use client";

import type { PublicPlaygroundModule } from "@/types/playground";
import { ApiPlaygroundModule } from "./ApiPlaygroundModule";
import { DataVizModule } from "./DataVizModule";
import { EcommerceModule } from "./EcommerceModule";
import { ExternalSandboxModule } from "./ExternalSandboxModule";
import { GuidedDemoModule } from "./GuidedDemoModule";
import { InteractiveUiModule } from "./InteractiveUiModule";

interface ModuleViewProps {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
  onInteraction?: (category: string) => void;
  onCompleted?: () => void;
}

export function PlaygroundModuleView(props: ModuleViewProps) {
  const { module } = props;
  switch (module.type) {
    case "interactive-ui":
      return <InteractiveUiModule {...props} />;
    case "api-playground":
      return <ApiPlaygroundModule {...props} />;
    case "simulated-app":
      return <EcommerceModule {...props} />;
    case "data-visualization":
      return <DataVizModule {...props} />;
    case "guided-demo":
      return <GuidedDemoModule {...props} />;
    case "external-sandbox":
      return <ExternalSandboxModule {...props} />;
    default:
      return (
        <p className="rounded-2xl border border-border bg-surface/70 p-6 text-sm text-muted">
          This module type is not supported by this playground player.
        </p>
      );
  }
}
