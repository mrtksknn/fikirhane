import React from "react";
import { cn } from "@/lib/utils";

/**
 * Uygulama içi sayfa çerçevesi (yeni sayfalar için). Mobilde üst çubuğun altından,
 * masaüstünde menünün yanından başlar; içerik en çok 1176px.
 */
export const PageContainer: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <div className={cn("mx-auto w-full max-w-desktop px-4 pb-8 pt-20 sm:px-6 md:pt-8", className)}>{children}</div>
);
