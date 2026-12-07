"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // If an administrator session already exists, skip the form.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;

      if (!data.session) {
        setChecking(false);
        return;
      }

      const { data: admin } = await supabase.rpc("is_admin");
      if (cancelled) return;

      if (admin === true) {
        router.replace("/admin/");
        return;
      }

      // Signed in but not an administrator: drop the session.
      await supabase.auth.signOut();
      if (!cancelled) setChecking(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }

    setSubmitting(true);
    setError("");

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError("Invalid email or password.");
      setSubmitting(false);
      return;
    }

    const { data: admin, error: adminError } = await supabase.rpc("is_admin");

    if (adminError || admin !== true) {
      await supabase.auth.signOut();
      setError("This account is not an administrator.");
      setSubmitting(false);
      return;
    }

    router.replace("/admin/");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-md">
        <Link href="/" className="font-semibold text-ink">
          <span className="text-accent">&gt;_</span> PERSONAL SPACE
        </Link>

        <h1 className="mt-8 text-2xl font-bold text-ink">Administrator sign in</h1>
        <p className="mt-2 text-sm text-muted">
          This area is private. There is no public registration.
        </p>

        {checking ? (
          <p className="mt-8 text-sm text-muted">Checking your session...</p>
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

            <div>
              <label htmlFor="password" className="mb-2 block text-sm text-muted">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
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
              disabled={submitting}
              className="w-full rounded-lg bg-accent px-5 py-3 font-semibold text-canvas disabled:opacity-50"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-5 text-sm text-muted">
          <Link href="/forgot-password/" className="text-accent hover:underline">
            Forgot password?
          </Link>
          <Link href="/" className="hover:text-ink">
            Back to site
          </Link>
        </div>
      </div>
    </main>
  );
}
