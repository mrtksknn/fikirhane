import React, { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { UserRoundX } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Alert, Button, EmptyState, Skeleton } from "@/components/ui";
import { useAuth } from "@/context";
import { profileService } from "@/services";
import type { Profile, ProfileProject, PublicProfile } from "@/types";
import { AppearanceSettings, ProfileCard, ProfileEditForm, ProfileProjects } from "./sections";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; profile: PublicProfile }
  | { kind: "missing" }
  | { kind: "error"; message: string };

const toPublic = (p: Profile): PublicProfile => ({
  id: p.id,
  username: p.username,
  full_name: p.full_name,
  avatar_url: p.avatar_url,
  bio: p.bio,
  skills: p.skills,
  created_at: p.created_at,
});

/** /u/:username — herkesin profili; kendi profilinde düzenleme ve görünüm ayarı */
export const ProfilePage: React.FC = () => {
  const { username = "" } = useParams();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [projects, setProjects] = useState<ProfileProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  // Profil
  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    setEditing(false);
    profileService
      .getProfileByUsername(username)
      .then((p) => !cancelled && setState(p ? { kind: "ready", profile: p } : { kind: "missing" }))
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({ kind: "error", message: err instanceof Error ? err.message : "Profil yüklenemedi." });
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  // Projeler (profil gelince, tek çağrı)
  const profileId = state.kind === "ready" ? state.profile.id : null;
  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    setProjectsLoading(true);
    profileService
      .getUserPublicProjects(profileId)
      .then((rows) => !cancelled && setProjects(rows))
      .catch(() => !cancelled && setProjects([]))
      .finally(() => !cancelled && setProjectsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  if (state.kind === "loading") {
    return (
      <PageContainer>
        <div className="glass-panel flex gap-5 rounded-panel p-8" aria-busy="true" aria-label="Profil yükleniyor">
          <Skeleton shape="circle" className="size-16" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-1/3" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (state.kind === "missing") {
    return (
      <PageContainer>
        <EmptyState
          icon={UserRoundX}
          title="Kullanıcı bulunamadı"
          description={`@${username} adında bir kullanıcı yok. Adres yanlış yazılmış ya da kullanıcı adı değişmiş olabilir.`}
          action={
            <Button variant="outline" onClick={() => navigate("/explore")}>
              Keşfet'e dön
            </Button>
          }
        />
      </PageContainer>
    );
  }

  if (state.kind === "error") {
    return (
      <PageContainer>
        <Alert tone="error">{state.message}</Alert>
      </PageContainer>
    );
  }

  const { profile } = state;
  const isOwn = user?.id === profile.id;
  const name = profile.full_name || profile.username;

  const handleSaved = async (updated: Profile) => {
    setState({ kind: "ready", profile: toPublic(updated) });
    setEditing(false);
    await refreshProfile(); // menüdeki ad / kullanıcı adı güncellensin
    if (updated.username !== username) navigate(`/u/${updated.username}`, { replace: true });
  };

  return (
    <PageContainer className="page-top-clear">
      {/* İki sütun: solda kimlik (kayarken sabit), sağda projeler */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:sticky lg:top-4 lg:col-span-1">
          {editing && isOwn && user ? (
            <ProfileEditForm
              userId={user.id}
              profile={profile}
              onCancel={() => setEditing(false)}
              onSaved={handleSaved}
            />
          ) : (
            <ProfileCard profile={profile} isOwn={isOwn} onEdit={() => setEditing(true)} projects={projects} projectsLoading={projectsLoading} />
          )}
          {isOwn && <AppearanceSettings />}
        </div>

        <div className="lg:col-span-2">
          <ProfileProjects projects={projects} isLoading={projectsLoading} isOwn={isOwn} name={name} />
        </div>
      </div>
    </PageContainer>
  );
};

/** /profile → /u/<benim kullanıcı adım>. Kullanıcı adı henüz yüklenmediyse sunucudan sorar. */
export const MyProfileRedirect: React.FC = () => {
  const { user } = useAuth();
  const [username, setUsername] = useState<string | null>(user?.username ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (username || !user) return;
    profileService
      .getMyProfile(user.id)
      .then((p) => (p ? setUsername(p.username) : setFailed(true)))
      .catch(() => setFailed(true));
  }, [user, username]);

  if (username) return <Navigate to={`/u/${username}`} replace />;
  if (failed) {
    return (
      <PageContainer>
        <Alert tone="error">
          Profilin yüklenemedi. Supabase'de supabase_profiles.sql çalıştırılmış olmalı; sayfayı yenileyip tekrar dene.
        </Alert>
      </PageContainer>
    );
  }
  return null;
};
