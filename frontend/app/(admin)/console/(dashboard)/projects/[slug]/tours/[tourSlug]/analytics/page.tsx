import type { Metadata } from "next";
import { TourDetailAnalytics } from "@/components/admin/analytics/tours/TourDetailAnalytics";

export const metadata: Metadata = {
  title: "Tour Analytics",
};

export const instant = false;

export default function TourAnalyticsDetailPage() {
  return <TourDetailAnalytics />;
}
