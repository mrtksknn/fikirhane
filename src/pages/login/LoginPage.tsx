import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import type { AuthUser } from "@/types";
import { AuthHero, LoginForm, RegisterForm } from "./sections";

export interface LoginPageProps {
  authMode?: "login" | "register";
  onNavigate?: (page: string) => void;
  onSuccess?: (user?: AuthUser) => void;
}

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

const CARD_COPY = {
  login: {
    title: "Giriş yap",
    description: "Projelerine ve ekibine kaldığın yerden devam et.",
    switchText: "Hesabın yok mu?",
    switchAction: "Kayıt ol",
  },
  register: {
    title: "Hesap oluştur",
    description: "Bir dakikadan kısa sürer.",
    switchText: "Zaten hesabın var mı?",
    switchAction: "Giriş yap",
  },
} as const;

/**
 * Giriş / Kayıt — aynı sayfanın iki hali (adres: /login, /register).
 * Masaüstünde solda sahne (başlık + ürün önizlemesi), sağda cam form.
 * Mobilde form önce gelir: sayfanın asıl işi giriş yapmak.
 */
export const LoginPage: React.FC<LoginPageProps> = ({ authMode = "login", onNavigate, onSuccess }) => {
  const copy = CARD_COPY[authMode];
  const other = authMode === "login" ? "register" : "login";

  return (
    <div className="flex w-full flex-1 items-center px-4 pb-10 pt-24 sm:px-6 lg:pt-28">
      {/* Cam dışındaki başlık için okunabilirlik perdesi (components.css → .backdrop-scrim) */}
      <div aria-hidden="true" className="backdrop-scrim pointer-events-none fixed inset-0 -z-10" />

      <div className="mx-auto grid w-full max-w-desktop grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <AuthHero mode={authMode} className="mx-auto max-w-xl lg:mx-0" />

        <motion.div
          initial={{ opacity: 0, x: 20, filter: "blur(6px)" }}
          animate={{ opacity: 1, x: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          transition={{ duration: 0.55, delay: 0.16, ease: EASE }}
          className="order-first mx-auto w-full max-w-form lg:order-none lg:mr-0"
        >
          <Card isGlass className="rounded-panel">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={authMode}
                initial={{ opacity: 0, x: authMode === "register" ? 16 : -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: authMode === "register" ? -16 : 16 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <CardHeader className="relative z-10 space-y-1 pb-4">
                  <CardTitle className="text-2xl font-semibold tracking-heading text-foreground">{copy.title}</CardTitle>
                  <CardDescription>{copy.description}</CardDescription>
                </CardHeader>

                <CardContent className="relative z-10">
                  {authMode === "login" ? (
                    <LoginForm onSuccess={onSuccess} />
                  ) : (
                    <RegisterForm onSuccess={onSuccess} onGoToLogin={() => onNavigate?.("login")} />
                  )}
                </CardContent>

                <div className="relative z-10 flex items-center justify-center gap-1 border-t border-hairline px-6 py-4 text-meta text-muted-foreground">
                  {copy.switchText}
                  <Button variant="link" size="sm" onClick={() => onNavigate?.(other)}>
                    {copy.switchAction}
                  </Button>
                </div>
              </motion.div>
            </AnimatePresence>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
