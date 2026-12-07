import type { Metadata } from "next";
import ProjectMonitoringClient from "./monitoring-client";

export const metadata: Metadata = {
  title: "Project monitoring",
};

export const instant = false;

export default function ProjectMonitoringPage() {
  return <ProjectMonitoringClient />;
}
