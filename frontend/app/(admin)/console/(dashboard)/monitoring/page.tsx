import type { Metadata } from "next";
import { MonitoringDashboard } from "@/components/admin/monitoring/MonitoringDashboard";

export const metadata: Metadata = {
  title: "Monitoring",
};

export const instant = false;

export default function MonitoringPage() {
  return <MonitoringDashboard />;
}
