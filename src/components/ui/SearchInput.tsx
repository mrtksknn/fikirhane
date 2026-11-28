import React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  size?: "sm" | "md";
  className?: string;
  inputClassName?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      placeholder = "Fikir veya anahtar kelime ara...",
      size = "sm",
      className,
      inputClassName,
      ...props
    },
    ref
  ) => {
    const handleClear = () => {
      onChange("");
      onClear?.();
    };

    return (
      <div className={cn("relative flex items-center w-full", className)}>
        {/* Arama İkonu */}
        <Search
          className={cn(
            "text-muted-foreground absolute left-3 pointer-events-none shrink-0",
            size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"
          )}
        />

        {/* Input */}
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "w-full rounded-xl",
            "glass-field", // components.css
            "text-foreground placeholder:text-muted-foreground/75",
            size === "sm" && "pl-8 pr-8 py-1.5 text-xs",
            size === "md" && "pl-9 pr-9 py-2 text-xs sm:text-sm",
            inputClassName
          )}
          {...props}
        />

        {/* Temizle Butonu (Yazı varsa) */}
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 p-1 rounded-full text-muted-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
            aria-label="Aramayı temizle"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";
