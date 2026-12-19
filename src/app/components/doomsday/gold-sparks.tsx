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
  /** Embers drift up and sway; sparks fall with gravity. */
  ember: boolean
  sway: number
}

const MAX_PARTICLES = 240
const EMBER_INTERVAL_MS = 140

/**
 * Gold sparks for doomsday mode: they trail the cursor (or finger) and a few
 * embers drift up from the bottom of the screen. Renders nothing outside
 * doomsday mode or when the visitor prefers reduced motion.
 */
export function GoldSparks() {
  const { resolvedTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  if (resolvedTheme !== DOOMSDAY_THEME || reduceMotion) return null
  return <SparkCanvas />
}

function SparkCanvas() {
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
    let emberClock = 0
    let pointer: { x: number; y: number } | null = null

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const add = (p: Particle): void => {
      if (particles.length >= MAX_PARTICLES) particles.shift()
      particles.push(p)
    }

    const emitSparks = (x: number, y: number, dx: number, dy: number): void => {
      const count = Math.min(4, 1 + Math.floor(Math.hypot(dx, dy) / 10))
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 0.4 + Math.random() * 1.8
        const maxLife = 450 + Math.random() * 550
        add({
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 4,
          vx: Math.cos(angle) * speed - dx * 0.04,
          vy: Math.sin(angle) * speed - dy * 0.04 - 0.8,
          life: maxLife,
          maxLife,
          size: 0.6 + Math.random() * 1.4,
          ember: false,
          sway: 0,
        })
      }
    }

    const emitEmber = (): void => {
      const maxLife = 3500 + Math.random() * 3000
      add({
        x: Math.random() * width,
        y: height + 8,
        vx: 0,
        vy: -(0.25 + Math.random() * 0.45),
        life: maxLife,
        maxLife,
        size: 0.8 + Math.random() * 1.6,
        ember: true,
        sway: Math.random() * Math.PI * 2,
      })
    }

    const onPointerMove = (event: PointerEvent): void => {
      const { clientX: x, clientY: y } = event
      const dx = pointer ? x - pointer.x : 0
      const dy = pointer ? y - pointer.y : 0
      pointer = { x, y }
      emitSparks(x, y, dx, dy)
    }

    const onPointerDown = (event: PointerEvent): void => {
      pointer = { x: event.clientX, y: event.clientY }
      for (let i = 0; i < 4; i++) emitSparks(event.clientX, event.clientY, 0, 0)
    }

    const onPointerLeave = (): void => {
      pointer = null
    }

    const frame = (now: number): void => {
      const dt = last ? Math.min(48, now - last) : 16.67
      last = now
      const k = dt / 16.67

      emberClock += dt
      if (emberClock > EMBER_INTERVAL_MS) {
        emberClock = 0
        emitEmber()
      }

      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = "lighter"
      ctx.lineCap = "round"

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life -= dt
        if (p.life <= 0 || p.y < -20) {
          particles.splice(i, 1)
          continue
        }

        const px = p.x
        const py = p.y
        if (p.ember) {
          p.sway += 0.02 * k
          p.x += Math.sin(p.sway) * 0.3 * k
          p.y += p.vy * k
        } else {
          p.vy += 0.045 * k
          p.vx *= 0.98
          p.x += p.vx * k
          p.y += p.vy * k
        }

        const fade = p.life / p.maxLife
        const flicker = p.ember ? 0.55 + Math.sin(now / 90 + p.sway) * 0.25 : 1
        const alpha = Math.max(0, Math.min(1, fade * flicker))

        if (p.ember) {
          ctx.fillStyle = `rgba(232, 190, 76, ${alpha * 0.6})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.strokeStyle = `rgba(255, 220, 120, ${alpha})`
          ctx.lineWidth = p.size
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
        }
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
      className="pointer-events-none fixed inset-0 z-40"
    />
  )
}
