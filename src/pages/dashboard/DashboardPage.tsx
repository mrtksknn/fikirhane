import React, { useEffect, useState } from "react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/ui";
import { useAuth } from "@/context";
import { useMyProjects } from "@/hooks";
import { addDaysISO, todayLocalISO } from "@/lib/date";
import { projectIdeaService, taskService } from "@/services";
import type { MyIdea, MyTask } from "@/types";
import { MyIdeasCard, MyProjectsCard, MyTasksSection, PendingRequests } from "./sections";

/** Selamın altındaki tek cümle: bugün ne bekliyor */
function summary(tasks: MyTask[], pending: number): string {
  const today = todayLocalISO();
  const weekEnd = addDaysISO(today, 6);
  const overdue = tasks.filter((t) => t.due_date && t.due_date < today).length;
  const thisWeek = tasks.filter((t) => t.due_date && t.due_date >= today && t.due_date <= weekEnd).length;
  const parts: string[] = [];
  if (overdue) parts.push(`${overdue} gecikmiş görev`);
  if (thisWeek) parts.push(`bu hafta ${thisWeek} görev`);
  if (pending) parts.push(`${pending} katılma isteği`);
  return parts.length ? `Seni bekleyenler: ${parts.join(", ")}.` : "Bugün acil bir şey yok. Projelerine göz atabilir ya da yeni bir fikir paylaşabilirsin.";
}

/** Panom: bana atanan görevler (tarihe göre), bekleyen istekler, fikirlerim, projelerim */
export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { projects, isLoading: projectsLoading } = useMyProjects();
  const [tasks, setTasks] = useState<MyTask[]>([]);
  const [ideas, setIdeas] = useState<MyIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksFailed, setTasksFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([taskService.getMyTasks(false), projectIdeaService.getMyIdeas()]).then(([t, i]) => {
      if (cancelled) return;
      if (t.status === "fulfilled") setTasks(t.value);
      else setTasksFailed(true);
      if (i.status === "fulfilled") setIdeas(i.value);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = (user?.fullName ?? "").split(" ")[0];
  const pending = projects.filter((p) => p.my_role === "owner").reduce((n, p) => n + p.pending_count, 0);

  return (
    <PageContainer>
      <PageHeader
        title={firstName ? `Merhaba, ${firstName}` : "Panom"}
        description={loading || projectsLoading ? "Panon hazırlanıyor…" : summary(tasks, pending)}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MyTasksSection
            tasks={tasks}
            isLoading={loading}
            failed={tasksFailed}
            onCompleted={(id) => setTasks((list) => list.filter((t) => t.id !== id))}
          />
        </div>
        <div className="space-y-6">
          <PendingRequests projects={projects} />
          <MyIdeasCard ideas={ideas} isLoading={loading} />
          <MyProjectsCard projects={projects} isLoading={projectsLoading} />
        </div>
      </div>
    </PageContainer>
  );
};
