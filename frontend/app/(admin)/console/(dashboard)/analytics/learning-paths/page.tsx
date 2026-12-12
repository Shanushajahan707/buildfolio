import type { Metadata } from "next";
import { LearningPathAnalyticsDashboard } from "@/components/admin/analytics/learning-paths/LearningPathAnalyticsDashboard";

export const metadata: Metadata = {
  title: "Learning Path Analytics",
};

export const instant = false;

export default function LearningPathAnalyticsPage() {
  return <LearningPathAnalyticsDashboard />;
}
