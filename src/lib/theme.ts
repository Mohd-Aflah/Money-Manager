export type Theme = "light" | "dark" | "system";

export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return theme;
}

export function applyTheme(theme: Theme) {
  const resolved = resolveTheme(theme);
  document.documentElement.setAttribute("data-theme", resolved);
  localStorage.setItem("mm_theme", theme);
}

export function initTheme(): Theme {
  const stored = (localStorage.getItem("mm_theme") as Theme) ?? "system";
  applyTheme(stored);
  // Watch system preference changes
  if (stored === "system") {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => applyTheme("system"));
  }
  return stored;
}

export function getStoredTheme(): Theme {
  return (localStorage.getItem("mm_theme") as Theme) ?? "system";
}
