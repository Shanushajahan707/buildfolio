import type { Metadata } from "next";
import { SeoDashboard } from "@/components/admin/seo/SeoDashboard";

export const metadata: Metadata = {
  title: "SEO",
  robots: { index: false, follow: false },
};

export const instant = false;

export default function SeoPage() {
  return <SeoDashboard />;
}
