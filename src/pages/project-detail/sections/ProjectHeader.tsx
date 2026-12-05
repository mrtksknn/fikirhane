import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Archive, ArchiveRestore, ChevronLeft, Clock, Globe2, Heart, Lock, Send, Undo2 } from "lucide-react";
import { Alert, Button, toast } from "@/components/ui";
import { StageBadge } from "@/components/project";
import { notifyProjectsChanged } from "@/hooks";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { projectPageService, teamService } from "@/services";
import type { ProjectAccess, ProjectInfo, ProjectSocial, TeamMember } from "@/types";

export interface ProjectHeaderProps {
  project: ProjectInfo;
  access: ProjectAccess;
  social: ProjectSocial | null;
  owner: TeamMember | undefined;
  onSocialChange: (social: ProjectSocial) => void;
  onRequestJoin: () => void;
  onAccessChange: () => void;
}

/**
 * Başlık: geri, ad, aşama, görünürlük, sahip, beğeni ve bağlama göre tek ana eylem.
 *   ziyaretçi → "Katılma isteği gönder" (kıvılcım)
 *   bekleyen istek → "İsteği geri çek"
 */
export const ProjectHeader: React.FC<ProjectHeaderProps> = ({
  project,
  access,
  social,
  owner,
  onSocialChange,
  onRequestJoin,
  onAccessChange,
}) => {
  const [liking, setLiking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const isMember = Boolean(access.my_role);
  const canLike = !project.is_private;

  const toggleLike = async () => {
    if (!social || liking) return;
    const next = !social.has_supported;
    // İyimser güncelleme; hata olursa geri alınır
    onSocialChange({ ...social, has_supported: next, support_count: social.support_count + (next ? 1 : -1) });
    setLiking(true);
    try {
      await projectPageService.setSupport(project.id, next);
    } catch {
      onSocialChange(social);
      toast.error("Beğeni kaydedilemedi. Tekrar dene.");
    } finally {
      setLiking(false);
    }
  };

  const restore = async () => {
    setRestoring(true);
    try {
      await teamService.setArchived(project.id, false);
      notifyProjectsChanged();
      toast.success("Proje arşivden çıkarıldı.");
      onAccessChange();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Proje arşivden çıkarılamadı.");
    } finally {
      setRestoring(false);
    }
  };

  const cancelRequest = async () => {
    if (!access.request_id) return;
    setCancelling(true);
    try {
      await teamService.cancelJoinRequest(access.request_id);
      toast.info("Katılma isteğin geri çekildi.");
      onAccessChange();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "İstek geri çekilemedi.");
    } finally {
      setCancelling(false);
    }
  };

  const likeButton = (cls: string) =>
    canLike && social ? (
      <Button
        variant="outline"
        onClick={toggleLike}
        disabled={liking}
        aria-pressed={social.has_supported}
        leftIcon={<Heart className={cn(social.has_supported && "fill-destructive text-destructive")} />}
        className={cls}
      >
        <span className="tabular-nums">{social.support_count}</span>
        <span className="sr-only">{social.has_supported ? " — beğeniyi geri al" : " — beğen"}</span>
      </Button>
    ) : null;

  return (
    <motion.header
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      className="space-y-3 sm:space-y-4"
    >
      <Link
        to={isMember ? "/projects" : "/explore"}
        className="inline-flex items-center gap-1 rounded-md text-meta font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        {isMember ? "Projelerim" : "Keşfet"}
      </Link>

      {project.archived_at && (
        <Alert tone="info">
          <span className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Archive className="size-4 shrink-0" aria-hidden="true" />
              Bu proje {formatDate(project.archived_at, { withYear: true })} tarihinde arşivlendi. Keşfet'te görünmez ve
              katılma isteği almaz.
            </span>
            {access.my_role === "owner" && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArchiveRestore />}
                isLoading={restoring}
                loadingText="Çıkarılıyor…"
                onClick={restore}
                className="shrink-0"
              >
                Arşivden çıkar
              </Button>
            )}
          </span>
        </Alert>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-4">
        <div className="min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StageBadge stage={project.stage} />
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              {project.is_private ? <Lock className="size-3.5" aria-hidden="true" /> : <Globe2 className="size-3.5" aria-hidden="true" />}
              {project.is_private ? "Özel proje" : "Herkese açık"}
            </span>
          </div>
          <h1 className="font-display text-xl font-semibold leading-tight tracking-display text-foreground sm:text-headline">
            {project.title}
          </h1>
          {/* Telefon: sahip ve beğeni tek satırda */}
          <div className="flex items-center justify-between gap-3">
            {owner && (
              <p className="min-w-0 truncate text-sm text-muted-foreground">
                Sahibi{" "}
                <Link to={`/u/${owner.username}`} className="font-medium text-foreground hover:text-primary hover:underline">
                  {owner.full_name || owner.username}
                </Link>
              </p>
            )}
            {likeButton("shrink-0 md:hidden")}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {likeButton("hidden md:inline-flex")}
          {!isMember && access.request_id && (
            <Button variant="outline" leftIcon={<Undo2 />} isLoading={cancelling} onClick={cancelRequest}>
              İsteği geri çek
            </Button>
          )}
          {!isMember && access.can_request && (
            <Button variant="primary" leftIcon={<Send />} onClick={onRequestJoin}>
              Katılma isteği gönder
            </Button>
          )}
          {!isMember && !access.can_request && !access.request_id && access.retry_after && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5" aria-hidden="true" />
              {formatDate(access.retry_after, { withYear: true })} tarihinden sonra tekrar istek gönderebilirsin.
            </span>
          )}
        </div>
      </div>

      {!isMember && access.request_id && (
        <p className="text-sm text-muted-foreground">Katılma isteğin gönderildi; proje sahibi yanıtladığında ekipte yer alacaksın.</p>
      )}
    </motion.header>
  );
};
