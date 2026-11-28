import React, { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Alert, Button, Divider, Input } from "@/components/ui";
import { useAuth } from "@/context";
import type { AuthUser } from "@/types";
import { GoogleButton } from "./GoogleButton";
import { PasswordField } from "./PasswordField";

export interface LoginFormProps {
  onSuccess?: (user?: AuthUser) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const { login, loginWithOAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await login({ email, password });
      if (!res.success || !res.user) {
        setError(res.error || "Giriş yapılamadı. Bilgilerini kontrol edip tekrar dene.");
        return;
      }
      onSuccess?.(res.user);
    } catch {
      setError("Sunucuya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    const res = await loginWithOAuth("google").catch(() => ({ error: "Google ile giriş başlatılamadı." }));
    // Başarılıysa tarayıcı Google'a yönlenir; buraya yalnızca hata dönerse gelinir
    if (res.error) {
      setError(res.error);
      setGoogleLoading(false);
    }
  };

  const busy = isLoading || googleLoading;

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4">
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
        <PasswordField
          label="Şifre"
          autoComplete="current-password"
          required
          placeholder="Şifren"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-11"
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isLoading}
          loadingText="Giriş yapılıyor…"
          disabled={busy}
          rightIcon={<ArrowRight />}
        >
          Giriş yap
        </Button>
      </form>

      <Divider label="veya" />
      <GoogleButton isLoading={googleLoading} disabled={busy} onClick={handleGoogle} />
    </div>
  );
};
