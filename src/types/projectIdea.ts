/**
 * Proje içi fikirler — supabase_ideas.sql
 * (Eski "Fikirlerim" tipleri database.ts içinde; Adım 15'te kalkar.)
 */

export type ProjectIdeaStatus = "open" | "accepted" | "rejected";

export const IDEA_STATUS_LABELS: Record<ProjectIdeaStatus, string> = {
  open: "Açık",
  accepted: "Kabul edildi",
  rejected: "Reddedildi",
};

/** Kurallar — SQL ile aynı kalmalı */
export const IDEA_RULES = {
  titleMax: 120,
  descriptionMax: 2000,
  noteMax: 500,
  commentMax: 1000,
} as const;

/** get_project_ideas */
export interface ProjectIdea {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: ProjectIdeaStatus;
  decision_note: string;
  decided_at: string | null;
  decided_by_name: string | null;
  /** Hesap silindiyse null */
  author_id: string | null;
  author_username: string | null;
  author_name: string | null;
  author_avatar: string | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  created_at: string;
  updated_at: string;
}

/** get_idea_comments */
export interface IdeaCommentRow {
  id: string;
  idea_id: string;
  user_id: string | null;
  author_username: string | null;
  author_name: string | null;
  author_avatar: string | null;
  body: string;
  created_at: string;
}

/** get_my_ideas — Panom */
export interface MyIdea {
  id: string;
  project_id: string;
  project_title: string;
  title: string;
  status: ProjectIdeaStatus;
  decision_note: string;
  decided_at: string | null;
  like_count: number;
  comment_count: number;
  created_at: string;
}
