/**
 * Doomsday takeover transition.
 *
 * Clicking the doomsday toggle grows dark, gold-rimmed tendrils out of the
 * button. The new theme is revealed behind them through an organic, wobbling
 * blob that trails the tendrils, so the page looks like it is being consumed.
 * Leaving doomsday plays the same thing in reverse: the doomsday page shrinks
 * back into the button while the tendrils retract.
 *
 * Built on the View Transitions API: the old page is a frozen snapshot, the
 * new page is live, and the tendril canvas gets its own `view-transition-name`
 * so it keeps animating above both. Browsers without the API get the tendrils
 * as a plain overlay with the theme swapped mid-way. Reduced motion skips the
 * animation entirely.
 */

export type TakeoverDirection = "enter" | "exit"

export interface TakeoverOptions {
  /** Viewport point the tendrils grow from (usually the toggle's center). */
  origin: { x: number; y: number }
  direction: TakeoverDirection
  /** Synchronously applies the next theme to the DOM. */
  apply: () => void
}

interface Point {
  x: number
  y: number
}

interface Tendril {
  points: Point[]
  /** Width at the root, in CSS px. */
  width: number
  /** Global growth progress (0..1) at which this tendril starts growing. */
  startAt: number
  /** Share of the global growth window this tendril needs to fully grow. */
  span: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

const TENDRIL_LAYER_NAME = "doom-tendrils"
const ENTER_DURATION = 1350
const EXIT_DURATION = 1150
const BLOB_VERTICES = 56
const BLOB_KEYFRAMES = 28

const BODY_COLOR = "#070b08"
const BODY_SHADE = "#14231a"
const RIM_COLOR = "rgba(232, 190, 76, 0.75)"
const SPARK_CORE = "255, 222, 128"

const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v))
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3)
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
const smoothstep = (t: number): number => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}

let running = false

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

/** Distance from the origin to the farthest viewport corner. */
function coverRadius(origin: Point, w: number, h: number): number {
  return Math.max(
    Math.hypot(origin.x, origin.y),
    Math.hypot(w - origin.x, origin.y),
    Math.hypot(origin.x, h - origin.y),
    Math.hypot(w - origin.x, h - origin.y)
  )
}

function growTendril(
  start: Point,
  angle: number,
  length: number,
  width: number,
  startAt: number,
  span: number,
  depth: number,
  out: Tendril[]
): void {
  const steps = Math.max(10, Math.round(length / 12))
  const stepLen = length / steps
  const curl = (Math.random() - 0.5) * 0.06
  const wobbleFreq = 0.18 + Math.random() * 0.3
  const wobbleAmp = 0.05 + Math.random() * 0.07
  const phase = Math.random() * Math.PI * 2

  const points: Point[] = [{ ...start }]
  let a = angle
  let { x, y } = start

  for (let i = 1; i <= steps; i++) {
    a += curl + Math.sin(i * wobbleFreq + phase) * wobbleAmp
    x += Math.cos(a) * stepLen
    y += Math.sin(a) * stepLen
    points.push({ x, y })

    const along = i / steps
    if (depth < 2 && along > 0.15 && along < 0.75 && Math.random() < 0.09) {
      const side = Math.random() < 0.5 ? -1 : 1
      growTendril(
        { x, y },
        a + side * (0.4 + Math.random() * 0.7),
        length * (0.2 + Math.random() * 0.3) * (1.15 - along),
        width * (0.35 + Math.random() * 0.2) * (1 - along * 0.6),
        startAt + span * along,
        span * (0.45 + Math.random() * 0.25),
        depth + 1,
        out
      )
    }
  }

  out.push({ points, width, startAt, span })
}

function buildTendrils(origin: Point, w: number, h: number): Tendril[] {
  const reach = coverRadius(origin, w, h)
  const count = w < 640 ? 16 : 26
  const tendrils: Tendril[] = []

  for (let i = 0; i < count; i++) {
    const angle =
      (i / count) * Math.PI * 2 +
      (Math.random() - 0.5) * ((Math.PI * 2) / count)
    const length = reach * (0.45 + Math.random() * 0.75)
    const width = 7 + Math.random() * 11
    const startAt = Math.random() * 0.18
    const span = 0.55 + Math.random() * 0.3
    growTendril(origin, angle, length, width, startAt, span, 0, tendrils)
  }

  // Thin first so the thick trunks paint on top.
  return tendrils.sort((a, b) => a.width - b.width)
}

/**
 * Draws one tendril up to `head` (a fractional index into its points) as a
 * filled, tapering ribbon with a gold rim along one edge.
 */
