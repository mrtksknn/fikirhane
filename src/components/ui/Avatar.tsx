import React from "react";
import { cn } from "@/lib/utils";

/** "Mert Keskin" → "MK" */
export const initialsOf = (name?: string) =>
  (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("tr"))
    .join("") || "?";

export interface AvatarProps {
  name?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  /** Ekran okuyucuya adı söyler (yalnız avatar gösterildiğinde) */
  labelled?: boolean;
}

const SIZES = {
  xs: "size-5 text-micro",
  sm: "size-6 text-micro",
  md: "size-8 text-caption",
  lg: "size-16 text-xl",
};

/** Baş harf avatarı — kobalt marka yüzeyi (components.css → .brand-surface) */
export const Avatar: React.FC<AvatarProps> = ({ name, size = "sm", className, labelled }) => (
  <span
    className={cn(
      "brand-surface inline-flex items-center justify-center rounded-full font-semibold text-primary-foreground shrink-0 select-none",
      SIZES[size],
      className
    )}
    title={name}
    role={labelled ? "img" : undefined}
    aria-label={labelled ? name : undefined}
    aria-hidden={labelled ? undefined : true}
  >
    {initialsOf(name)}
  </span>
);

/** Üst üste binen avatar dizisi; sığmayanlar "+N" olur */
export const AvatarStack: React.FC<{ names: string[]; max?: number; size?: AvatarProps["size"] }> = ({
  names,
  max = 4,
  size = "sm",
}) => {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex items-center -space-x-0.5" role="list" aria-label={names.join(", ")}>
      {shown.map((n, i) => (
        <span role="listitem" key={n + i} className="rounded-full ring-1 ring-background">
          <Avatar name={n} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span
          role="listitem"
          className={cn(
            "inline-flex items-center justify-center rounded-full ring-1 ring-background bg-muted text-muted-foreground font-semibold",
            SIZES[size]
          )}
        >
          +{rest}
        </span>
      )}
    </div>
  );
};
