import type { Metadata } from "next";
import { DiscoveryAdmin } from "@/components/admin/discovery/DiscoveryAdmin";

export const metadata: Metadata = {
  title: "Discovery",
};

export const instant = false;

export default function DiscoveryAdminPage() {
  return <DiscoveryAdmin />;
}
