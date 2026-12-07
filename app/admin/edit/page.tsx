"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { formatBytes } from "@/lib/entries";
import { ATTACHMENT_BUCKET, supabase } from "@/lib/supabase";
import { useAdminGuard } from "@/lib/use-admin-guard";
import type { Attachment, Entry, EntryKind } from "@/lib/types";

const KINDS: { value: EntryKind; label: string }[] = [
  { value: "project", label: "Project" },
  { value: "thought", label: "Thought" },
  { value: "puzzle", label: "Puzzle" },
];

const ENTRY_COLUMNS =
  "id, title, content, kind, status, created_at, updated_at, published_at";

const ATTACHMENT_COLUMNS =
  "id, entry_id, file_name, file_path, mime_type, file_size, created_at";

function safeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function EditEntry() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const guard = useAdminGuard();

  const [entry, setEntry] = useState<Entry | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EntryKind>("project");
  const [content, setContent] = useState("");

  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (guard !== "allowed") return;

    if (!id) return;

    let cancelled = false;

    (async () => {
      try {
        const { data, error: loadError } = await supabase
          .from("entries")
          .select(ENTRY_COLUMNS)
          .eq("id", id)
          .maybeSingle();

        if (cancelled) return;

        if (loadError) {
          setError(loadError.message);
          return;
        }
        if (!data) {
          setError("Entry not found.");
          return;
        }

        const loaded = data as Entry;
        setEntry(loaded);
        setTitle(loaded.title);
        setKind(loaded.kind);
        setContent(loaded.content ?? "");

        const { data: attachmentRows, error: attachmentError } = await supabase
          .from("attachments")
          .select(ATTACHMENT_COLUMNS)
          .eq("entry_id", id)
          .order("created_at", { ascending: true });

        if (cancelled) return;
        if (attachmentError) {
          setError(attachmentError.message);
        } else {
          setFiles((attachmentRows ?? []) as Attachment[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load the entry.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [guard, id]);

  async function save(status: "draft" | "published") {
    if (!entry) return;
    if (!title.trim()) {
      setError("A title is required.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const now = new Date().toISOString();
    const publishedAt =
      status === "published" ? entry.published_at ?? now : null;

    const { error: updateError } = await supabase
      .from("entries")
      .update({
        title: title.trim(),
        kind,
        content: content.trim() || null,
        status,
        published_at: publishedAt,
        updated_at: now,
      })
      .eq("id", entry.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setEntry({ ...entry, title: title.trim(), kind, content, status, published_at: publishedAt, updated_at: now });
      setNotice(status === "published" ? "Published." : "Saved as draft.");
    }

    setSaving(false);
  }

  async function removeEntry() {
    if (!entry) return;
    if (!window.confirm(`Delete "${entry.title}"? This cannot be undone.`)) return;

    setSaving(true);
    setError("");

    // Remove stored files first so the private bucket does not keep orphans.
    if (files.length > 0) {
      await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .remove(files.map((file) => file.file_path));
    }

    const { error: deleteError } = await supabase
      .from("entries")
      .delete()
      .eq("id", entry.id);

    if (deleteError) {
      setError(deleteError.message);
      setSaving(false);
      return;
    }

    router.push("/admin/");
  }

  async function uploadFiles(selected: FileList | null) {
    if (!entry || !selected || selected.length === 0) return;

    setUploading(true);
    setError("");
    setNotice("");

    for (const file of Array.from(selected)) {
      const path = `${entry.id}/${safeFileName(file.name)}`;

      const { error: uploadError } = await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .upload(path, file, { upsert: true });

      if (uploadError) {
        setError(`${file.name}: ${uploadError.message}`);
        continue;
      }

      const { data, error: rowError } = await supabase
        .from("attachments")
        .insert({
          entry_id: entry.id,
          file_name: file.name,
          file_path: path,
          mime_type: file.type || null,
          file_size: file.size,
        })
        .select(ATTACHMENT_COLUMNS)
        .single();

      if (rowError) {
        setError(`${file.name}: ${rowError.message}`);
      } else if (data) {
        setFiles((current) => [...current, data as Attachment]);
      }
    }

    setUploading(false);
  }

  async function removeFile(file: Attachment) {
    if (!window.confirm(`Delete ${file.file_name}?`)) return;

    setError("");
    await supabase.storage.from(ATTACHMENT_BUCKET).remove([file.file_path]);

    const { error: rowError } = await supabase
      .from("attachments")
      .delete()
      .eq("id", file.id);

    if (rowError) {
      setError(rowError.message);
    } else {
      setFiles((current) => current.filter((item) => item.id !== file.id));
    }
  }

  if (guard === "checking" || (id && loading)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">Loading entry...</p>
      </main>
    );
  }

  if (!entry) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
        <div className="text-center">
          <p className="text-sm text-red-300">
            {error || (id ? "Entry not found." : "No entry id in the URL.")}
          </p>
          <Link href="/admin/" className="mt-4 inline-block text-sm text-accent">
            Back to dashboard
          </Link>
        </div>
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
          <span className="text-sm text-muted">{entry.status}</span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-2xl font-bold">Edit entry</h1>

        <div className="mt-8 space-y-6">
          <div>
            <label htmlFor="title" className="mb-2 block text-sm text-muted">
              Title
            </label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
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
          </div>

          <div>
            <label htmlFor="content" className="mb-2 block text-sm text-muted">
              Content
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={16}
              className="w-full rounded-lg border border-line bg-surface px-4 py-3 font-mono text-sm text-ink outline-none focus:border-accent"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </p>
          )}

          {notice && (
            <p className="rounded-lg border border-accent/30 bg-accent/10 p-4 text-sm text-accent">
              {notice}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => save("draft")}
              disabled={saving}
              className="rounded-lg border border-line px-5 py-3 font-semibold text-ink hover:border-accent/60 disabled:opacity-50"
            >
              Save as draft
            </button>
            <button
              type="button"
              onClick={() => save("published")}
              disabled={saving}
              className="rounded-lg bg-accent px-5 py-3 font-semibold text-canvas disabled:opacity-50"
            >
              {entry.status === "published" ? "Update published entry" : "Publish"}
            </button>
            <button
              type="button"
              onClick={removeEntry}
              disabled={saving}
              className="rounded-lg border border-red-500/40 px-5 py-3 font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
            >
              Delete
            </button>
          </div>

          <div className="rounded-xl border border-line p-6">
            <h2 className="font-semibold">Attachments</h2>
            <p className="mt-1 text-xs text-muted">
              Files are stored privately in the {ATTACHMENT_BUCKET} bucket and only
              visitors of published entries can open them.
            </p>

            <input
              type="file"
              multiple
              onChange={(event) => uploadFiles(event.target.files)}
              disabled={uploading}
              className="mt-4 block w-full text-sm text-muted"
            />
            {uploading && <p className="mt-2 text-xs text-muted">Uploading...</p>}

            {files.length > 0 && (
              <ul className="mt-5 space-y-2">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 text-sm"
                  >
                    <span className="min-w-0 break-all">{file.file_name}</span>
                    <span className="flex items-center gap-3 text-xs text-muted">
                      {formatBytes(file.file_size)}
                      <button
                        type="button"
                        onClick={() => removeFile(file)}
                        className="text-red-300 hover:underline"
                      >
                        Remove
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default function EditEntryPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-canvas">
          <p className="text-sm text-muted">Loading...</p>
        </main>
      }
    >
      <EditEntry />
    </Suspense>
  );
}
