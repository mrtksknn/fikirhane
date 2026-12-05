import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowDownUp, Compass, SearchX } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Alert, Button, DropdownSelect, EmptyState, PageHeader, SearchInput, SegmentedControl, Skeleton, toast } from "@/components/ui";
import { SocialSetupRequiredError, socialService, type ExploreQuery, type ExploreSort, type PublicProject } from "@/services";
import { useAuth } from "@/context";
import { useDebouncedValue } from "@/hooks";
import { PROJECT_STAGES, STAGE_LABELS, type ProjectStage } from "@/types";
import { ExploreCard } from "./components/ExploreCard";

const PAGE_SIZE = 30;
type StageFilter = ExploreQuery["stage"];

const SORTS: { id: ExploreSort; label: string }[] = [
  { id: "newest", label: "En yeni" },
  { id: "liked", label: "En çok beğenilen" },
  { id: "discussed", label: "En çok yorumlanan" },
];

/** Adres satırındaki ?q=&stage=&sort= değerlerini doğrulayarak okur */
const readParams = (params: URLSearchParams): ExploreQuery => {
  const stage = params.get("stage");
  const sort = params.get("sort");
  return {
    query: (params.get("q") ?? "").slice(0, 100),
    stage: PROJECT_STAGES.includes(stage as ProjectStage) ? (stage as ProjectStage) : "all",
    sort: SORTS.some((s) => s.id === sort) ? (sort as ExploreSort) : "newest",
  };
};

const CardSkeletons = () => (
  <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Projeler yükleniyor">
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <li key={i} className="glass-panel space-y-3 rounded-card p-5">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </li>
    ))}
  </ul>
);

/**
 * Keşfet: herkese açık, arşivlenmemiş projeler.
 * Arama, aşama ve sıralama sunucuda tüm projelerde çalışır (search_public_projects);
 * seçimler adreste tutulur, "Daha fazla göster" aynı süzgeçle sonraki sayfayı ekler.
 */
