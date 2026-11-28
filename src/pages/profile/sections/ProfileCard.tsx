import React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Pencil } from "lucide-react";
import { Avatar, Button } from "@/components/ui";
import type { PublicProfile } from "@/types";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

const joinedText = (iso: string) =>
  new Date(iso).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });

export interface ProfileCardProps {
  profile: PublicProfile;
  isOwn: boolean;
  onEdit?: () => void;
}

/** Profil vitrini: kimlik, hakkında, yetenekler */
export const ProfileCard: React.FC<ProfileCardProps> = ({ profile, isOwn, onEdit }) => {
  const name = profile.full_name || profile.username;
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE }}
      aria-labelledby="profile-name"
      className="glass-panel rounded-panel p-6 sm:p-8"
    >
      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar name={name} size="lg" labelled />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 id="profile-name" className="font-display text-2xl font-semibold tracking-heading text-foreground sm:text-title">
                {name}
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">@{profile.username}</p>
            </div>
            {isOwn && onEdit && (
              <Button variant="secondary" size="sm" leftIcon={<Pencil />} onClick={onEdit}>
                Profili düzenle
              </Button>
            )}
          </div>

          {profile.bio ? (
            <p className="mt-4 max-w-measure whitespace-pre-line text-body text-foreground/90">{profile.bio}</p>
          ) : (
            isOwn && (
              <p className="mt-4 text-sm text-muted-foreground">
                Henüz kendinden bahsetmedin. Ekip arkadaşların seni tanısın diye kısa bir not ekleyebilirsin.
              </p>
            )
          )}

          {profile.skills.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Yetenekler">
              {profile.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary"
                >
                  {skill}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {joinedText(profile.created_at)} tarihinden beri üye
          </p>
        </div>
      </div>
    </motion.section>
  );
};
