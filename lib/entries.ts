import { supabase } from "./supabase";
import type { Attachment, Entry, EntryKind } from "./types";

export const KIND_LABELS: Record<EntryKind, string> = {
  project: "Project",
  thought: "Thought",
  puzzle: "Puzzle",
};

export const ENTRY_COLUMNS =
  "id, title, content, kind, status, created_at, updated_at, published_at";

export const ATTACHMENT_COLUMNS =
  "id, entry_id, file_name, file_path, mime_type, file_size, created_at";

export function isEntryKind(value: string | null | undefined): value is EntryKind {
  return value === "project" || value === "thought" || value === "puzzle";
}

/** Published entries only. RLS enforces the same rule on the server. */
export async function fetchPublishedEntries(kind?: EntryKind): Promise<Entry[]> {
  let query = supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false });

  if (kind) {
    query = query.eq("kind", kind);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Entry[];
}

export async function fetchPublishedEntry(id: string): Promise<Entry | null> {
  const { data, error } = await supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Entry) ?? null;
}

export async function fetchAttachments(entryId: string): Promise<Attachment[]> {
  const { data, error } = await supabase
    .from("attachments")
    .select(ATTACHMENT_COLUMNS)
    .eq("entry_id", entryId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Attachment[];
}

export function excerpt(text: string | null, max = 170): string {
  if (!text) return "";
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trimEnd()}...`;
}

export function formatDate(value: string | null): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
