import React from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertTone = "error" | "success" | "info";

export interface AlertProps {
  tone?: AlertTone;
  children: React.ReactNode;
  className?: string;
}

const TONES: Record<AlertTone, { box: string; icon: React.ComponentType<{ className?: string }> }> = {
  error: { box: "bg-destructive/10 border-destructive/25 text-destructive", icon: AlertCircle },
  success: { box: "bg-success/10 border-success/25 text-success", icon: CheckCircle2 },
  info: { box: "bg-primary/10 border-primary/20 text-primary", icon: Info },
};

/**
 * Form ve panel içi bildirim. Hata "alert" (hemen okunur), diğerleri "status".
 *   <Alert tone="error">E-posta adresi veya şifre hatalı.</Alert>
 */
export const Alert: React.FC<AlertProps> = ({ tone = "error", children, className }) => {
  const { box, icon: Icon } = TONES[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2 rounded-lg border px-3 py-2.5 text-meta", box, className)}
    >
      <Icon className="mt-px size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </motion.div>
  );
};
