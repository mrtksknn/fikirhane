import React from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  /** Bir ya da iki buton */
  action?: React.ReactNode;
  className?: string;
}

/**
 * Boş liste / henüz içerik yok durumu. Ne olduğunu ve ne yapılacağını söyler.
 *   <EmptyState icon={FolderKanban} title="Henüz projen yok" action={<Button>Proje oluştur</Button>} />
 */
export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action, className }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    className={cn("glass-panel flex flex-col items-center rounded-panel px-6 py-12 text-center", className)}
  >
    <span className="relative z-10 mb-4 flex size-12 items-center justify-center rounded-tile bg-primary-soft text-primary">
      <Icon className="size-6" aria-hidden="true" />
    </span>
    <h2 className="relative z-10 font-display text-xl font-semibold tracking-heading text-foreground">{title}</h2>
    {description && (
      <p className="relative z-10 mt-2 max-w-measure-tight text-sm text-muted-foreground">{description}</p>
    )}
    {action && <div className="relative z-10 mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
  </motion.div>
);
