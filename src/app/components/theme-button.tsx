"use client"
import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"

export default function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <button
      type="button"
      aria-label="Switch color theme"
      title="Switch color theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="-m-2 grid size-8 place-items-center text-(--color-text-secondary) hover:text-(--color-text-primary)"
    >
      <SunIcon aria-hidden="true" className="hidden size-3.5 dark:block" />
      <MoonIcon aria-hidden="true" className="size-3.5 dark:hidden" />
    </button>
  )
}
