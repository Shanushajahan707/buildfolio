"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { ApiError, changePassword } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 pr-10 text-foreground outline-none transition-colors focus:border-accent";

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted">
      {label}
      <span className="relative block">
        <input
          type={visible ? "text" : "password"}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted transition-colors hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );
}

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
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={setCurrentPassword}
        />
        <PasswordField
          label="New password (min 12 characters)"
          autoComplete="new-password"
          minLength={12}
          value={newPassword}
          onChange={setNewPassword}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          minLength={12}
          value={confirmPassword}
          onChange={setConfirmPassword}
        />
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
