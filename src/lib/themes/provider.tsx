"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/stores/settingsStore";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSettingsStore((s) => s.theme);
  const fontFamily = useSettingsStore((s) => s.fontFamily);

  useEffect(() => {
    const root = document.documentElement;
    const c = theme.colors;
    root.style.setProperty("--color-bg", c.bg);
    root.style.setProperty("--color-bg-secondary", c.bgSecondary);
    root.style.setProperty("--color-text", c.text);
    root.style.setProperty("--color-text-secondary", c.textSecondary);
    root.style.setProperty("--color-accent", c.accent);
    root.style.setProperty("--color-error", c.error);
    root.style.setProperty("--color-correct", c.correct);
    root.style.setProperty("--color-caret", c.caret);
    root.style.setProperty("--color-border", c.border);
    root.style.setProperty("--font-typing", fontFamily);
  }, [theme, fontFamily]);

  return <>{children}</>;
}
