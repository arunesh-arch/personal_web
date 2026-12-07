"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim()) {
      setError("Enter the email address of your administrator account.");
      return;
    }

    setSending(true);
    setError("");

    const { error: sendError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: `${window.location.origin}/reset-password/` }
    );

    if (sendError) {
      setError(sendError.message);
      setSending(false);
      return;
    }

    setSent(true);
    setSending(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-md">
        <Link href="/" className="font-semibold text-ink">
          <span className="text-accent">&gt;_</span> PERSONAL SPACE
        </Link>

        <h1 className="mt-8 text-2xl font-bold text-ink">Reset your password</h1>
        <p className="mt-2 text-sm text-muted">
          Enter the email address registered for the administrator account. We
          will send a recovery link to it.
        </p>

        {sent ? (
          <div className="mt-8 rounded-xl border border-accent/30 bg-accent/10 p-5 text-sm text-accent">
            <p className="font-semibold">Check your inbox.</p>
            <p className="mt-2 text-muted">
              If an account exists for {email.trim()}, a recovery link is on its
              way. The link opens the reset page and expires after a short time.
            </p>
            <p className="mt-3 text-muted">
              No email? Check spam, then wait an hour - Supabase limits its
              built-in mailer to two messages per hour.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm text-muted">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent"
                placeholder="you@example.com"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-lg bg-accent px-5 py-3 font-semibold text-canvas disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send recovery link"}
            </button>
          </form>
        )}

        <p className="mt-8 text-sm text-muted">
          <Link href="/login/" className="text-accent hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