function drawTendril(
  ctx: CanvasRenderingContext2D,
  t: Tendril,
  head: number
): Point | null {
  if (head <= 0.01) return null
  const last = t.points.length - 1
  const whole = Math.min(Math.floor(head), last)
  const frac = head - whole

  const pts: Point[] = t.points.slice(0, whole + 1)
  if (whole < last && frac > 0) {
    const a = t.points[whole]
    const b = t.points[whole + 1]
    pts.push({ x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac })
  }
  if (pts.length < 2) return null

  const tipLen = 6
  const left: Point[] = []
  const right: Point[] = []

  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)]
    const next = pts[Math.min(pts.length - 1, i + 1)]
    const dx = next.x - prev.x
    const dy = next.y - prev.y
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len

    const along = i / last
    const taper = Math.pow(1 - along, 0.85)
    const tip = smoothstep((pts.length - 1 - i) / tipLen)
    const half = (t.width * taper * tip) / 2 + 0.3

    left.push({ x: pts[i].x + nx * half, y: pts[i].y + ny * half })
    right.push({ x: pts[i].x - nx * half, y: pts[i].y - ny * half })
  }

  // Body
  ctx.beginPath()
  ctx.moveTo(left[0].x, left[0].y)
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y)
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y)
  ctx.closePath()
  ctx.fillStyle = BODY_COLOR
  ctx.fill()

  // Inner sheen, a slightly lighter core so the body reads as rounded.
  if (t.width > 6) {
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
    ctx.strokeStyle = BODY_SHADE
    ctx.lineWidth = Math.max(1, t.width * 0.22)
    ctx.lineCap = "round"
    ctx.stroke()
  }

  // Gold rim on one edge
  ctx.beginPath()
  ctx.moveTo(left[0].x, left[0].y)
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y)
  ctx.strokeStyle = RIM_COLOR
  ctx.lineWidth = t.width > 8 ? 1.4 : 0.9
  ctx.stroke()

  return pts[pts.length - 1]
}

function spawnSpark(sparks: Spark[], at: Point, burst = 1): void {
  for (let i = 0; i < burst; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.6 + Math.random() * 2.4
    const maxLife = 380 + Math.random() * 420
    sparks.push({
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.6,
      life: maxLife,
      maxLife,
      size: 0.8 + Math.random() * 1.6,
    })
  }
}

function stepSparks(
  ctx: CanvasRenderingContext2D,
  sparks: Spark[],
  dt: number
): void {
  const k = dt / 16.67
  ctx.globalCompositeOperation = "lighter"
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life -= dt
    if (s.life <= 0) {
      sparks.splice(i, 1)
      continue
    }
    const px = s.x
    const py = s.y
    s.vy += 0.05 * k
    s.vx *= 0.985
    s.x += s.vx * k
    s.y += s.vy * k
    const alpha = clamp(s.life / s.maxLife)

    ctx.strokeStyle = `rgba(${SPARK_CORE}, ${alpha})`
    ctx.lineWidth = s.size
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(s.x, s.y)
    ctx.stroke()
  }
  ctx.globalCompositeOperation = "source-over"
}

function createCanvas(
  w: number,
  h: number
): {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
} | null {
  const canvas = document.createElement("canvas")
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  canvas.setAttribute("aria-hidden", "true")
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: `${w}px`,
    height: `${h}px`,
    pointerEvents: "none",
    zIndex: "2147483646",
  } satisfies Partial<CSSStyleDeclaration>)
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.scale(dpr, dpr)
  return { canvas, ctx }
}

/**
 * Keyframes for the organic reveal blob: a polygon whose radius follows
 * `radiusAt(t)` while its edge wobbles with a few slowly drifting sine waves.
 * Every keyframe has the same vertex count so the browser can interpolate.
 */
