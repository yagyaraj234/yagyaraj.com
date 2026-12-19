export const DOOMSDAY_THEME = "doomsday"
export const THEMES: string[] = ["light", "dark", DOOMSDAY_THEME]

/** Where the theme to return to after doomsday mode is remembered. */
export const PREVIOUS_THEME_KEY = "doomsday:previous-theme"

const RESTORABLE = new Set(["light", "dark", "system"])

export function readPreviousTheme(): string {
  try {
    const stored = window.localStorage.getItem(PREVIOUS_THEME_KEY)
    return stored && RESTORABLE.has(stored) ? stored : "light"
  } catch {
    // Storage can be unavailable (private mode, blocked cookies).
    return "light"
  }
}

export function rememberPreviousTheme(theme: string | undefined): void {
  if (!theme || !RESTORABLE.has(theme)) return
  try {
    window.localStorage.setItem(PREVIOUS_THEME_KEY, theme)
  } catch {
    // Not fatal: exiting doomsday falls back to the light theme.
  }
}

/**
 * Writes the theme class onto <html> right away, the same way next-themes
 * does with `attribute="class"`. The view transition snapshots the DOM as
 * soon as its callback returns, so we cannot wait for next-themes' effect.
 */
export function applyThemeClass(theme: string): void {
  const resolved =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme
  const root = document.documentElement
  root.classList.remove(...THEMES)
  root.classList.add(resolved)
  root.style.colorScheme = resolved === "light" ? "light" : "dark"
}
