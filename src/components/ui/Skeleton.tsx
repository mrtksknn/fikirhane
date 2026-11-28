import React from "react";
import { cn } from "@/lib/utils";

/**
 * FikirHane iskelet (skeleton) sistemi.
 *
 * Kurallar
 *  - İskelet, yerine geçeceği gerçek bileşenle AYNI ölçülerde çizilir;
 *    içerik geldiğinde sayfa zıplamaz.
 *  - Işık geçişi ve gecikmeli beliriş components.css → `.skeleton` içinde.
 *  - Ekran okuyucular için kapsayıcıya <SkeletonGroup label="..."> kullanın.
 *
 * Örnek
 *   <SkeletonGroup label="Projeler yükleniyor">
 *     <Skeleton shape="circle" className="size-8" />
 *     <SkeletonText lines={2} />
 *   </SkeletonGroup>
 */

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** rect: köşeli blok · pill: tam yuvarlak uçlu · circle: daire */
  shape?: "rect" | "pill" | "circle";
  /** false: ışık geçişi olmadan sabit blok */
  animate?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  shape = "rect",
  animate = true,
  ...props
}) => (
  <div
    aria-hidden="true"
    className={cn(
      animate ? "skeleton" : "bg-skeleton",
      shape === "rect" && "rounded-md",
      shape === "pill" && "rounded-full",
      shape === "circle" && "rounded-full",
      className
    )}
    {...props}
  />
);

export interface SkeletonTextProps {
  lines?: number;
  /** Satır yüksekliği (Tailwind sınıfı) */
  lineClassName?: string;
  className?: string;
}

/** Paragraf iskeleti: son satır doğal görünmesi için kısa biter */
export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 2,
  lineClassName = "h-3",
  className,
}) => (
  <div className={cn("space-y-2", className)} aria-hidden="true">
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={cn(lineClassName, i === lines - 1 && lines > 1 ? "w-3/5" : "w-full")}
      />
    ))}
  </div>
);

export interface SkeletonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Ekran okuyucuya söylenecek yükleme metni */
  label: string;
}

/** Yükleme bölgesi: aria-busy + gizli durum metni */
export const SkeletonGroup: React.FC<SkeletonGroupProps> = ({
  label,
  children,
  ...props
}) => (
  <div role="status" aria-busy="true" aria-live="polite" {...props}>
    <span className="sr-only">{label}</span>
    {children}
  </div>
);
