"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export const Preview = ({
  content,
  children,
  containerClassName,
}: {
  content: React.ReactNode
  children: React.ReactNode
  containerClassName?: string
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const pointer = useRef({ x: 0, y: 0 })
  const hideTimer = useRef<number | undefined>(undefined)
  const contentRef = useRef<HTMLSpanElement>(null)
  const containerRef = useRef<HTMLSpanElement>(null)

  const position = () => {
    const card = contentRef.current
    const container = containerRef.current
    if (!card || !container) return
    const rect = container.getBoundingClientRect()
    const { x, y } = pointer.current
    const width = card.offsetWidth
    const height = card.offsetHeight
    const gap = 12
    const xOffset =
      x + gap + width > window.innerWidth ? x - width - gap : x + gap
    const yOffset =
      y + gap + height > window.innerHeight ? y - height - gap : y + gap
    card.style.translate = `${Math.max(gap, xOffset) - rect.left}px ${Math.max(gap, yOffset) - rect.top}px`
  }

  useLayoutEffect(() => {
    if (!isVisible || !contentRef.current) return
    position()
    const observer = new ResizeObserver(position)
    observer.observe(contentRef.current)
    return () => {
      observer.disconnect()
      window.clearTimeout(hideTimer.current)
    }
  }, [isVisible])

  const trackPointer = (event: React.PointerEvent<HTMLSpanElement>) => {
    pointer.current = { x: event.clientX, y: event.clientY }
    position()
  }

  return (
    <span
      ref={containerRef}
      className={cn("relative inline-block", containerClassName)}
      onPointerEnter={(event) => {
        window.clearTimeout(hideTimer.current)
        trackPointer(event)
        setIsVisible(true)
      }}
      onPointerMove={trackPointer}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") {
          hideTimer.current = window.setTimeout(() => setIsVisible(false), 2000)
        } else {
          setIsVisible(false)
        }
      }}
    >
      {children}

      {isVisible ? (
        <span
          ref={contentRef}
          className="pointer-events-none absolute top-0 left-0 z-50 max-h-[48vh] w-60 overflow-hidden rounded-md border border-transparent bg-white p-2 text-sm text-neutral-600 shadow-sm ring-1 shadow-black/5 ring-black/5 motion-safe:transition-[opacity,scale] motion-safe:duration-200 dark:bg-neutral-900 dark:text-neutral-400 dark:shadow-white/10 dark:ring-white/5 starting:scale-95 starting:opacity-0"
        >
          {content}
        </span>
      ) : null}
    </span>
  )
}
