"use client"

import { useRef, useState, useSyncExternalStore } from "react"
import { flushSync } from "react-dom"
import { useTheme } from "next-themes"
import { Crown } from "lucide-react"
import { cn } from "@/lib/utils"
import { runTakeover } from "./takeover"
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
      await runTakeover({
        origin,
        direction: isDoom ? "exit" : "enter",
        apply: () => {
          applyThemeClass(next)
          flushSync(() => setTheme(next))
        },
      })
    } finally {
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
      className={cn(
        "grid size-8 place-items-center rounded-full text-zinc-500 transition-colors hover:bg-white hover:text-zinc-900 hover:shadow-sm disabled:cursor-wait dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white",
        "doom:text-[#39e46f]! doom:hover:bg-[#0f1d14]! doom:hover:text-[#8dffb0]!"
      )}
    >
      <Crown
        aria-hidden="true"
        className={cn("size-3.5", isDoom && "fill-current")}
      />
    </button>
  )
}
