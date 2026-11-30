import type { TaskStatus } from "./project";

/**
 * Proje çekirdeği: aşama, üyelik, katılma isteği — supabase_project_core.sql
 */

export type ProjectStage = "planlama" | "aktif" | "tamam" | "askida";

export const PROJECT_STAGES: ProjectStage[] = ["planlama", "aktif", "tamam", "askida"];

export const STAGE_LABELS: Record<ProjectStage, string> = {
  planlama: "Planlama",
  aktif: "Aktif",
  tamam: "Tamamlandı",
  askida: "Askıda",
};

export type ProjectRole = "owner" | "member";

export const ROLE_LABELS: Record<ProjectRole, string> = {
  owner: "Sahip",
  member: "Üye",
};

/** Kurallar — SQL ile aynı kalmalı */
export const TEAM_RULES = {
  maxMembers: 20,
  joinMessageMax: 300,
  memberTitleMax: 40,
  rejectCooldownDays: 7,
} as const;

/** Proje alanları kuralları — SQL kısıtlarıyla aynı kalmalı */
export const PROJECT_RULES = {
  titleMax: 120,
  descriptionMax: 4000,
  tagsMax: 10,
  tagMax: 30,
} as const;

/** Yeni proje */
export interface NewProjectInput {
  title: string;
  description: string;
  tags: string[];
  stage: ProjectStage;
  is_private: boolean;
}

/** get_project_members — e-posta içermez */
export interface TeamMember {
  user_id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  role: ProjectRole;
  title: string;
  joined_at: string;
}

/** get_join_requests — sahibin gelen kutusu */
export interface JoinRequest {
  id: string;
  user_id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  message: string;
  created_at: string;
}

/** get_project_access — detay sayfasında "ben" */
export interface ProjectAccess {
  my_role: ProjectRole | null;
  request_id: string | null;
  can_request: boolean;
  retry_after: string | null;
  member_count: number;
  /** Yalnızca sahipte dolu */
  pending_count: number | null;
}

/* --------------------------------------------------------------------------
   Görevler — supabase_tasks.sql
   -------------------------------------------------------------------------- */

export type TaskPriority = "dusuk" | "orta" | "yuksek";

export const TASK_PRIORITIES: TaskPriority[] = ["yuksek", "orta", "dusuk"];

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  yuksek: "Yüksek",
  orta: "Orta",
  dusuk: "Düşük",
};

export const TASK_RULES = {
  titleMax: 200,
  descriptionMax: 2000,
  areaMax: 30,
} as const;

/** get_project_tasks — atanan kişinin profiliyle */
export interface TeamTask {
  id: string;
  project_id: string;
  sprint_id: string | null;
  number: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  area: string;
  /** YYYY-MM-DD */
  due_date: string | null;
  position: number;
  assignee_id: string | null;
  assignee_username: string | null;
  assignee_name: string | null;
  assignee_avatar: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/** Görev oluştururken / düzenlerken gönderilebilen alanlar */
export type TaskInput = Partial<
  Pick<TeamTask, "title" | "description" | "status" | "priority" | "area" | "due_date" | "assignee_id" | "sprint_id" | "position">
>;

/** Panom tablet ayrıntı paneli (taskService.getTaskDetail) */
export interface TaskDetail {
  id: string;
  description: string;
  area: string;
  sprint_name: string | null;
}

/** get_my_tasks — Panom */
export interface MyTask {
  id: string;
  project_id: string;
  project_title: string;
  number: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  area: string;
  due_date: string | null;
  updated_at: string;
}

/** get_user_public_projects — profil sayfası vitrini */
export interface ProfileProject {
  id: string;
  title: string;
  description: string;
  tags: string[];
  stage: ProjectStage;
  role: ProjectRole;
  member_count: number;
  updated_at: string;
}

/** get_my_projects — Projelerim / Panom */
export interface MyProject {
  id: string;
  title: string;
  description: string;
  tags: string[];
  stage: ProjectStage;
  is_private: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  my_role: ProjectRole;
  owner_id: string;
  owner_name: string;
  member_count: number;
  task_total: number;
  task_done: number;
  pending_count: number;
}
