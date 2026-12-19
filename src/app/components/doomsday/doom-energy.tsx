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
  /** Flames rise and flicker off the floor; streaks fly off the cursor. */
  flame: boolean
  seed: number
}

const MAX_PARTICLES = 220
const FLAME_INTERVAL_MS = 90

/**
 * Green energy for doomsday mode: glowing streaks fly off the cursor (or
 * finger), and small flames flicker up from the rune floor at the bottom of
 * the screen. Renders nothing outside doomsday mode or under reduced motion.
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
    let flameClock = 0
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
          flame: false,
          seed: Math.random() * 100,
        })
      }
    }

    const emitFlame = (): void => {
      const maxLife = 700 + Math.random() * 900
      add({
        x: Math.random() * width,
        y: height * (0.78 + Math.random() * 0.22),
        vx: (Math.random() - 0.5) * 0.15,
        vy: -(0.25 + Math.random() * 0.55),
        life: maxLife,
        maxLife,
        size: 0.8 + Math.random() * 1.6,
        flame: true,
        seed: Math.random() * 100,
      })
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

      flameClock += dt
      while (flameClock > FLAME_INTERVAL_MS) {
        flameClock -= FLAME_INTERVAL_MS
        emitFlame()
      }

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

        if (p.flame) {
          p.x += (p.vx + Math.sin(now / 240 + p.seed) * 0.2) * k
          p.y += p.vy * k
        } else {
          p.vx *= 0.955
          p.vy *= 0.955
          p.x += p.vx * k
          p.y += p.vy * k
        }

        const fade = p.life / p.maxLife
        const flicker = p.flame
          ? 0.55 + 0.45 * Math.sin(now / 55 + p.seed * 7)
          : 1
        const a = Math.max(0, fade * flicker)
        const trail = p.flame ? 6 + p.size * 3 : 5
        const tx = p.flame ? p.x : p.x - p.vx * trail
        const ty = p.flame ? p.y + trail : p.y - p.vy * trail

        // Bloom pass, then a bright core.
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(p.x, p.y)
        ctx.strokeStyle = `rgba(30, 255, 100, ${a * 0.22})`
        ctx.lineWidth = p.size * 5
        ctx.stroke()
        ctx.strokeStyle = `rgba(190, 255, 205, ${a * 0.9})`
        ctx.lineWidth = p.size
        ctx.stroke()
      }

      ctx.globalCompositeOperation = "source-over"
      raf = requestAnimationFrame(frame)
    }

    const start = (): void => {
      cancelAnimationFrame(raf)
      last = 0
      raf = requestAnimationFrame(frame)
    }

    const onVisibility = (): void => {
      if (document.hidden) cancelAnimationFrame(raf)
      else start()
    }

    resize()
    start()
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
