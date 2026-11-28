import React from "react";
import { cn } from "@/lib/utils";

/** Misafir sayfalarının alt bilgisi. Uygulama içinde (kabukta) gösterilmez. */
export const Footer: React.FC<{ className?: string }> = ({ className }) => (
  <footer
    className={cn(
      "glass-panel relative z-10 mx-3 mb-3 mt-auto rounded-panel py-3 md:mx-6 md:mb-4",
      "lg:mx-auto lg:w-full lg:max-w-desktop",
      className
    )}
  >
    <div className="relative z-10 flex flex-col items-center justify-between gap-1 px-4 text-meta text-muted-foreground sm:flex-row sm:px-6">
      <p>© 2026 FikirHane · Her gün biraz daha ileri.</p>
      <p>Fikirden projeye, ekiple birlikte.</p>
    </div>
  </footer>
);