export const ExplorePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const { query, stage, sort } = readParams(params);

  const [input, setInput] = useState(query);
  const debouncedInput = useDebouncedValue(input.trim(), 300);

  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [counts, setCounts] = useState<Partial<Record<ProjectStage, number>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<"setup" | "network" | null>(null);
  const [liking, setLiking] = useState<string | null>(null);
  const requestId = useRef(0);

  /** Adresi günceller (geçmişe yeni kayıt eklemez); varsayılan değerler adrese yazılmaz */
  const update = useCallback(
    (next: Partial<ExploreQuery>) => {
      setParams(
        (prev) => {
          const merged = { ...readParams(prev), ...next };
          const out = new URLSearchParams();
          if (merged.query) out.set("q", merged.query);
          if (merged.stage !== "all") out.set("stage", merged.stage);
          if (merged.sort !== "newest") out.set("sort", merged.sort);
          return out;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  // Yazı durunca aramayı adrese yaz
  useEffect(() => {
    if (debouncedInput !== query) update({ query: debouncedInput });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedInput]);

  // Adres dışarıdan değişirse (geri tuşu, bağlantı) kutuyu eşitle
  useEffect(() => {
    setInput((current) => (current.trim() === query ? current : query));
  }, [query]);

  const fetchPage = useCallback(
    (offset: number) => socialService.searchPublicProjects({ query, stage, sort, limit: PAGE_SIZE, offset }),
    [query, stage, sort]
  );

  const loadFirst = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const [rows, stageCounts] = await Promise.all([fetchPage(0), socialService.getStageCounts(query)]);
      if (id !== requestId.current) return; // daha yeni bir istek var
      setProjects(rows);
      setHasMore(rows.length === PAGE_SIZE);
      setCounts(stageCounts);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err instanceof SocialSetupRequiredError ? "setup" : "network");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [fetchPage, query]);

  useEffect(() => {
    loadFirst();
  }, [loadFirst]);

  const loadMore = async () => {
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const rows = await fetchPage(projects.length);
      if (id !== requestId.current) return;
      setHasMore(rows.length === PAGE_SIZE);
      // Bu arada yeni proje eklendiyse aynı proje iki kez gelmesin
      setProjects((list) => {
        const seen = new Set(list.map((p) => p.id));
        return [...list, ...rows.filter((r) => !seen.has(r.id))];
      });
    } catch {
      toast.error("Daha fazla proje yüklenemedi.");
    } finally {
      setLoadingMore(false);
    }
  };

  const total = counts ? Object.values(counts).reduce((n, c) => n + (c ?? 0), 0) : 0;

  const stageOptions = useMemo(
    () => [
      { value: "all" as StageFilter, label: "Tümü", count: total },
      ...PROJECT_STAGES.map((s) => ({ value: s as StageFilter, label: STAGE_LABELS[s], count: counts?.[s] ?? 0 })),
    ],
    [counts, total]
  );

  const clearFilters = () => {
    setInput("");
    update({ query: "", stage: "all" });
  };

  const toggleLike = async (p: PublicProject) => {
    if (!user) return;
    const next = !p.has_supported;
    setLiking(p.id);
    setProjects((list) =>
      list.map((x) => (x.id === p.id ? { ...x, has_supported: next, support_count: x.support_count + (next ? 1 : -1) } : x))
    );
    try {
      await socialService.setSupport(p.id, user.id, next);
    } catch {
      setProjects((list) => list.map((x) => (x.id === p.id ? p : x)));
      toast.error("Beğeni kaydedilemedi.");
    } finally {
      setLiking(null);
    }
  };

  // Hiç herkese açık proje yok (arama yokken sayılar sıfır)
  const nothingPublic = counts !== null && !query && total === 0;

  return (
    <PageContainer>
      <PageHeader
        title="Keşfet"
        description="Topluluğun herkese açık projeleri. Beğen, yorum yap ya da ekibe katılmak için istek gönder."
      />

      {error ? (
        <Alert tone="error">
          {error === "setup"
            ? "Keşfet için Supabase kurulumu eksik (supabase_explore_search.sql)."
            : "Projeler yüklenemedi. İnternet bağlantını kontrol et."}{" "}
          <button type="button" onClick={loadFirst} className="font-semibold underline">
            Tekrar dene
          </button>
        </Alert>
      ) : counts === null ? (
        <CardSkeletons />
      ) : nothingPublic ? (
        <EmptyState
          icon={Compass}
          title="Henüz herkese açık proje yok"
          description="İlk paylaşan sen ol: projeni herkese açık yaparsan burada görünür ve katılma isteği alabilir."
          action={
            <Button variant="primary" onClick={() => navigate("/projects")}>
              Projelerime git
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Süzgeç çubuğu: tek cam şerit, kayarken üstte kalır */}
          <div className="glass-panel z-20 flex lg:sticky lg:top-3 flex-col gap-3 rounded-panel p-2.5 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedControl<StageFilter>
              label="Aşamaya göre"
              value={stage}
              onChange={(s) => update({ stage: s })}
              options={stageOptions}
            />
            <div className="flex items-center gap-2">
              <DropdownSelect
                options={SORTS}
                value={sort}
                onChange={(v) => update({ sort: v as ExploreSort })}
                icon={<ArrowDownUp className="size-4" />}
                align="right"
              />
              <SearchInput
                value={input}
                onChange={setInput}
                placeholder="Proje, etiket ya da kişi ara"
                aria-label="Projelerde ara"
                size="md"
                className="min-w-0 flex-1 sm:w-72 sm:flex-none"
              />
            </div>
          </div>

          {loading ? (
            <CardSkeletons />
          ) : projects.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Bu süzgeçlere uyan proje yok"
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Süzgeçleri temizle
                </Button>
              }
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Herkese açık projeler">
              {projects.map((p, i) => (
                <ExploreCard
                  key={p.id}
                  project={p}
                  index={i}
                  liking={liking === p.id}
                  onToggleLike={toggleLike}
                  featured={sort === "liked" && stage === "all" && !query && i === 0}
                />
              ))}
            </ul>
          )}

          {hasMore && !loading && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" isLoading={loadingMore} loadingText="Yükleniyor…" onClick={loadMore}>
                Daha fazla göster
              </Button>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
};
