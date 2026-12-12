import React, { useMemo } from "react";
import { parseDescription } from "@/lib/description";
import { cn } from "@/lib/utils";

/** Açıklama metni: paragraflar ve "•" satırlarından kurulan basit liste */
export const DescriptionText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const blocks = useMemo(() => parseDescription(text), [text]);
  return (
    <div className={cn("space-y-2", className)}>
      {blocks.map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-muted-foreground">
            {b.items.map((it, j) => (
              <li key={j}>{it}</li>
            ))}
          </ul>
        )
      )}
    </div>
  );
};
