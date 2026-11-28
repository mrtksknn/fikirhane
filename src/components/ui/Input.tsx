import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isGlass?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      disabled,
      isGlass = false,
      id,
      ...props
    },
    ref
  ) => {
    const autoId = React.useId();
    const inputId = id || autoId;
    const messageId = `${inputId}-message`;
    const hasMessage = Boolean(error || helperText);

    return (
      <div className="w-full flex flex-col space-y-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-foreground select-none"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3 flex items-center pointer-events-none text-muted-foreground">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type={type}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={hasMessage ? messageId : undefined}
            className={cn(
              "flex h-10 w-full rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/75",
              isGlass
                ? "glass-field"
                : "bg-background/60 border border-border transition-all duration-200 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20",
              leftIcon && "pl-9",
              rightIcon && "pr-11",
              error && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-1.5 flex items-center text-muted-foreground">
              {rightIcon}
            </div>
          )}
        </div>

        {error ? (
          <span id={messageId} className="text-xs font-medium text-destructive">{error}</span>
        ) : helperText ? (
          <span id={messageId} className="text-xs text-muted-foreground">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
