import type { ProjectStage } from "./team";

/** Proje detay sayfasının okuduğu proje satırı (RLS: sahip, üye ya da herkese açık) */
export interface ProjectInfo {
  id: string;
  user_id: string;
  title: string;
  description: string;
  tags: string[];
  stage: ProjectStage;
  is_private: boolean;
  archived_at: string | null;
  success_metric: string;
  first_goal: string;
  /** YYYY-MM-DD */
  target_release: string | null;
  repo_url: string;
  created_at: string;
  updated_at: string;
}

/** Sahibin düzenleyebildiği alanlar */
export type ProjectInfoUpdate = Partial<
  Pick<
    ProjectInfo,
    "title" | "description" | "tags" | "stage" | "is_private" | "success_metric" | "first_goal" | "target_release" | "repo_url"
  >
>;

/** get_project_social */
export interface ProjectSocial {
  owner_name: string;
  owner_avatar: string | null;
  support_count: number;
  has_supported: boolean;
}

/** project_comments satırı (yazar adı yazıldığı anda sunucuda kopyalanır) */
export interface ProjectComment {
  id: string;
  user_id: string | null;
  author_name: string;
  author_avatar: string | null;
  body: string;
  created_at: string;
}

export const PROJECT_PAGE_RULES = {
  commentMax: 2000,
  briefFieldMax: 300,
} as const;
