import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ComponentSize, ComponentVariant } from "@/types";

/**
 * FikirHane Button — sistemdeki tüm eylem butonlarının tek standardı.
 *
 * VARYANT (60-30-10 ile eşleşir)
 *   primary      10 · Kıvılcım — sayfa/panel başına TEK ana eylem
 *   secondary    30 · Kobalt  — ikincil eylem ("Filtreleri temizle", "Kayıt ol")
 *   outline      60 · Porselen cam — nötr eylem (OAuth, "Tekrar dene")
 *   ghost        60 · zeminsiz — araç çubuğu, menü, ikon butonları
 *   destructive  durum       — geri alınamaz eylemler
 *   link         metin içi eylem
 *
 * BOYUT
 *   sm 32px · md 40px (varsayılan) · lg 44px · icon 40×40 · icon-sm 32×32
 *   İkonlar boyuta göre otomatik ölçülür; ikon bileşenine boyut vermeye gerek yok.
 *   icon / icon-sm kullanırken `aria-label` zorunludur.
 *
 * ÖRNEKLER
 *   <Button leftIcon={<Plus />}>Yeni proje</Button>
 *   <Button variant="secondary" size="sm">Filtreleri temizle</Button>
 *   <Button variant="ghost" size="icon-sm" aria-label="Seçenekler"><MoreVertical /></Button>
 *   <Button isLoading loadingText="Kaydediliyor…" fullWidth>Kaydet</Button>
 */
export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ComponentVariant;
  size?: ComponentSize;
  /** Yükleniyor: buton kilitlenir, sol ikon yerine dönen gösterge çıkar */
  isLoading?: boolean;
  /** Yüklenirken gösterilecek metin (verilmezse mevcut metin kalır) */
  loadingText?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Bulunduğu alanı tam genişlikte kaplar */
  fullWidth?: boolean;
  children?: React.ReactNode;
}

const variantStyles: Record<ComponentVariant, string> = {
  // 10 · Kıvılcım: gradyan, iç ışık, üzerinden geçen parıltı (components.css → .btn-spark)
  primary:
    "btn-spark bg-cta text-cta-foreground font-semibold",
  secondary:
    "bg-primary-soft text-primary border border-primary/20 hover:bg-primary/15 hover:border-primary/35 hover:-translate-y-px",
  outline:
    "glass-control text-foreground hover:-translate-y-px",
  ghost:
    "bg-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/5",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  link:
    "bg-transparent text-primary underline-offset-4 hover:underline hover:text-primary-hover !h-auto !px-0",
};

const sizeStyles: Record<ComponentSize, string> = {
  sm: "h-8 px-3 gap-1.5 rounded-lg text-meta [&_svg]:size-3.5",
  md: "h-10 px-4 gap-2 rounded-xl text-sm [&_svg]:size-4",
  lg: "h-11 px-5 gap-2 rounded-xl text-body [&_svg]:size-4.5",
  icon: "h-10 w-10 rounded-xl [&_svg]:size-4.5",
  "icon-sm": "h-8 w-8 rounded-lg [&_svg]:size-4",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isInteractionDisabled = disabled || isLoading;
    const isIconOnly = size === "icon" || size === "icon-sm";
    const label = isLoading && loadingText ? loadingText : children;

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isInteractionDisabled}
        aria-busy={isLoading || undefined}
        whileTap={isInteractionDisabled ? undefined : { scale: 0.96 }}
        transition={{ type: "spring", stiffness: 600, damping: 30 }}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none cursor-pointer",
          "font-medium leading-none [&_svg]:shrink-0",
          "transition-control duration-200 ease-soft-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50",
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          leftIcon && <span className="inline-flex" aria-hidden="true">{leftIcon}</span>
        )}

        {isIconOnly ? (!isLoading && children) : label && <span>{label}</span>}

        {!isLoading && rightIcon && (
          <span className="inline-flex" aria-hidden="true">{rightIcon}</span>
        )}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
