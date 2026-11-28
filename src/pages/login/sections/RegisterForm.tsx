import React, { useMemo, useState } from "react";
import { ArrowRight, AtSign, Check, Loader2, Mail, MailCheck, User } from "lucide-react";
import { motion } from "framer-motion";
import { Alert, Button, Divider, Input } from "@/components/ui";
import { useAuth } from "@/context";
import { useUsernameAvailability, type UsernameStatus } from "@/hooks";
import { normalizeUsernameInput, suggestUsername } from "@/lib/username";
import { cn } from "@/lib/utils";
import { validatePassword } from "@/lib/password";
import type { AuthUser } from "@/types";
import { GoogleButton } from "./GoogleButton";
import { PasswordField } from "./PasswordField";

export interface RegisterFormProps {
  onSuccess?: (user?: AuthUser) => void;
  onGoToLogin: () => void;
}

/** Alan altındaki kısa ipucu (yan yana düzende dar alana sığar) */
const USERNAME_HINT: Record<UsernameStatus, string | null> = {
  idle: "Boşsa biz oluştururuz.",
  invalid: "3–20 karakter: a-z, 0-9, _",
  checking: "Kontrol ediliyor…",
  available: "Bu ad boşta.",
  taken: "Bu ad alınmış.",
  unknown: "Şu an kontrol edilemedi.",
};

/** Gönderimde gösterilen tam açıklama */
const USERNAME_ERROR: Partial<Record<UsernameStatus, string>> = {
  invalid: "Kullanıcı adı 3–20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi kullanılabilir.",
  taken: "Bu kullanıcı adı alınmış. Başka bir kullanıcı adı dene.",
};

const Criterion: React.FC<{ ok: boolean; children: React.ReactNode }> = ({ ok, children }) => (
  <li
    className={cn(
      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-micro font-medium transition-colors duration-200",
      ok ? "border-success/25 bg-success/10 text-success" : "border-hairline text-muted-foreground"
    )}
  >
    <Check className={cn("size-2.5", !ok && "opacity-30")} aria-hidden="true" />
    {children}
    <span className="sr-only">{ok ? " — tamam" : " — eksik"}</span>
  </li>
);

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSuccess, onGoToLogin }) => {
  const { register, loginWithOAuth } = useAuth();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const pw = useMemo(() => validatePassword(password), [password]);
  const usernameStatus = useUsernameAvailability(username);

  const handleNameChange = (value: string) => {
    setFullName(value);
    // Kullanıcı adı elle değiştirilmediyse addan öneri sürer
    if (!usernameEdited) setUsername(suggestUsername(value));
  };

  const handleUsernameChange = (value: string) => {
    setUsernameEdited(true);
    setUsername(normalizeUsernameInput(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (username && (usernameStatus === "invalid" || usernameStatus === "taken")) {
      setError(USERNAME_ERROR[usernameStatus] ?? null);
      return;
    }
    if (!pw.isValid) {
      setError("Şifren en az 8 karakter olmalı; harf ve rakam içermeli.");
      return;
    }
    if (!agree) {
      setError("Devam etmek için kullanım koşullarını ve gizlilik politikasını kabul etmelisin.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await register({ fullName, username: username || undefined, email, password, agreeTerms: agree });
      if (!res.success) {
        setError(res.error || "Hesap oluşturulamadı. Bilgilerini kontrol edip tekrar dene.");
        return;
      }
      if (res.needsEmailConfirmation) {
        setSentTo(email.trim());
        return;
      }
      if (res.user) onSuccess?.(res.user);
    } catch {
      setError("Sunucuya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    const res = await loginWithOAuth("google").catch(() => ({ error: "Google ile kayıt başlatılamadı." }));
    if (res.error) {
      setError(res.error);
      setGoogleLoading(false);
    }
  };

  if (sentTo) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-4 py-2 text-center"
        role="status"
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-tile border border-success/25 bg-success/10 text-success">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-semibold tracking-heading text-foreground">E-postanı kontrol et</h2>
          <p className="text-meta text-muted-foreground">
            <strong className="font-semibold text-foreground">{sentTo}</strong> adresine bir doğrulama bağlantısı
            gönderdik. Bağlantıya tıkladıktan sonra giriş yapabilirsin.
          </p>
        </div>
        <Button type="button" variant="secondary" fullWidth onClick={onGoToLogin}>
          Giriş ekranına dön
        </Button>
      </motion.div>
    );
  }

  const busy = isLoading || googleLoading;
  const usernameError = usernameStatus === "invalid" || usernameStatus === "taken";

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Ad ve kullanıcı adı: sm ve üstünde yan yana, telefonda alt alta */}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Input
            isGlass
            label="Ad soyad"
            autoComplete="name"
            required
            maxLength={80}
            placeholder="Adın ve soyadın"
            value={fullName}
            onChange={(e) => handleNameChange(e.target.value)}
            leftIcon={<User className="size-4" />}
            className="h-11"
          />

          <Input
            isGlass
            label="Kullanıcı adı"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            placeholder="kullanici_adi"
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            leftIcon={<AtSign className="size-4" />}
            rightIcon={
              usernameStatus === "checking" ? (
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              ) : usernameStatus === "available" ? (
                <Check className="mr-2 size-4 text-success" aria-hidden="true" />
              ) : undefined
            }
            error={usernameError ? USERNAME_HINT[usernameStatus] ?? undefined : undefined}
            helperText={usernameError ? undefined : USERNAME_HINT[usernameStatus] ?? undefined}
            className="h-11"
          />
        </div>

        <Input
          isGlass
          label="E-posta"
          type="email"
          autoComplete="email"
          required
          placeholder="ornek@eposta.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="size-4" />}
          className="h-11"
        />

        <div className="space-y-2">
          <PasswordField
            label="Şifre"
            autoComplete="new-password"
            required
            placeholder="En az 8 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11"
          />
          <ul className="flex flex-wrap items-center gap-1.5" aria-label="Şifre kuralları">
            <Criterion ok={pw.hasMinLength}>8+ karakter</Criterion>
            <Criterion ok={pw.hasLetter}>Harf</Criterion>
            <Criterion ok={pw.hasNumber}>Rakam</Criterion>
          </ul>
        </div>

        <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs leading-snug text-muted-foreground">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 cursor-pointer rounded"
          />
          Kullanım koşullarını ve gizlilik politikasını kabul ediyorum.
        </label>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isLoading}
          loadingText="Hesap oluşturuluyor…"
          disabled={busy}
          rightIcon={<ArrowRight />}
        >
          Hesap oluştur
        </Button>
      </form>

      <Divider label="veya" />
      <GoogleButton isLoading={googleLoading} disabled={busy} onClick={handleGoogle} />
    </div>
  );
};
