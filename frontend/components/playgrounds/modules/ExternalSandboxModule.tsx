"use client";

import type {
  PlaygroundExternalSandboxConfig,
  PublicPlaygroundModule,
} from "@/types/playground";
import { DemoBadge, modulePanelCls } from "./shared";

const IFRAME_SANDBOX =
  "allow-scripts allow-popups allow-forms allow-modals";

export function ExternalSandboxModule({
  module,
}: {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
}) {
  const config = module.config as PlaygroundExternalSandboxConfig;
  const height = config.height ?? 480;

  return (
    <div className={modulePanelCls}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-medium text-foreground">
            {config.title}
          </h4>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            {config.provider} sandbox
          </p>
        </div>
        <DemoBadge />
      </div>
      <p className="mt-3 text-sm leading-6 text-muted">
        This interactive demo is hosted in an isolated sandbox provided by{" "}
        {config.provider}. It runs third-party code in a restricted frame and
        cannot access this site or your data.
      </p>
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-background">
        <iframe
          src={config.embedUrl}
          title={config.title}
          sandbox={IFRAME_SANDBOX}
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
          allowFullScreen={config.allowFullscreen === true}
          className="block w-full border-0"
          style={{ height }}
        />
      </div>
      <p className="mt-2 text-xs text-muted">
        Sandboxed content is provided by {config.provider}. If the demo does
        not load, the sandbox provider may be unavailable.
      </p>
    </div>
  );
}
