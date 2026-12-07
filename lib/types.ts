export type EntryKind = "project" | "thought" | "puzzle";

export type EntryStatus = "draft" | "published";

export type Entry = {
  id: string;
  title: string;
  content: string | null;
  kind: EntryKind;
  status: EntryStatus;
  created_at: string;
  updated_at: string | null;
  published_at: string | null;
};

export type Attachment = {
  id: string;
  entry_id: string;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  file_size: number | null;
  created_at: string;
};

export type EntryWithAttachments = Entry & {
  attachments: Attachment[];
};
