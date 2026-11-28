import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, LogOut, UserMinus, UserPlus, X } from "lucide-react";
import { Avatar, Button, ConfirmDialog, EmptyState, SearchInput, Skeleton, toast } from "@/components/ui";
import { notifyProjectsChanged } from "@/hooks";
import { formatRelative } from "@/lib/date";
import { profileService, teamService } from "@/services";
import { ROLE_LABELS, TEAM_RULES, type JoinRequest, type ProfileSearchResult, type TeamMember } from "@/types";

export interface TeamTabProps {
  projectId: string;
  members: TeamMember[];
  myUserId: string;
  isOwner: boolean;
  isMember: boolean;
  /** Ekip değişince sayfa verisini yeniler */
  onChanged: () => void;
}

/** Sahip: kullanıcı adıyla üye ekler (arama ile) */
const AddMember: React.FC<{ projectId: string; members: TeamMember[]; onAdded: () => void }> = ({
  projectId,
  members,
  onAdded,
}) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProfileSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const full = members.length >= TEAM_RULES.maxMembers;

  // 300 ms bekle, tek istek; eski yanıtlar yok sayılır
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = window.setTimeout(() => {
      profileService
        .searchProfiles(q, 6)
        .then((rows) => !cancelled && setResults(rows))
        .catch(() => !cancelled && setResults([]))
        .finally(() => !cancelled && setSearching(false));
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [query]);

  const add = async (p: ProfileSearchResult) => {
    setAdding(p.id);
    try {
      await teamService.addMember(projectId, p.username);
      toast.success(`${p.full_name || p.username} ekibe eklendi.`);
      setQuery("");
      onAdded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Üye eklenemedi.");
    } finally {
      setAdding(null);
    }
  };

  const memberIds = new Set(members.map((m) => m.user_id));

  return (
    <section aria-labelledby="add-member-title" className="glass-panel rounded-panel p-6">
      <div className="relative z-10">
        <h2 id="add-member-title" className="font-display text-lg font-semibold tracking-heading text-foreground">
          Üye ekle
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ad ya da kullanıcı adıyla ara. Proje başına en fazla {TEAM_RULES.maxMembers} kişi ({members.length} /{" "}
          {TEAM_RULES.maxMembers}).
        </p>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={full ? "Ekip dolu" : "ör. ayse ya da @ayse_y"}
          aria-label="Kullanıcı ara"
          size="md"
          disabled={full}
          className="mt-4"
        />
        {query.trim().length >= 2 && (
          <ul className="mt-3 space-y-1" aria-live="polite">
            {searching && results.length === 0 ? (
              <li className="px-1 text-sm text-muted-foreground">Aranıyor…</li>
            ) : results.length === 0 ? (
              <li className="px-1 text-sm text-muted-foreground">Bu aramaya uyan kullanıcı yok.</li>
            ) : (
              results.map((p) => {
                const already = memberIds.has(p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-tile px-2 py-2 hover:bg-foreground/5">
                    <Avatar name={p.full_name || p.username} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{p.full_name || p.username}</span>
                      <span className="block truncate text-xs text-muted-foreground">@{p.username}</span>
                    </span>
                    {already ? (
                      <span className="text-xs text-muted-foreground">Zaten üye</span>
                    ) : (
                      <Button size="sm" variant="secondary" leftIcon={<UserPlus />} isLoading={adding === p.id} onClick={() => add(p)}>
                        Ekle
                      </Button>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>
    </section>
  );
};

/** Sahip: bekleyen katılma istekleri */
const Requests: React.FC<{ projectId: string; onDecided: () => void }> = ({ projectId, onDecided }) => {
  const [requests, setRequests] = useState<JoinRequest[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    teamService
      .getJoinRequests(projectId)
      .then((rows) => !cancelled && setRequests(rows))
      .catch(() => !cancelled && setRequests([]));
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const decide = async (r: JoinRequest, accept: boolean) => {
    setBusy(r.id);
    try {
      await teamService.decideJoinRequest(r.id, accept);
      setRequests((list) => (list ?? []).filter((x) => x.id !== r.id));
      toast.success(accept ? `${r.full_name || r.username} ekibe katıldı.` : "İstek reddedildi.");
      if (accept) onDecided();
      notifyProjectsChanged(); // menüdeki bekleyen istek sayacı
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "İşlem yapılamadı.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="requests-title" className="glass-panel rounded-panel p-6">
      <div className="relative z-10">
        <h2 id="requests-title" className="flex items-center gap-2 font-display text-lg font-semibold tracking-heading text-foreground">
          Katılma istekleri
          {requests && requests.length > 0 && (
            <span className="rounded-full bg-cta px-2 text-caption font-semibold tabular-nums text-cta-foreground">
              {requests.length}
            </span>
          )}
        </h2>
        {requests === null ? (
          <Skeleton className="mt-4 h-10 w-full" />
        ) : requests.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Bekleyen istek yok.</p>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 py-3 first:pt-0 sm:flex-row sm:items-start">
                <div className="flex min-w-0 flex-1 gap-3">
                  <Avatar name={r.full_name || r.username} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm">
                      <Link to={`/u/${r.username}`} className="font-medium text-foreground hover:text-primary hover:underline">
                        {r.full_name || r.username}
                      </Link>{" "}
                      <span className="text-xs text-muted-foreground">@{r.username} · {formatRelative(r.created_at)}</span>
                    </p>
                    {r.message && <p className="mt-1 whitespace-pre-line text-sm text-foreground/90">{r.message}</p>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 sm:pt-0.5">
                  <Button size="sm" variant="ghost" leftIcon={<X />} disabled={busy === r.id} onClick={() => decide(r, false)}>
                    Reddet
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<Check />} isLoading={busy === r.id} onClick={() => decide(r, true)}>
                    Kabul et
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

/** Ekip: üye listesi (herkes ad + rol görür), sahip için ekleme / istekler / çıkarma, üye için ayrılma */
export const TeamTab: React.FC<TeamTabProps> = ({ projectId, members, myUserId, isOwner, isMember, onChanged }) => {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState<{ kind: "remove"; member: TeamMember } | { kind: "leave" } | null>(null);

  const runConfirm = async () => {
    if (!confirm) return false;
    try {
      if (confirm.kind === "remove") {
        await teamService.removeMember(projectId, confirm.member.user_id);
        toast.success(`${confirm.member.full_name || confirm.member.username} ekipten çıkarıldı.`);
        onChanged();
      } else {
        await teamService.removeMember(projectId, myUserId);
        toast.info("Projeden ayrıldın.");
        notifyProjectsChanged();
        navigate("/projects");
      }
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "İşlem yapılamadı.");
      return false;
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <section aria-labelledby="members-title" className="glass-panel rounded-panel p-6 lg:col-span-2">
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3">
            <h2 id="members-title" className="flex items-center gap-2 font-display text-lg font-semibold tracking-heading text-foreground">
              Üyeler
              <span className="text-meta font-normal tabular-nums text-muted-foreground">{members.length}</span>
            </h2>
            {isMember && !isOwner && (
              <Button size="sm" variant="ghost" leftIcon={<LogOut />} onClick={() => setConfirm({ kind: "leave" })}>
                Projeden ayrıl
              </Button>
            )}
          </div>

          {members.length === 0 ? (
            <EmptyState icon={UserPlus} title="Ekip boş" className="mt-4" />
          ) : (
            <ul className="mt-4 divide-y divide-hairline">
              {members.map((m) => (
                <li key={m.user_id} className="flex items-center gap-3 py-3 first:pt-0">
                  <Avatar name={m.full_name || m.username} size="md" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/u/${m.username}`} className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline">
                      {m.full_name || m.username}
                      {m.user_id === myUserId && <span className="font-normal text-muted-foreground"> (sen)</span>}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      @{m.username}
                      {m.title && ` · ${m.title}`}
                    </p>
                  </div>
                  <span
                    className={
                      m.role === "owner"
                        ? "rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-caption font-semibold text-primary"
                        : "rounded-full border border-hairline px-2 py-0.5 text-caption font-semibold text-muted-foreground"
                    }
                  >
                    {ROLE_LABELS[m.role]}
                  </span>
                  {isOwner && m.role !== "owner" && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`${m.full_name || m.username} kişisini ekipten çıkar`}
                      title="Ekipten çıkar"
                      onClick={() => setConfirm({ kind: "remove", member: m })}
                    >
                      <UserMinus />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {isOwner && (
        <div className="space-y-6">
          <Requests projectId={projectId} onDecided={onChanged} />
          <AddMember projectId={projectId} members={members} onAdded={onChanged} />
        </div>
      )}

      <ConfirmDialog
        isOpen={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === "leave" ? "Projeden ayrılmak istiyor musun?" : "Üye ekipten çıkarılsın mı?"}
        confirmLabel={confirm?.kind === "leave" ? "Ayrıl" : "Ekipten çıkar"}
        onConfirm={runConfirm}
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          {confirm?.kind === "leave"
            ? "Projeye artık erişemezsin; üzerindeki görevler boşa düşer. Tekrar katılmak için istek göndermen gerekir."
            : confirm?.kind === "remove"
              ? `${confirm.member.full_name || confirm.member.username} projeye erişimini kaybeder; üzerindeki görevler boşa düşer.`
              : null}
        </p>
      </ConfirmDialog>
    </div>
  );
};
