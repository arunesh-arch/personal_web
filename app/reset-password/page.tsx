"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Status = "checking" | "ready" | "expired";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [status, setStatus] = useState<Status>("checking");
  const [detail, setDetail] = useState("");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // Recovery links arrive in two shapes. Handle both.
        // 1. Implicit:  /reset-password/#access_token=...&type=recovery
        //    supabase-js reads this itself because detectSessionInUrl is on.
        const hash = new URLSearchParams(
          window.location.hash.replace(/^#/, "")
        );
        const hashError = hash.get("error_description") ?? hash.get("error");
        if (hashError) {
          if (!cancelled) {
            setDetail(decodeURIComponent(hashError.replace(/\+/g, " ")));
            setStatus("expired");
          }
          return;
        }

        // 2. PKCE:  /reset-password/?code=...
        const code = new URLSearchParams(window.location.search).get("code");
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        }

        const { data, error: sessionError } = await supabase.auth.getSession();
        if (cancelled) return;

        if (sessionError) {
          setDetail(sessionError.message);
          setStatus("expired");
        } else if (data.session) {
          setStatus("ready");
        } else {
          setStatus("expired");
        }
      } catch (err) {
        if (!cancelled) {
          setDetail(err instanceof Error ? err.message : "");
          setStatus("expired");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => router.replace("/login/"), 3000);
    return () => window.clearTimeout(timer);
  }, [done, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setSaving(true);
    setError("");

    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    // The recovery session is a real session; end it so the new password is
    // used on the next sign-in.
    await supabase.auth.signOut();
    setDone(true);
    setSaving(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-md">
        <Link href="/" className="font-semibold text-ink">
          <span className="text-accent">&gt;_</span> PERSONAL SPACE
        </Link>

        <h1 className="mt-8 text-2xl font-bold text-ink">Choose a new password</h1>

        {status === "checking" && (
          <p className="mt-6 text-sm text-muted">Checking your recovery link...</p>
        )}

        {status === "expired" && (
          <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm">
            <p className="font-semibold text-red-300">
              This recovery link is not valid.
            </p>
            <p className="mt-2 text-muted">
              It has expired, or it was already used. Recovery links can only be
              opened once.
            </p>
            {detail && <p className="mt-2 break-words text-xs text-muted">{detail}</p>}
            <Link
              href="/forgot-password/"
              className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 font-semibold text-canvas"
            >
              Request a new link
            </Link>
          </div>
        )}

        {status === "ready" && !done && (
          <form onSubmit={submit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="password" className="mb-2 block text-sm text-muted">
                New password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent"
              />
            </div>

            <div>
              <label htmlFor="confirm" className="mb-2 block text-sm text-muted">
                Confirm new password
              </label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-accent px-5 py-3 font-semibold text-canvas disabled:opacity-50"
            >
              {saving ? "Saving..." : "Update password"}
            </button>

            <p className="text-xs text-muted">Minimum 8 characters.</p>
          </form>
        )}

        {done && (
          <div className="mt-6 rounded-xl border border-accent/30 bg-accent/10 p-5 text-sm">
            <p className="font-semibold text-accent">Password updated.</p>
            <p className="mt-2 text-muted">
              You have been signed out. Taking you to the sign-in page...
            </p>
            <Link
              href="/login/"
              className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 font-semibold text-canvas"
            >
              Go to sign in
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
