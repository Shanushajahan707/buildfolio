import type { Metadata } from "next";
import { DiscoveryAnalyticsDashboard } from "@/components/admin/analytics/DiscoveryAnalyticsDashboard";

export const metadata: Metadata = {
  title: "Discovery analytics",
};

export const instant = false;

export default function DiscoveryAnalyticsPage() {
  return <DiscoveryAnalyticsDashboard />;
}
