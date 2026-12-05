import type { Metadata } from "next";
import { AnalyticsDashboard } from "@/components/admin/analytics/AnalyticsDashboard";

export const metadata: Metadata = {
  title: "Analytics",
};

export const instant = false;

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