function blobKeyframes(
  origin: Point,
  radiusAt: (t: number) => number
): Keyframe[] {
  const waves = Array.from({ length: 4 }, (_, i) => ({
    freq: 3 + i * 2 + Math.floor(Math.random() * 3),
    phase: Math.random() * Math.PI * 2,
    drift: (Math.random() - 0.5) * 3,
    amp: 0.09 / (i + 1),
  }))

  const frames: Keyframe[] = []
  for (let k = 0; k < BLOB_KEYFRAMES; k++) {
    const t = k / (BLOB_KEYFRAMES - 1)
    const r = radiusAt(t)
    const verts: string[] = []
    for (let v = 0; v < BLOB_VERTICES; v++) {
      const theta = (v / BLOB_VERTICES) * Math.PI * 2
      let n = 0
      for (const w of waves) {
        n += Math.sin(theta * w.freq + w.phase + t * w.drift) * w.amp
      }
      const rr = Math.max(0, r * (1 + n))
      const x = origin.x + Math.cos(theta) * rr
      const y = origin.y + Math.sin(theta) * rr
      verts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`)
    }
    frames.push({ clipPath: `polygon(${verts.join(", ")})`, offset: t })
  }
  return frames
}

function waitFor(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/**
 * Plays the takeover and applies the theme. Resolves when the animation is
 * done. Concurrent calls while one is running just apply the theme.
 */
export async function runTakeover({
  origin,
  direction,
  apply: applyTheme,
}: TakeoverOptions): Promise<void> {
  let applied = false
  const apply = (): void => {
    if (applied) return
    applied = true
    applyTheme()
  }

  if (running || prefersReducedMotion()) {
    apply()
    return
  }

  const w = window.innerWidth
  const h = window.innerHeight
  const layer = createCanvas(w, h)
  if (!layer) {
    apply()
    return
  }

  running = true
  const { canvas, ctx } = layer
  const root = document.documentElement
  const enter = direction === "enter"
  const duration = enter ? ENTER_DURATION : EXIT_DURATION
  const tendrils = buildTendrils(origin, w, h)
  const sparks: Spark[] = []
  const reach = coverRadius(origin, w, h) * 1.25
  const supportsViewTransition =
    typeof document.startViewTransition === "function"

  // Growth progress of the tendrils (0 = hidden, 1 = fully grown).
  const growthAt = (t: number): number =>
    enter
      ? easeOutCubic(clamp(t / 0.72))
      : 1 - easeInOutCubic(clamp((t - 0.1) / 0.85))
  // Body fade at the end of the enter, so the tendrils dissolve into sparks.
  const fadeAt = (t: number): number =>
    enter ? 1 - smoothstep((t - 0.72) / 0.28) : 1

  let raf = 0
  let started = 0
  let lastFrame = 0

  const frame = (now: number): void => {
    if (!started) {
      started = now
      lastFrame = now
    }
    const t = clamp((now - started) / duration)
    const dt = Math.min(48, now - lastFrame)
    lastFrame = now
    const growth = growthAt(t)

    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = fadeAt(t)
    for (const tendril of tendrils) {
      const local = clamp((growth - tendril.startAt) / tendril.span)
      const head = local * (tendril.points.length - 1)
      const tip = drawTendril(ctx, tendril, head)
      if (
        tip &&
        enter &&
        local < 1 &&
        tendril.width > 7 &&
        Math.random() < 0.3
      ) {
        spawnSpark(sparks, tip)
      }
    }
    ctx.globalAlpha = 1

    if (enter && t > 0.7 && t < 0.8 && sparks.length < 160) {
      for (const tendril of tendrils) {
        if (tendril.width > 12 && Math.random() < 0.25) {
          const p = tendril.points[Math.floor(tendril.points.length * 0.4)]
          spawnSpark(sparks, p, 2)
        }
      }
    }
    stepSparks(ctx, sparks, dt)

    // Fallback path: no view transition, so swap the theme mid-way.
    if (!supportsViewTransition && t >= 0.45) apply()

    if (t < 1 || sparks.length > 0) {
      raf = requestAnimationFrame(frame)
    }
  }

  const cleanup = (): void => {
    cancelAnimationFrame(raf)
    canvas.remove()
    delete root.dataset.doomTransition
    running = false
  }

  try {
    if (!supportsViewTransition) {
      document.body.appendChild(canvas)
      raf = requestAnimationFrame(frame)
      await waitFor(duration + 900)
      apply()
      return
    }

    canvas.style.viewTransitionName = TENDRIL_LAYER_NAME
    root.dataset.doomTransition = direction
    document.body.appendChild(canvas)

    const transition = document.startViewTransition(() => {
      apply()
    })

    await transition.ready
    raf = requestAnimationFrame(frame)

    const blob = enter
      ? blobKeyframes(origin, (t) => reach * easeInOutCubic(t))
      : blobKeyframes(origin, (t) => reach * (1 - easeInOutCubic(t)))

    root.animate(blob, {
      duration: enter ? duration * 0.82 : duration * 0.9,
      delay: enter ? duration * 0.1 : 0,
      easing: "linear",
      fill: "both",
      pseudoElement: enter
        ? "::view-transition-new(root)"
        : "::view-transition-old(root)",
    })

    // Keeps the transition alive until the tendrils have finished.
    root.animate([{ opacity: 1 }, { opacity: 1 }], {
      duration: duration + 250,
      pseudoElement: `::view-transition-new(${TENDRIL_LAYER_NAME})`,
    })

    await transition.finished
  } catch {
    // A skipped or failed transition still has to land on the new theme.
    apply()
  } finally {
    cleanup()
  }
}
