"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import SiteNav from "@/components/site-nav";
import SiteFooter from "@/components/site-footer";
import {
  KIND_LABELS,
  fetchAttachments,
  fetchPublishedEntry,
  formatBytes,
  formatDate,
} from "@/lib/entries";
import { ATTACHMENT_BUCKET, supabase } from "@/lib/supabase";
import type { Attachment, Entry } from "@/lib/types";

type SignedFile = Attachment & { url: string | null };

function EntryContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const [entry, setEntry] = useState<Entry | null>(null);
  const [files, setFiles] = useState<SignedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    (async () => {
      try {
        const found = await fetchPublishedEntry(id);
        if (cancelled) return;

        if (!found) {
          setError("This entry does not exist or is not published.");
          return;
        }
        setEntry(found);

        const list = await fetchAttachments(found.id);
        if (cancelled) return;

        const withUrls = await Promise.all(
          list.map(async (file) => {
            const { data } = await supabase.storage
              .from(ATTACHMENT_BUCKET)
              .createSignedUrl(file.file_path, 60 * 60);
            return { ...file, url: data?.signedUrl ?? null };
          })
        );

        if (!cancelled) setFiles(withUrls);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load this entry.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <>
      <SiteNav />

      <main className="mx-auto max-w-3xl px-5 py-14 sm:py-20">
        <Link href="/explore/" className="text-sm text-accent hover:underline">
          &larr; Back to Explore
        </Link>

        {!id && (
          <p className="mt-8 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            No entry specified. Open one from the Explore page.
          </p>
        )}

        {id && loading && <p className="mt-8 text-sm text-muted">Loading...</p>}

        {id && !loading && error && (
          <p className="mt-8 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </p>
        )}

        {id && !loading && entry && (
          <article className="mt-8">
            <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-full border border-accent/30 px-2.5 py-1 text-accent">
                {KIND_LABELS[entry.kind] ?? "Entry"}
              </span>
              <span className="text-muted">
                {formatDate(entry.published_at ?? entry.created_at)}
              </span>
            </div>

            <h1 className="text-3xl font-bold leading-tight text-ink sm:text-4xl">
              {entry.title}
            </h1>

            {entry.content && (
              <div className="mt-8 space-y-4 text-base leading-relaxed text-muted">
                {entry.content.split(/\n{2,}/).map((block, index) => (
                  <p key={index} className="whitespace-pre-wrap">
                    {block}
                  </p>
                ))}
              </div>
            )}

            {files.length > 0 && (
              <section className="mt-12">
                <h2 className="mb-4 text-sm font-semibold tracking-wide text-ink">
                  ATTACHMENTS
                </h2>
                <ul className="space-y-2">
                  {files.map((file) => (
                    <li
                      key={file.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm"
                    >
                      <span className="text-ink">{file.file_name}</span>
                      <span className="flex items-center gap-3 text-xs text-muted">
                        {formatBytes(file.file_size)}
                        {file.url ? (
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-accent hover:underline"
                          >
                            Open
                          </a>
                        ) : (
                          <span>Unavailable</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted">
                  Links are private signed URLs that expire after one hour.
                </p>
              </section>
            )}
          </article>
        )}
      </main>

      <SiteFooter />
    </>
  );
}

export default function EntryPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-5 py-20 text-sm text-muted">
          Loading...
        </main>
      }
    >
      <EntryContent />
    </Suspense>
  );
}
