import React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  /** maxLength verilirse sağ altta "120 / 300" sayacı gösterilir */
  showCount?: boolean;
}

/** Cam çok satırlı alan. Hata / yardım metni ekran okuyucuya bağlıdır. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, showCount, maxLength, value, id, rows = 4, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = id || autoId;
    const messageId = `${fieldId}-message`;
    const length = typeof value === "string" ? value.length : 0;
    const message = error || helperText;

    return (
      <div className="flex w-full flex-col space-y-1.5 text-left">
        {label && (
          <label htmlFor={fieldId} className="select-none text-xs font-medium text-foreground">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          value={value}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "glass-field w-full resize-y rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/75",
            error && "border-destructive",
            className
          )}
          {...props}
        />
        {(message || (showCount && maxLength)) && (
          <div className="flex items-start justify-between gap-3 text-xs">
            {message ? (
              <span id={messageId} className={error ? "font-medium text-destructive" : "text-muted-foreground"}>
                {message}
              </span>
            ) : (
              <span />
            )}
            {showCount && maxLength && (
              <span className={cn("shrink-0 tabular-nums", length >= maxLength ? "text-warning" : "text-muted-foreground")}>
                {length} / {maxLength}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
