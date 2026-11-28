import { useEffect, useState } from "react";
import { profileService } from "@/services";
import { isValidUsername } from "@/lib/username";

export type UsernameStatus = "idle" | "invalid" | "checking" | "available" | "taken" | "unknown";

/**
 * Kullanıcı adı boşta mı? Yazma durduktan 400 ms sonra tek istek atar;
 * eski istekler yok sayılır (yarış durumu yok). Geçersiz biçim ağa gitmez.
 * "unknown": sunucuya ulaşılamadı — kayıt engellenmez, sunucu yine de tekil ad üretir.
 */
export function useUsernameAvailability(username: string, delayMs = 400): UsernameStatus {
  const [status, setStatus] = useState<UsernameStatus>("idle");

  useEffect(() => {
    if (!username) {
      setStatus("idle");
      return;
    }
    if (!isValidUsername(username)) {
      setStatus("invalid");
      return;
    }

    let cancelled = false;
    setStatus("checking");
    const timer = window.setTimeout(async () => {
      try {
        const available = await profileService.isUsernameAvailable(username);
        if (!cancelled) setStatus(available ? "available" : "taken");
      } catch {
        if (!cancelled) setStatus("unknown");
      }
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, delayMs]);

  return status;
}
