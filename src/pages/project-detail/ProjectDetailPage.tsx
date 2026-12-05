import React, { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FolderSearch } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Alert, Button, EmptyState, Skeleton, TabBar, tabIds, type TabItem } from "@/components/ui";
import { useAuth } from "@/context";
import { PHONE_QUERY, useMediaQuery } from "@/hooks";
import { IdeasTab } from "./ideas";
import { TasksTab } from "./tasks";
import { JoinRequestDialog, OverviewTab, ProjectHeader, SettingsTab, TeamTab } from "./sections";
import { cn } from "@/lib/utils";
import { useProjectPage } from "./useProjectPage";

type TabId = "overview" | "tasks" | "ideas" | "team" | "settings";
const TAB_PREFIX = "project";

/**
 * /projects/:projectId
 *   Ziyaretçi (public): Genel (+ beğeni, yorum) · Ekip (ad + rol) · katılma isteği
 *   Üye: + Görevler, Fikirler
 *   Sahip: + Ayarlar, ekip yönetimi, istekler
 * Sekme adreste tutulur (?tab=team): yenileme ve paylaşılan bağlantı aynı sekmeyi açar.
 */
export const ProjectDetailPage: React.FC = () => {
  const { projectId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state, reload, patch } = useProjectPage(projectId);
  const [params, setParams] = useSearchParams();
  const [joinOpen, setJoinOpen] = useState(false);
  const isPhone = useMediaQuery(PHONE_QUERY);

  if (state.kind === "loading") {
    return (
      <PageContainer>
        <div className="space-y-4" aria-busy="true" aria-label="Proje yükleniyor">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-11 w-full" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-64 lg:col-span-2" />
            <Skeleton className="h-40" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (state.kind === "missing") {
    return (
      <PageContainer>
        <EmptyState
          icon={FolderSearch}
          title="Proje bulunamadı"
          description="Proje silinmiş, özel ya da adres yanlış olabilir."
          action={
            <Button variant="outline" onClick={() => navigate("/projects")}>
              Projelerime dön
            </Button>
          }
        />
      </PageContainer>
    );
  }

  if (state.kind === "error") {
    return (
      <PageContainer>
        <Alert tone="error">
          {state.message}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">
            Tekrar dene
          </button>
        </Alert>
      </PageContainer>
    );
  }

  const { project, access, members, social, progress } = state;
  const isOwner = access.my_role === "owner";
  const isMember = Boolean(access.my_role);
  const owner = members.find((m) => m.role === "owner");

  const tabs: TabItem<TabId>[] = [
    { id: "overview", label: "Genel" },
    ...(isMember
      ? [
          { id: "tasks" as TabId, label: "Görevler", count: progress?.total },
          { id: "ideas" as TabId, label: "Fikirler" },
        ]
      : []),
    {
      id: "team",
      label: "Ekip",
      count: isOwner && access.pending_count ? access.pending_count : members.length,
    },
    ...(isOwner ? [{ id: "settings" as TabId, label: "Ayarlar" }] : []),
  ];
  const requested = params.get("tab") as TabId | null;
  const tab: TabId = tabs.some((t) => t.id === requested) ? (requested as TabId) : "overview";
  const setTab = (id: TabId) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id === "overview") next.delete("tab");
        else next.set("tab", id);
        return next;
      },
      { replace: true }
    );
  const ids = tabIds(TAB_PREFIX, tab);

  return (
    <PageContainer className="space-y-4 sm:space-y-6">
      {/* Başlık + sekmeler tek cam başlık yüzeyi (telefonda sekmeler ayrı, yapışkan şerit) */}
      <div className={cn("glass-panel rounded-panel px-4 pt-4 sm:px-6 sm:pt-5", isPhone && "pb-4")}>
      <ProjectHeader
        project={project}
        access={access}
        social={social}
        owner={owner}
        onSocialChange={(s) => patch((st) => ({ ...st, social: s }))}
        onRequestJoin={() => setJoinOpen(true)}
        onAccessChange={reload}
      />

      {!isPhone && (
        <TabBar label="Proje bölümleri" tabs={tabs} active={tab} onChange={setTab} idPrefix={TAB_PREFIX} className="mt-4 border-b-0" />
      )}
      </div>

      {isPhone && (
        <div className="glass-panel sticky top-2 z-20 -mt-1 rounded-panel px-2">
          <TabBar label="Proje bölümleri" tabs={tabs} active={tab} onChange={setTab} idPrefix={TAB_PREFIX} className="border-b-0" />
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          id={ids.panel}
          role="tabpanel"
          aria-labelledby={ids.tab}
          tabIndex={-1}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        >
          {tab === "overview" && user && (
            <OverviewTab
              project={project}
              members={members}
              progress={progress}
              isOwner={isOwner}
              myUserId={user.id}
              onOpenTeam={() => setTab("team")}
              onOpenSettings={() => setTab("settings")}
            />
          )}
          {tab === "tasks" && user && (
            <TasksTab
              projectId={project.id}
              projectTitle={project.title}
              members={members}
              myUserId={user.id}
              isOwner={isOwner}
              onTasksChanged={reload}
            />
          )}
          {tab === "ideas" && user && (
            <IdeasTab projectId={project.id} myUserId={user.id} isOwner={isOwner} isArchived={Boolean(project.archived_at)} />
          )}
          {tab === "team" && user && (
            <TeamTab
              projectId={project.id}
              members={members}
              myUserId={user.id}
              isOwner={isOwner}
              isMember={isMember}
              onChanged={reload}
            />
          )}
          {tab === "settings" && isOwner && (
            <SettingsTab
              project={project}
              onSaved={(p) => patch((st) => ({ ...st, project: p }))}
              onArchivedChange={reload}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <JoinRequestDialog
        isOpen={joinOpen}
        projectId={project.id}
        projectTitle={project.title}
        onClose={() => setJoinOpen(false)}
        onSent={() => {
          setJoinOpen(false);
          reload();
        }}
      />
    </PageContainer>
  );
};
