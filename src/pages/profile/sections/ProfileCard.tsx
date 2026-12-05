import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Pencil } from "lucide-react";
import { Avatar, Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { PROJECT_STAGES, STAGE_LABELS, type ProfileProject, type ProjectStage, type PublicProfile } from "@/types";

const EASE = [0.23, 1, 0.32, 1] as [number, number, number, number];

const joinedText = (iso: string) =>
  new Date(iso).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });

/** Aşama → çubuk ve nokta rengi (StageBadge ile aynı tonlar) */
const STAGE_BAR: Record<ProjectStage, string> = {
  planlama: "bg-primary",
  aktif: "bg-success",
  tamam: "bg-foreground/60",
  askida: "bg-warning",
};

export interface ProfileCardProps {
  profile: PublicProfile;
  isOwn: boolean;
  onEdit?: () => void;
  /** Projelerden hesaplanan sayılar için (yüklenirken boş) */
  projects?: ProfileProject[];
  projectsLoading?: boolean;
}

const Stat: React.FC<{ value: number | string; label: string }> = ({ value, label }) => (
  <div className="min-w-0 rounded-tile bg-foreground/5 px-3 py-2.5 text-center">
    <p className="font-display text-xl font-semibold tabular-nums text-foreground">{value}</p>
    <p className="truncate text-caption text-muted-foreground">{label}</p>
  </div>
);

/** Profil vitrini: kapak, kimlik, sayılar, aşama dağılımı, yetenekler ve çalışma alanları */
export const ProfileCard: React.FC<ProfileCardProps> = ({ profile, isOwn, onEdit, projects = [], projectsLoading = false }) => {
  const name = profile.full_name || profile.username;

  const summary = useMemo(() => {
    const byStage = PROJECT_STAGES.map((s) => ({ stage: s, count: projects.filter((p) => p.stage === s).length })).filter((x) => x.count > 0);
    const tagCount = new Map<string, number>();
    projects.forEach((p) => p.tags.forEach((t) => tagCount.set(t, (tagCount.get(t) ?? 0) + 1)));
    const topTags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t]) => t);
    return {
      total: projects.length,
      owned: projects.filter((p) => p.role === "owner").length,
      active: projects.filter((p) => p.stage === "aktif").length,
      byStage,
      topTags,
    };
  }, [projects]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE }}
      aria-labelledby="profile-name"
      className="glass-panel overflow-hidden rounded-panel"
    >
      {/* Kapak: marka renklerinden yumuşak bir şerit; avatar üstüne biner */}
      <div aria-hidden="true" className="h-24 bg-gradient-to-br from-primary/45 via-primary/20 to-cta/30" />

      <div className="relative z-10 px-5 pb-6 sm:px-6">
        <div className="-mt-10 flex items-end justify-between gap-3">
          <span className="rounded-full ring-4 ring-background/70">
            <Avatar name={name} size="lg" labelled />
          </span>
          {isOwn && onEdit && (
            <Button variant="secondary" size="sm" leftIcon={<Pencil />} onClick={onEdit}>
              Profili düzenle
            </Button>
          )}
        </div>

        <h1 id="profile-name" className="mt-3 font-display text-2xl font-semibold tracking-heading text-foreground">
          {name}
        </h1>
        <p className="text-sm text-muted-foreground">@{profile.username}</p>

        {profile.bio ? (
          <p className="mt-3 whitespace-pre-line text-sm text-foreground/90">{profile.bio}</p>
        ) : (
          isOwn && (
            <p className="mt-3 text-sm text-muted-foreground">
              Henüz kendinden bahsetmedin. Ekip arkadaşların seni tanısın diye kısa bir not ekleyebilirsin.
            </p>
          )
        )}

        {/* Sayılar */}
        {!projectsLoading && summary.total > 0 && (
          <div className="mt-5 grid grid-cols-3 gap-2">
            <Stat value={summary.total} label="Proje" />
            <Stat value={summary.owned} label="Sahibi" />
            <Stat value={summary.active} label="Aktif" />
          </div>
        )}

        {/* Aşama dağılımı */}
        {!projectsLoading && summary.byStage.length > 0 && (
          <div className="mt-4">
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Projelerin aşamalara dağılımı">
              {summary.byStage.map(({ stage, count }) => (
                <span key={stage} className={cn("block h-full", STAGE_BAR[stage])} style={{ flexGrow: count } as React.CSSProperties} />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-caption text-muted-foreground">
              {summary.byStage.map(({ stage, count }) => (
                <li key={stage} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", STAGE_BAR[stage])} />
                  {STAGE_LABELS[stage]} <span className="tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {profile.skills.length > 0 && (
          <section className="mt-5" aria-labelledby="profile-skills">
            <h2 id="profile-skills" className="text-meta font-semibold text-foreground">Yetenekler</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <li key={skill} className="rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                  {skill}
                </li>
              ))}
            </ul>
          </section>
        )}

        {summary.topTags.length > 0 && (
          <section className="mt-5" aria-labelledby="profile-areas">
            <h2 id="profile-areas" className="text-meta font-semibold text-foreground">Çalıştığı alanlar</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {summary.topTags.map((t) => (
                <li key={t} className="rounded-md border border-hairline px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {t}
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-5 flex items-center gap-1.5 border-t border-hairline pt-4 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {joinedText(profile.created_at)} tarihinden beri üye
        </p>
      </div>
    </motion.section>
  );
};
