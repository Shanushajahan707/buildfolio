import { Suspense, type ReactNode } from "react";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { WebVitals } from "@/components/analytics/WebVitals";
import { PublicEffects } from "@/components/animations/PublicEffects";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { ThemeStyle } from "@/components/public/ThemeStyle";
import { getActiveTheme } from "@/lib/public-api";
import { JsonLd } from "@/components/seo/JsonLd";
import { siteJsonLd } from "@/lib/seo";

async function ActiveThemeStyle() {
  const theme = await getActiveTheme();
  return <ThemeStyle theme={theme} />;
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <ActiveThemeStyle />
      </Suspense>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-background"
      >
        Skip to content
      </a>
      <PublicEffects />
      <JsonLd data={siteJsonLd()} />
      <Suspense fallback={null}>
        <AnalyticsTracker />
        <WebVitals />
      </Suspense>
      <Suspense fallback={null}>
        <SiteHeader />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <Suspense fallback={null}>
        <SiteFooter />
      </Suspense>
    </>
  );
}
