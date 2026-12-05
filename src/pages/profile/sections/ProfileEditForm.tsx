import React, { useState } from "react";
import { motion } from "framer-motion";
import { AtSign, Check, Loader2, User } from "lucide-react";
import { Alert, Avatar, Button, Input, TagInput, Textarea } from "@/components/ui";
import { useUsernameAvailability } from "@/hooks";
import { normalizeUsernameInput } from "@/lib/username";
import { profileService } from "@/services";
import { PROFILE_RULES, type Profile, type PublicProfile } from "@/types";

const HINT = {
  idle: "3–20 karakter: a-z, 0-9, _",
  invalid: "3–20 karakter: a-z, 0-9, _",
  checking: "Kontrol ediliyor…",
  available: "Kullanılabilir.",
  taken: "Bu kullanıcı adı alınmış.",
  unknown: "Şu an kontrol edilemedi.",
} as const;

export interface ProfileEditFormProps {
  userId: string;
  profile: PublicProfile;
  onCancel: () => void;
  onSaved: (updated: Profile) => void;
}

/** Profil kartının yerinde düzenleme hali */
export const ProfileEditForm: React.FC<ProfileEditFormProps> = ({ userId, profile, onCancel, onSaved }) => {
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changedUsername = username !== profile.username;
  const status = useUsernameAvailability(changedUsername ? username : "");
  const usernameBad = changedUsername && (status === "invalid" || status === "taken");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError("Ad boş olamaz.");
      return;
    }
    if (usernameBad) {
      setError(status === "taken" ? "Bu kullanıcı adı alınmış. Başka bir tane dene." : HINT.invalid);
      return;
    }
    setSaving(true);
    try {
      const updated = await profileService.updateMyProfile(userId, {
        full_name: fullName,
        username,
        bio,
        skills,
      });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profil kaydedilemedi. Tekrar dene.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
      onSubmit={handleSubmit}
      aria-labelledby="profile-edit-title"
      className="glass-panel rounded-panel p-6 sm:p-8"
    >
      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar name={fullName || username} size="lg" />
        <div className="min-w-0 flex-1 space-y-4">
          <h1 id="profile-edit-title" className="font-display text-xl font-semibold tracking-heading text-foreground">
            Profili düzenle
          </h1>

          {error && <Alert tone="error">{error}</Alert>}

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Input
              isGlass
              label="Ad soyad"
              autoComplete="name"
              required
              maxLength={PROFILE_RULES.fullNameMax}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User className="size-4" />}
              className="h-11"
            />
            <Input
              isGlass
              label="Kullanıcı adı"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(normalizeUsernameInput(e.target.value))}
              leftIcon={<AtSign className="size-4" />}
              rightIcon={
                changedUsername && status === "checking" ? (
                  <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                ) : changedUsername && status === "available" ? (
                  <Check className="mr-2 size-4 text-success" aria-hidden="true" />
                ) : undefined
              }
              error={usernameBad ? HINT[status] : undefined}
              helperText={
                usernameBad
                  ? undefined
                  : changedUsername
                    ? HINT[status]
                    : "Değiştirirsen profil adresin de değişir."
              }
              className="h-11"
            />
          </div>

          <Textarea
            label="Hakkında"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={PROFILE_RULES.bioMax}
            showCount
            rows={3}
            placeholder="Ne üzerinde çalışmayı seversin? Hangi projelere katkı verebilirsin?"
          />

          <TagInput
            label="Yetenekler"
            value={skills}
            onChange={setSkills}
            max={PROFILE_RULES.skillsMax}
            maxLength={PROFILE_RULES.skillMax}
            placeholder="ör. React, Tasarım, Pazarlama"
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
              Vazgeç
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} loadingText="Kaydediliyor…">
              Kaydet
            </Button>
          </div>
        </div>
      </div>
    </motion.form>
  );
};
