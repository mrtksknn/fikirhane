import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { BrandMark, ThemeToggle } from "@/components/ui";

/** Giriş yapmamış kullanıcı üst çubuğu: marka, tema, giriş ↔ kayıt geçişi */
export const GuestHeader: React.FC = () => {
  const { pathname } = useLocation();
  const onRegister = pathname.startsWith("/register");

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="glass-panel fixed inset-x-3 top-3 z-nav mx-auto flex h-14 max-w-desktop items-center justify-between rounded-panel px-3 sm:px-5 md:inset-x-6 md:top-4 md:h-16"
    >
      <Link to="/login" className="group relative z-10 flex items-center gap-2.5 rounded-lg" aria-label="FikirHane giriş sayfası">
        <BrandMark className="size-9 rounded-lg transition-transform duration-500 ease-soft-out group-hover:-rotate-6" />
        <span className="font-display text-lg font-semibold tracking-display text-foreground">FikirHane</span>
      </Link>

      <div className="relative z-10 flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <span aria-hidden="true" className="hidden h-5 w-px bg-hairline sm:block" />
        <p className="flex items-center gap-1.5 text-meta">
          <span className="hidden text-muted-foreground sm:inline">
            {onRegister ? "Zaten hesabın var mı?" : "Hesabın yok mu?"}
          </span>
          <Link
            to={onRegister ? "/login" : "/register"}
            className="rounded-md px-1 font-semibold text-primary hover:text-primary-hover hover:underline"
          >
            {onRegister ? "Giriş yap" : "Kayıt ol"}
          </Link>
        </p>
      </div>
    </motion.header>
  );
};
