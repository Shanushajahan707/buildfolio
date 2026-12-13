"use client";

import { useEffect } from "react";
import { recordRecentProject } from "@/lib/discovery/recent";

/** Records a project visit in short-lived session storage for discovery context. */
export function RecentProjectTracker({ slug }: { slug: string }) {
  useEffect(() => {
    recordRecentProject(slug);
  }, [slug]);
  return null;
}
