import React from "react";

/**
 * Tüm UI bileşenlerinin paylaştığı temel prop arayüzü
 */
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

/**
 * Tasarım sistemi standart boyutları
 */
export type ComponentSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

/**
 * Tasarım sistemi standart varyantları
 */
export type ComponentVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "link";

/**
 * Tema modu
 */
export type ThemeMode = "light" | "dark" | "system";

/**
 * Durum yönetimi için genel sonuç modeli
 */
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: "idle" | "loading" | "success" | "error";
}

export type AppPage =
  | "login"
  | "register"
  | "explore"
  | "projects"
  | "dashboard"
  | "profile"
  | "project-detail";

export * from "./database";
export * from "./auth";
export * from "./project";
export * from "./team";

export * from "./projectIdea";
export * from "./projectPage";
