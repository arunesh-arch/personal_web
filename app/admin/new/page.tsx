"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAdminGuard } from "@/lib/use-admin-guard";
import type { EntryKind } from "@/lib/types";

const KINDS: { value: EntryKind; label: string }[] = [
  { value: "project", label: "Project" },
  { value: "thought", label: "Thought" },
  { value: "puzzle", label: "Puzzle" },
];

export default function NewEntryPage() {
  const router = useRouter();
  const guard = useAdminGuard();

  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EntryKind>("project");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState<"draft" | "published" | null>(null);
  const [error, setError] = useState("");

  async function save(status: "draft" | "published") {
    if (!title.trim()) {
      setError("A title is required.");
      return;
    }

    setSaving(status);
    setError("");

    const now = new Date().toISOString();

    const { data, error: insertError } = await supabase
      .from("entries")
      .insert({
        title: title.trim(),
        kind,
        content: content.trim() || null,
        status,
        published_at: status === "published" ? now : null,
        updated_at: now,
      })
      .select("id")
      .single();

    if (insertError || !data) {
      setError(insertError?.message ?? "Could not save the entry.");
      setSaving(null);
      return;
    }

    router.push(`/admin/edit/?id=${data.id}`);
  }

  if (guard === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">Verifying administrator access...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <Link href="/admin/" className="text-sm text-muted hover:text-accent">
            &larr; Dashboard
          </Link>
          <span className="text-sm text-muted">New entry</span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-2xl font-bold">Create an entry</h1>
        <p className="mt-2 text-sm text-muted">
          Save it as a draft to keep working, or publish it straight away.
        </p>

        <div className="mt-8 space-y-6">
          <div>
            <label htmlFor="title" className="mb-2 block text-sm text-muted">
              Title
            </label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What is this about?"
              className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent"
            />
          </div>

          <div>
            <label htmlFor="kind" className="mb-2 block text-sm text-muted">
              Section
            </label>
            <select
              id="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as EntryKind)}
              className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent"
            >
              {KINDS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-muted">
              Projects appear on Explore, thoughts in Thoughts, puzzles in Fun Lab.
            </p>
          </div>

          <div>
            <label htmlFor="content" className="mb-2 block text-sm text-muted">
              Content
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={14}
              placeholder="Write here. Leave a blank line between paragraphs."
              className="w-full rounded-lg border border-line bg-surface px-4 py-3 font-mono text-sm text-ink outline-none focus:border-accent"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => save("draft")}
              disabled={saving !== null}
              className="rounded-lg border border-line px-5 py-3 font-semibold text-ink hover:border-accent/60 disabled:opacity-50"
            >
              {saving === "draft" ? "Saving..." : "Save draft"}
            </button>
            <button
              type="button"
              onClick={() => save("published")}
              disabled={saving !== null}
              className="rounded-lg bg-accent px-5 py-3 font-semibold text-canvas disabled:opacity-50"
            >
              {saving === "published" ? "Publishing..." : "Publish"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
