"use client";

import { useState, type FormEvent } from "react";
import { ApiError, changePassword } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";

export default function SecurityPage() {
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  async function runPasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success(
        "Password updated. All sessions were signed out — sign in again with the new password.",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Password change failed.");
    } finally {
      setPasswordBusy(false);
    }
  }

  return (
    <section aria-labelledby="security-heading">
      <h1 id="security-heading" className="font-display text-3xl text-foreground">
        Security
      </h1>
      <p className="mt-1 text-sm text-muted">
        Change the administrator password. All existing sessions are revoked on success.
      </p>
      <form
        onSubmit={(event) => void runPasswordChange(event)}
        className="mt-6 grid max-w-md gap-4 rounded-xl border border-border bg-surface p-5"
      >
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          Current password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-foreground outline-none transition-colors focus:border-accent"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          New password (min 12 characters)
          <input
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-foreground outline-none transition-colors focus:border-accent"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          Confirm new password
          <input
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-foreground outline-none transition-colors focus:border-accent"
          />
        </label>
        <button
          type="submit"
          disabled={passwordBusy}
          className="w-fit rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {passwordBusy ? "Updating…" : "Change password"}
        </button>
      </form>
    </section>
  );
}
