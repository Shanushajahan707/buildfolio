import type { Metadata } from "next";
import { TourAnalyticsDashboard } from "@/components/admin/analytics/tours/TourAnalyticsDashboard";

export const metadata: Metadata = {
  title: "Tour Analytics",
};

export const instant = false;

export default function TourAnalyticsPage() {
  return <TourAnalyticsDashboard />;
}
