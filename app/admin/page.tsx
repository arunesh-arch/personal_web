"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KIND_LABELS, formatDate } from "@/lib/entries";
import { supabase } from "@/lib/supabase";
import { useAdminGuard } from "@/lib/use-admin-guard";
import type { Entry } from "@/lib/types";

const ENTRY_COLUMNS =
  "id, title, content, kind, status, created_at, updated_at, published_at";

function Stat({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-6">
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-3 text-3xl font-bold text-ink">{value}</p>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const guard = useAdminGuard();

  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Fetch only after the administrator check has passed.
  useEffect(() => {
    if (guard !== "allowed") return;

    let cancelled = false;

    (async () => {
      try {
        const { data, error: listError } = await supabase
          .from("entries")
          .select(ENTRY_COLUMNS)
          .order("created_at", { ascending: false });

        if (cancelled) return;

        if (listError) {
          setError(listError.message);
        } else {
          setEntries((data ?? []) as Entry[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load dashboard."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [guard]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login/");
  }

  async function toggleStatus(entry: Entry) {
    const nextStatus = entry.status === "published" ? "draft" : "published";
    const now = new Date().toISOString();

    setBusyId(entry.id);
    setError("");

    const { error: updateError } = await supabase
      .from("entries")
      .update({
        status: nextStatus,
        published_at: nextStatus === "published" ? now : null,
        updated_at: now,
      })
      .eq("id", entry.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setEntries((current) =>
        current.map((item) =>
          item.id === entry.id
            ? {
                ...item,
                status: nextStatus,
                published_at: nextStatus === "published" ? now : null,
                updated_at: now,
              }
            : item
        )
      );
    }

    setBusyId(null);
  }

  async function deleteEntry(entry: Entry) {
    const confirmed = window.confirm(
      `Delete "${entry.title}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setBusyId(entry.id);
    setError("");

    const { error: deleteError } = await supabase
      .from("entries")
      .delete()
      .eq("id", entry.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setEntries((current) => current.filter((item) => item.id !== entry.id));
    }

    setBusyId(null);
  }

  if (guard === "checking" || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">Verifying administrator access...</p>
      </main>
    );
  }

  const published = entries.filter((entry) => entry.status === "published").length;
  const drafts = entries.filter((entry) => entry.status === "draft").length;

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" className="font-semibold">
            <span className="text-accent">&gt;_</span> PERSONAL SPACE
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <Link href="/" className="text-muted hover:text-accent">
              View site
            </Link>
            <button
              type="button"
              onClick={logout}
              className="text-muted hover:text-accent"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-xs tracking-widest text-accent">
              PRIVATE ADMINISTRATION
            </p>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="mt-2 text-sm text-muted">
              Create, publish, edit and delete everything on your website.
            </p>
          </div>

          <Link
            href="/admin/new/"
            className="rounded-lg bg-accent px-5 py-3 font-bold text-canvas"
          >
            + New Entry
          </Link>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat title="Total entries" value={entries.length} />
          <Stat title="Published" value={published} />
          <Stat title="Drafts" value={drafts} />
        </div>

        {error && (
          <p className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="overflow-hidden rounded-xl border border-line">
          <div className="border-b border-line p-5">
            <h2 className="font-semibold">All entries</h2>
          </div>

          {entries.length === 0 ? (
            <div className="p-10 text-center text-muted">
              <p>No entries yet.</p>
              <p className="mt-2 text-sm">
                Create your first entry to get started.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {entries.map((entry) => {
                const busy = busyId === entry.id;
                return (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-ink">{entry.title}</h3>
                        <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">
                          {KIND_LABELS[entry.kind] ?? "Entry"}
                        </span>
                        <span
                          className={
                            entry.status === "published"
                              ? "text-xs text-accent"
                              : "text-xs text-amber-400"
                          }
                        >
                          {entry.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        Created {formatDate(entry.created_at)}
                        {entry.updated_at
                          ? ` - updated ${formatDate(entry.updated_at)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Link
                        href={`/entry/?id=${entry.id}`}
                        className="rounded-md border border-line px-3 py-2 text-muted hover:text-ink"
                      >
                        View
                      </Link>
                      <Link
                        href={`/admin/edit/?id=${entry.id}`}
                        className="rounded-md border border-line px-3 py-2 text-muted hover:text-ink"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => toggleStatus(entry)}
                        className="rounded-md border border-line px-3 py-2 text-muted hover:text-ink disabled:opacity-50"
                      >
                        {entry.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => deleteEntry(entry)}
                        className="rounded-md border border-red-500/40 px-3 py-2 text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        {busy ? "Working..." : "Delete"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="mt-6 text-xs text-muted">
          Attachments are managed from each entry&rsquo;s edit page.
        </p>
      </section>
    </main>
  );
}
