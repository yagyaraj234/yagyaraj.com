"use client"

import { useRef, useState, useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { Crown } from "lucide-react"
import { cn } from "@/lib/utils"
import { runTakeover, warmTakeover } from "./takeover"
import {
  DOOMSDAY_THEME,
  applyThemeClass,
  readPreviousTheme,
  rememberPreviousTheme,
} from "./theme"

const subscribeNever = (): (() => void) => () => {}
const isClient = (): boolean => true
const isServer = (): boolean => false

export default function DoomsdayToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const mounted = useSyncExternalStore(subscribeNever, isClient, isServer)
  const [busy, setBusy] = useState<boolean>(false)

  const isDoom = mounted && resolvedTheme === DOOMSDAY_THEME
  const label = isDoom ? "Leave doomsday mode" : "Enter doomsday mode"

  const toggle = async (): Promise<void> => {
    const button = buttonRef.current
    if (!button || busy) return

    const rect = button.getBoundingClientRect()
    const origin = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }

    let next: string
    if (isDoom) {
      next = readPreviousTheme()
    } else {
      rememberPreviousTheme(theme)
      next = DOOMSDAY_THEME
    }

    setBusy(true)
    try {
      // Only the class swap happens while the browser holds the frame for
      // the snapshot. Telling next-themes (which re-renders React and runs
      // its transition-disabling style flush) waits until the animation is
      // over, so none of that work lands in the middle of it.
      await runTakeover({
        origin,
        direction: isDoom ? "exit" : "enter",
        apply: () => applyThemeClass(next),
      })
    } finally {
      setTheme(next)
      setBusy(false)
    }
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      aria-pressed={isDoom}
      title={label}
      disabled={busy}
      onClick={toggle}
      onPointerEnter={warmTakeover}
      onFocus={warmTakeover}
      className={cn(
        "grid size-8 place-items-center rounded-full text-zinc-500 transition-colors hover:bg-white hover:text-zinc-900 hover:shadow-sm disabled:cursor-wait dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white",
        "doom:text-[#39ff14]! doom:hover:bg-[#0b160a]! doom:hover:text-[#d4ffc4]!"
      )}
    >
      <Crown
        aria-hidden="true"
        className={cn("size-3.5", isDoom && "fill-current")}
      />
    </button>
  )
}
