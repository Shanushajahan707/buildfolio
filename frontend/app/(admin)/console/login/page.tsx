import type { Metadata } from "next";
import { AdminBackground } from "@/components/admin/AdminBackground";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="relative grid min-h-screen place-items-center px-5">
      <AdminBackground />
      <LoginForm />
    </div>
  );
}
