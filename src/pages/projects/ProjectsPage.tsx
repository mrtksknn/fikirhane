import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Archive, ArchiveRestore, FolderKanban, Plus, SearchX, SlidersHorizontal } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Alert, Button, DropdownSelect, EmptyState, ListNote, PageHeader, SearchInput, SegmentedControl, Skeleton, toast } from "@/components/ui";
import { MyProjectCard } from "@/components/project";
import { notifyProjectsChanged, PROJECTS_CHANGED_EVENT, useMyProjects } from "@/hooks";
import { teamService } from "@/services";
import { PROJECT_STAGES, STAGE_LABELS, type MyProject, type ProjectRole, type ProjectStage } from "@/types";
import { CreateProjectDialog } from "./components/CreateProjectDialog";

type StageFilter = "all" | ProjectStage;
type RoleFilter = "all" | ProjectRole;
type View = "active" | "archived";

const normalize = (s: string) => s.toLocaleLowerCase("tr").trim();

/**
 * Projelerim: sahibi ya da üyesi olduğum projeler.
 * Etkin görünüm menüyle aynı listeyi kullanır; Arşiv görünümü (?view=arsiv) arşivlenenleri ayrıca yükler.
 */
export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const view: View = params.get("view") === "arsiv" ? "archived" : "active";
  const active = useMyProjects();
  const [archived, setArchived] = useState<MyProject[] | null>(null);
  const [archivedFailed, setArchivedFailed] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);

  // Arşiv sayısı sekmede görünsün diye sayfa açılınca yüklenir; proje değişince yenilenir
  const loadArchived = useCallback(async () => {
    try {
      const rows = await teamService.getMyProjects(true);
      setArchived(rows.filter((p) => p.archived_at));
      setArchivedFailed(false);
    } catch {
      setArchivedFailed(true);
    }
  }, []);

  useEffect(() => {
    loadArchived();
    window.addEventListener(PROJECTS_CHANGED_EVENT, loadArchived);
    return () => window.removeEventListener(PROJECTS_CHANGED_EVENT, loadArchived);
  }, [loadArchived]);

  const projects = useMemo(() => (view === "archived" ? archived ?? [] : active.projects), [view, archived, active.projects]);
  const isLoading = view === "archived" ? archived === null && !archivedFailed : active.isLoading;
  const failed = view === "archived" ? archivedFailed : active.failed;
  const refresh = view === "archived" ? loadArchived : active.refresh;
  const [stage, setStage] = useState<StageFilter>("all");
  const [role, setRole] = useState<RoleFilter>("all");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  // Aşama sayaçları rol + arama süzgecinden sonra hesaplanır: sekmedeki sayı tıklayınca görünenle aynı
  const beforeStage = useMemo(() => {
    const q = normalize(query);
    return projects.filter(
      (p) =>
        (role === "all" || p.my_role === role) &&
        (!q || normalize(p.title).includes(q) || p.tags.some((t) => normalize(t).includes(q)))
    );
  }, [projects, role, query]);

  const visible = useMemo(
    () => (stage === "all" ? beforeStage : beforeStage.filter((p) => p.stage === stage)),
    [beforeStage, stage]
  );

  const stageOptions = useMemo(
    () => [
      { value: "all" as StageFilter, label: "Tümü", count: beforeStage.length },
      ...PROJECT_STAGES.map((s) => ({
        value: s as StageFilter,
        label: STAGE_LABELS[s],
        count: beforeStage.filter((p) => p.stage === s).length,
      })),
    ],
    [beforeStage]
  );

  const handleCreated = (id: string) => {
    setCreating(false);
    notifyProjectsChanged(); // menüdeki liste de yenilensin
    navigate(`/projects/${id}`);
  };

  const setView = (next: View) =>
    setParams(next === "archived" ? { view: "arsiv" } : {}, { replace: true });

  const restore = async (p: MyProject) => {
    setRestoring(p.id);
    try {
      await teamService.setArchived(p.id, false);
      notifyProjectsChanged(); // menü, etkin liste ve arşiv birlikte yenilenir
      toast.success(`"${p.title}" arşivden çıkarıldı.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Proje arşivden çıkarılamadı.");
    } finally {
      setRestoring(null);
    }
  };

  const filtersActive = stage !== "all" || role !== "all" || query.trim() !== "";
  const clearFilters = () => {
    setStage("all");
    setRole("all");
    setQuery("");
  };

  return (
    <PageContainer>
      <PageHeader
        title="Projelerim"
        description="Kurduğun ve ekibinde olduğun projeler."
        action={
          <Button variant="primary" leftIcon={<Plus />} onClick={() => setCreating(true)}>
            Yeni proje
          </Button>
        }
      />

      {failed ? (
        <Alert tone="error">
          Projeler yüklenemedi. İnternet bağlantını kontrol et; sorun sürerse Supabase'de supabase_project_core.sql
          çalıştırılmış olmalı.{" "}
          <button type="button" onClick={refresh} className="font-semibold underline">
            Tekrar dene
          </button>
        </Alert>
      ) : isLoading ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Projeler yükleniyor">
          {[0, 1, 2].map((i) => (
            <li key={i} className="glass-panel space-y-4 rounded-card p-5">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-1.5 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </li>
          ))}
        </ul>
      ) : projects.length === 0 && view === "archived" ? (
        <div className="space-y-5">
          <ViewSwitch view={view} onChange={setView} activeCount={active.projects.length} archivedCount={archived?.length ?? 0} />
          <EmptyState
            icon={Archive}
            title="Arşivde proje yok"
            description="Arşivlediğin projeler burada durur. Proje sayfasında Ayarlar → Projeyi arşivle ile arşive alabilirsin."
            action={
              <Button variant="outline" onClick={() => setView("active")}>
                Etkin projelere dön
              </Button>
            }
          />
        </div>
      ) : projects.length === 0 && !archived?.length ? (
        <EmptyState
          icon={FolderKanban}
          title="Henüz bir projen yok"
          description="İlk projeni oluştur, ekibini davet et ve işleri paylaştır. Ya da Keşfet'te bir projeye katılma isteği gönder."
          action={
            <>
              <Button variant="primary" leftIcon={<Plus />} onClick={() => setCreating(true)}>
                Proje oluştur
              </Button>
              <Button variant="outline" onClick={() => navigate("/explore")}>
                Keşfet
              </Button>
            </>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Görünüm + süzgeçler */}
          <div className="glass-panel z-20 flex lg:sticky lg:top-3 flex-col gap-3 rounded-panel p-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <ViewSwitch view={view} onChange={setView} activeCount={active.projects.length} archivedCount={archived?.length ?? 0} />
              <DropdownSelect
                options={stageOptions.map((o) => ({ id: o.value, label: o.value === "all" ? "Tüm aşamalar" : `${o.label} (${o.count})` }))}
                value={stage}
                onChange={(v) => setStage(v as StageFilter)}
                icon={<SlidersHorizontal className="size-4" />}
                size="md"
              />
              <DropdownSelect
                options={[
                  { id: "all", label: "Tüm rollerim" },
                  { id: "owner", label: "Sahibi olduklarım" },
                  { id: "member", label: "Üyesi olduklarım" },
                ]}
                value={role}
                onChange={(v) => setRole(v as RoleFilter)}
                size="md"
              />
            </div>
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Ad ya da etiket ara"
              aria-label="Projelerde ara"
              size="md"
              className="lg:max-w-xs"
            />
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Bu süzgeçlere uyan proje yok"
              description="Süzgeçleri değiştir ya da temizle."
              action={
                filtersActive && (
                  <Button variant="outline" onClick={clearFilters}>
                    Süzgeçleri temizle
                  </Button>
                )
              }
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Projeler">
              {visible.map((p, i) => (
                <MyProjectCard
                  key={p.id}
                  project={p}
                  index={i}
                  action={
                    view === "archived" && p.my_role === "owner" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<ArchiveRestore />}
                        isLoading={restoring === p.id}
                        loadingText="Çıkarılıyor…"
                        onClick={() => restore(p)}
                      >
                        Arşivden çıkar
                      </Button>
                    ) : undefined
                  }
                />
              ))}
            </ul>
          )}

          {view === "active" && visible.length > 0 && visible.length <= 4 && (
            <ListNote
              summary={[
                `${visible.length} proje`,
                stage !== "all" ? STAGE_LABELS[stage] : null,
                role === "owner" ? "sahibi oldukların" : role === "member" ? "üyesi oldukların" : null,
                query.trim() ? `“${query.trim()}” araması` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            >
              <Button variant="outline" size="sm" leftIcon={<Plus />} onClick={() => setCreating(true)}>
                Yeni proje
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/explore")}>
                Keşfet'te proje bul
              </Button>
            </ListNote>
          )}
        </div>
      )}

      <CreateProjectDialog isOpen={creating} onClose={() => setCreating(false)} onCreated={handleCreated} />
    </PageContainer>
  );
};

/** Etkin / Arşiv görünüm seçici (adres: ?view=arsiv) */
const ViewSwitch: React.FC<{ view: View; onChange: (v: View) => void; activeCount: number; archivedCount: number }> = ({
  view,
  onChange,
  activeCount,
  archivedCount,
}) => (
  <SegmentedControl<View>
    label="Görünüm"
    value={view}
    onChange={onChange}
    options={[
      { value: "active", label: "Etkin", count: activeCount },
      { value: "archived", label: "Arşiv", count: archivedCount },
    ]}
  />
);
