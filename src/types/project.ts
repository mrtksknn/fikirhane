/**
 * Sprint ve görev durumu (supabase_project_detail.sql + supabase_tasks.sql).
 * Görevin tam tipi: team.ts → TeamTask. Proje: projectPage.ts → ProjectInfo, team.ts → MyProject.
 */

export interface ProjectSprint {
  id: string;
  project_id: string;
  name: string;
  goal: string;
  /** YYYY-MM-DD */
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

export type TaskStatus = "Yapılacak" | "Devam ediyor" | "İncelemede" | "Tamamlandı";

export const TASK_STATUSES: TaskStatus[] = ["Yapılacak", "Devam ediyor", "İncelemede", "Tamamlandı"];
