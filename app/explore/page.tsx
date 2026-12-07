"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import SiteNav from "@/components/site-nav";
import SiteFooter from "@/components/site-footer";
import EntryCard from "@/components/entry-card";
import { fetchPublishedEntries, isEntryKind } from "@/lib/entries";
import type { Entry, EntryKind } from "@/lib/types";

const FILTERS: { value: EntryKind | "all"; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "project", label: "Projects" },
  { value: "thought", label: "Thoughts" },
  { value: "puzzle", label: "Puzzles" },
];

function ExploreContent() {
  const searchParams = useSearchParams();
  const rawKind = searchParams.get("kind");
  const kind: EntryKind | "all" = isEntryKind(rawKind) ? rawKind : "all";

  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  // Which filter the rows in `entries` belong to. `null` means nothing has
  // loaded yet. Loading is derived from this instead of being set by the
  // effect, so no state is written during the render/effect handshake.
  const [loadedKind, setLoadedKind] = useState<string | null>(null);

  const loading = loadedKind !== kind;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await fetchPublishedEntries(kind === "all" ? undefined : kind);
        if (cancelled) return;
        setEntries(data);
        setError("");
      } catch (err) {
        if (cancelled) return;
        setEntries([]);
        setError(err instanceof Error ? err.message : "Could not load entries.");
      } finally {
        if (!cancelled) setLoadedKind(kind);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [kind]);

  return (
    <>
      <SiteNav />

      <main className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
        <p className="mb-2 text-xs tracking-[0.2em] text-accent">EXPLORE</p>
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">
          Everything I have published
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          Projects, technical notes and puzzles. Only published entries appear here.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const href =
              filter.value === "all"
                ? "/explore/"
                : `/explore/?kind=${filter.value}`;
            const active = kind === filter.value;
            return (
              <Link
                key={filter.value}
                href={href}
                className={
                  active
                    ? "rounded-full bg-accent px-4 py-2 text-sm font-semibold text-canvas"
                    : "rounded-full border border-line px-4 py-2 text-sm text-muted hover:border-accent/60 hover:text-ink"
                }
              >
                {filter.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-10">
          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-muted">Loading...</p>
          ) : entries.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-8 text-sm text-muted">
              Nothing published in this section yet.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-5 py-20 text-sm text-muted">
          Loading...
        </main>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
