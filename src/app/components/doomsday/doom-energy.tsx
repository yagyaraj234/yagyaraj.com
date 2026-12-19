"use client"

import { useEffect, useRef } from "react"
import { useTheme } from "next-themes"
import { useReducedMotion } from "motion/react"
import { DOOMSDAY_THEME } from "./theme"

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

const MAX_PARTICLES = 160

/**
 * Lightning green flare for doomsday mode: glowing streaks with white-hot
 * cores fly off the cursor (or finger). Renders nothing outside doomsday
 * mode or under reduced motion, and the loop sleeps while nothing is moving.
 */
export function DoomEnergy() {
  const { resolvedTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  if (resolvedTheme !== DOOMSDAY_THEME || reduceMotion) return null
  return <EnergyCanvas />
}

function EnergyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const particles: Particle[] = []
    let width = 0
    let height = 0
    let raf = 0
    let last = 0
    let pointer: { x: number; y: number } | null = null

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const add = (p: Particle): void => {
      if (particles.length >= MAX_PARTICLES) return
      particles.push(p)
    }

    const emitStreaks = (
      x: number,
      y: number,
      dx: number,
      dy: number
    ): void => {
      const count = Math.min(3, 1 + Math.floor(Math.hypot(dx, dy) / 14))
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 0.6 + Math.random() * 2.2
        const maxLife = 380 + Math.random() * 420
        add({
          x,
          y,
          vx: Math.cos(angle) * speed - dx * 0.05,
          vy: Math.sin(angle) * speed - dy * 0.05,
          life: maxLife,
          maxLife,
          size: 0.7 + Math.random() * 1.3,
        })
      }
      wake()
    }

    const onPointerMove = (event: PointerEvent): void => {
      const { clientX: x, clientY: y } = event
      const dx = pointer ? x - pointer.x : 0
      const dy = pointer ? y - pointer.y : 0
      pointer = { x, y }
      emitStreaks(x, y, dx, dy)
    }

    const onPointerDown = (event: PointerEvent): void => {
      pointer = { x: event.clientX, y: event.clientY }
      for (let i = 0; i < 5; i++) emitStreaks(pointer.x, pointer.y, 0, 0)
    }

    const onPointerLeave = (): void => {
      pointer = null
    }

    const frame = (now: number): void => {
      const dt = last ? Math.min(40, now - last) : 16.67
      last = now
      const k = dt / 16.67

      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = "lighter"
      ctx.lineCap = "round"

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life -= dt
        if (p.life <= 0) {
          particles[i] = particles[particles.length - 1]
          particles.pop()
          continue
        }

        p.vx *= 0.955
        p.vy *= 0.955
        p.x += p.vx * k
        p.y += p.vy * k

        const a = Math.max(0, p.life / p.maxLife)
        const tx = p.x - p.vx * 5
        const ty = p.y - p.vy * 5

        // Bloom pass, then a bright core.
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(p.x, p.y)
        ctx.strokeStyle = `rgba(57, 255, 20, ${a * 0.28})`
        ctx.lineWidth = p.size * 5
        ctx.stroke()
        ctx.strokeStyle = `rgba(230, 255, 220, ${a * 0.95})`
        ctx.lineWidth = p.size
        ctx.stroke()
      }

      ctx.globalCompositeOperation = "source-over"
      // Sleep once the last streak has faded; the next pointer move wakes it.
      raf = particles.length > 0 ? requestAnimationFrame(frame) : 0
    }

    function wake(): void {
      if (raf || document.hidden) return
      last = 0
      raf = requestAnimationFrame(frame)
    }

    const onVisibility = (): void => {
      if (document.hidden) {
        cancelAnimationFrame(raf)
        raf = 0
      } else {
        wake()
      }
    }

    resize()
    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerdown", onPointerDown, { passive: true })
    document.documentElement.addEventListener("pointerleave", onPointerLeave)
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerdown", onPointerDown)
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave
      )
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 [contain:strict]"
    />
  )
}
