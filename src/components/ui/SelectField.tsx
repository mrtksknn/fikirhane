import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label: string;
  options: { value: string; label: string }[];
  helperText?: string;
}

/**
 * Cam görünümlü yerel <select>. Form içinde seçim için (klavye, mobil ve ekran okuyucu
 * tarayıcının kendi davranışını alır). Araç çubuğu menüleri için DropdownSelect.
 */
export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, options, helperText, id, className, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = id || autoId;
    const helpId = `${fieldId}-help`;
    return (
      <div className="flex w-full flex-col space-y-1.5 text-left">
        <label htmlFor={fieldId} className="select-none text-xs font-medium text-foreground">
          {label}
        </label>
        <div className="relative">
          <select
            ref={ref}
            id={fieldId}
            aria-describedby={helperText ? helpId : undefined}
            className={cn(
              "glass-field h-10 w-full cursor-pointer appearance-none rounded-lg pl-3 pr-9 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-60",
              className
            )}
            {...props}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        {helperText && (
          <span id={helpId} className="text-xs text-muted-foreground">
            {helperText}
          </span>
        )}
      </div>
    );
  }
);
SelectField.displayName = "SelectField";
