import Link from "next/link";
import { KIND_LABELS, excerpt, formatDate } from "@/lib/entries";
import type { Entry } from "@/lib/types";

export default function EntryCard({ entry }: { entry: Entry }) {
  const date = formatDate(entry.published_at ?? entry.created_at);

  return (
    <Link
      href={`/entry/?id=${entry.id}`}
      className="group flex h-full flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:border-accent/60"
    >
      <div className="mb-4 flex items-center justify-between gap-3 text-xs">
        <span className="rounded-full border border-accent/30 px-2.5 py-1 text-accent">
          {KIND_LABELS[entry.kind] ?? "Entry"}
        </span>
        <span className="text-muted">{date}</span>
      </div>

      <h3 className="text-lg font-semibold text-ink group-hover:text-accent">
        {entry.title}
      </h3>

      {entry.content && (
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {excerpt(entry.content)}
        </p>
      )}

      <span className="mt-5 text-sm text-accent">Read &rarr;</span>
    </Link>
  );
}
