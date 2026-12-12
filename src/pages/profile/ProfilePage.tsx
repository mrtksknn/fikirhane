import React, { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { UserRoundX } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Alert, Button, EmptyState, Skeleton } from "@/components/ui";
import { useAuth } from "@/context";
import { useAsync } from "@/hooks";
import { profileService } from "@/services";
import type { Profile, ProfileProject, PublicProfile } from "@/types";
import { AppearanceSettings, ProfileCard, ProfileEditForm, ProfileProjects } from "./sections";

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
  const [editing, setEditing] = useState(false);

  // Profil: null = bulunamadı
  const profileQuery = useAsync(() => profileService.getProfileByUsername(username), [username]);
  const profile: PublicProfile | null | undefined = profileQuery.data;

  // Başka profile geçince düzenleme kapanır
  useEffect(() => setEditing(false), [username]);

  // Projeler (profil gelince, tek çağrı); hata olursa liste boş görünür
  const profileId = profile?.id ?? null;
  const projectsQuery = useAsync(() => profileService.getUserPublicProjects(profileId as string), [profileId], {
    enabled: profileId !== null,
  });
  const projects: ProfileProject[] = projectsQuery.status === "error" ? [] : projectsQuery.data ?? [];
  const projectsLoading = profileId !== null && projectsQuery.isLoading;

  // Aynı adres yeniden yüklenirken eski profil kalır; ilk yükleme ve başka profile geçişte iskelet
  if (profileQuery.isLoading && profile?.username !== username) {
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

  if (profileQuery.status === "error") {
    const message = profileQuery.error instanceof Error ? profileQuery.error.message : "Profil yüklenemedi.";
    return (
      <PageContainer>
        <Alert tone="error">
          {message}{" "}
          <button type="button" onClick={profileQuery.reload} className="font-semibold underline">
            Tekrar dene
          </button>
        </Alert>
      </PageContainer>
    );
  }

  if (!profile) {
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

  const isOwn = user?.id === profile.id;
  const name = profile.full_name || profile.username;

  const handleSaved = async (updated: Profile) => {
    profileQuery.setData(toPublic(updated));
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
