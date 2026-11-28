import React, { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TagInputProps {
  label?: string;
  value: string[];
  onChange: (next: string[]) => void;
  /** En çok etiket sayısı */
  max?: number;
  /** Etiket başına en çok karakter */
  maxLength?: number;
  placeholder?: string;
  helperText?: string;
  id?: string;
}

/**
 * Etiket girişi (yetenekler, proje etiketleri). Enter ya da virgül ekler,
 * boş alanda Backspace sonuncuyu siler. Aynı etiket (büyük/küçük harf farkı
 * gözetmeden) ikinci kez eklenmez.
 */
export const TagInput: React.FC<TagInputProps> = ({
  label,
  value,
  onChange,
  max = 15,
  maxLength = 30,
  placeholder = "Yaz ve Enter'a bas",
  helperText,
  id,
}) => {
  const autoId = React.useId();
  const inputId = id || autoId;
  const helpId = `${inputId}-help`;
  const [draft, setDraft] = useState("");
  const full = value.length >= max;

  const add = (raw: string) => {
    const tag = raw.trim().slice(0, maxLength);
    if (!tag || full) return;
    if (value.some((t) => t.toLocaleLowerCase("tr") === tag.toLocaleLowerCase("tr"))) {
      setDraft("");
      return;
    }
    onChange([...value, tag]);
    setDraft("");
  };

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && !draft && value.length > 0) {
      remove(value.length - 1);
    }
  };

  return (
    <div className="flex w-full flex-col space-y-1.5 text-left">
      {label && (
        <label htmlFor={inputId} className="select-none text-xs font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="glass-field flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg px-2 py-1.5 focus-within:border-primary">
        {value.map((tag, i) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md border border-primary/20 bg-primary-soft py-0.5 pl-2 pr-1 text-xs font-medium text-primary"
          >
            {tag}
            <button
              type="button"
              onClick={() => remove(i)}
              className="rounded p-0.5 text-primary/70 transition-colors hover:bg-primary/10 hover:text-primary"
              aria-label={`${tag} etiketini kaldır`}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(",", ""))}
          onKeyDown={handleKeyDown}
          onBlur={() => add(draft)}
          disabled={full}
          maxLength={maxLength}
          placeholder={full ? `En fazla ${max}` : value.length === 0 ? placeholder : ""}
          aria-describedby={helpId}
          className={cn(
            "min-w-24 flex-1 bg-transparent px-1 py-1 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none",
            full && "cursor-not-allowed"
          )}
        />
      </div>
      <span id={helpId} className="text-xs text-muted-foreground">
        {helperText ?? `Enter ya da virgülle ekle · ${value.length}/${max}`}
      </span>
    </div>
  );
};
