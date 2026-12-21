/**
 * Doomsday takeover transition, modelled on the reference clip.
 *
 * Clicking the doomsday toggle throws a spiky black splat around the button.
 * It swells into a black mass whose edge is a fringe of drooping tentacles,
 * and the edge sweeps outward across the page. Behind the edge the new theme
 * is already showing, so the page looks swallowed. The mass starts faint and
 * gets darker as it spreads. Tentacles are black with a lightning green rim.
 * Leaving doomsday plays the same timeline backwards: the edge sweeps back in
 * from the far side and collapses into the button.
 *
 * Built on the View Transitions API: the old page is a frozen snapshot, the
 * new page is live, and the tentacle canvas has its own `view-transition-name`
 * so it keeps animating above both. The reveal is a plain `circle()` clip
 * plus an opacity ramp, both animated by the browser through WAAPI. Tentacle
 * buffers are allocated once, so a frame is arithmetic plus a fill and a few
 * strokes per visible tentacle. Browsers without the API get the tentacles as
 * an overlay with the theme swapped mid-way. Reduced motion skips it all.
 */

export type TakeoverDirection = "enter" | "exit"

export interface TakeoverOptions {
  /** Viewport point the takeover starts from (usually the toggle's center). */
  origin: { x: number; y: number }
  direction: TakeoverDirection
  /**
   * Synchronously applies the next theme to the DOM. Keep it to the class
   * swap: it runs while the browser holds the frame to snapshot the page, so
   * anything slow here (a React render, a forced style flush) is a freeze.
   */
  apply: () => void
}

export interface SceneOptions {
  origin: { x: number; y: number }
  width: number
  height: number
  enter: boolean
}

interface Tentacle {
  /** Angle around the origin where this tentacle sits on the edge. */
  angle: number
  /** Extra outward tilt, so the fringe isn't perfectly radial. */
  tilt: number
  length: number
  /** Half width at the root. */
  half: number
  /** How strongly the tentacle bends toward the ground along its length. */
  droop: number
  whipAmp: number
  whipFreq: number
  whipSpeed: number
  phase: number
  /** Scratch buffers for the outline of the current frame, interleaved x,y. */
  left: Float32Array
  right: Float32Array
  tipX: number
  tipY: number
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

const LAYER_NAME = "doom-tendrils"
export const ENTER_DURATION = 1600
export const EXIT_DURATION = 1400
const SEGMENTS = 16
const MAX_LENGTH = 360
const BAND = 150
const MAX_SPARKS = 120

// Timeline in forward time u. Enter runs u from 0 to U_MAX, exit runs it
// backwards. Past U_MAX the edge is off screen, so that part is skipped:
// leaving starts with the edge already coming in from the far side.
const U_MAX = 0.8
const REVEAL_START = 0.02
const REVEAL_END = 0.96
const CLIP_KEYFRAMES = 32
// Fast splat, then a steady sweep that eases out at the far edge.
const REVEAL_BEZIER: [number, number, number, number] = [0.4, 0.14, 0.7, 0.92]
// The mass and the new page start at this opacity and reach 1 at u = FADE_END.
export const FADE_FROM = 0.4
const FADE_END = 0.42

const BODY = "#000000"
const RIM_WIDE = "rgba(57, 255, 20, 0.12)"
const RIM_MID = "rgba(57, 255, 20, 0.5)"
const RIM_CORE = "rgba(225, 255, 210, 0.85)"

const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v))
const smoothstep = (t: number): number => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}

/** Solves a CSS cubic-bezier for y at a given x, so canvas and CSS agree. */
function cubicBezier([x1, y1, x2, y2]: [number, number, number, number]): (
  x: number
) => number {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sampleX = (t: number): number => ((ax * t + bx) * t + cx) * t
  const sampleY = (t: number): number => ((ay * t + by) * t + cy) * t
  const slopeX = (t: number): number => (3 * ax * t + 2 * bx) * t + cx
  return (x: number): number => {
    let t = x
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x
      const d = slopeX(t)
      if (Math.abs(err) < 1e-4 || Math.abs(d) < 1e-6) break
      t -= err / d
    }
    return sampleY(clamp(t))
  }
}

const revealEase = cubicBezier(REVEAL_BEZIER)
let running = false

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

/** Distance from the origin to the farthest viewport corner. */
export function coverRadius(
  x: number,
  y: number,
  w: number,
  h: number
): number {
  return Math.max(
    Math.hypot(x, y),
    Math.hypot(w - x, y),
    Math.hypot(x, h - y),
    Math.hypot(w - x, h - y)
  )
}

/** Final radius of the reveal: just past the far corner. The fringe that is
 * still on screen then fades out over the last frames. */
export function revealReach(
  x: number,
  y: number,
  w: number,
  h: number
): number {
  return coverRadius(x, y, w, h) + 140
}

/** Reveal radius at forward time u, shared by the canvas and the CSS clip. */
export function revealRadius(u: number, reach: number): number {
  const p = clamp((u - REVEAL_START) / (REVEAL_END - REVEAL_START))
  return reach * revealEase(p)
}

/** Forward time u for time fraction t (0..1) of an enter or an exit. */
export function forwardTime(t: number, enter: boolean): number {
  return (enter ? t : 1 - t) * U_MAX
}

/** Opacity of the mass and of the doomsday page at forward time u. */
export function massOpacity(u: number): number {
  return FADE_FROM + (1 - FADE_FROM) * smoothstep(u / FADE_END)
}

function buildFringe(narrow: boolean, toward: number): Tentacle[] {
  const clusters = narrow ? 12 : 18
  const fringe: Tentacle[] = []
  for (let c = 0; c < clusters; c++) {
    const center = ((c + Math.random() * 0.6) / clusters) * Math.PI * 2
    const size = 3 + Math.floor(Math.random() * 5)
    for (let i = 0; i < size; i++) {
      const angle = center + (Math.random() - 0.5) * 0.32
      // Tentacles on the leading side, heading into the page and down, hang
      // longer and heavier, like the clip.
      const lead = Math.max(0, Math.cos(angle - toward))
      const down = Math.min(1, Math.max(0, Math.sin(angle)) * 0.5 + lead)
      const long = Math.random() < 0.3
      const base = long ? 170 + Math.random() * 130 : 50 + Math.random() * 110
      fringe.push({
        angle,
        tilt: (Math.random() - 0.5) * 0.8,
        length: Math.min(MAX_LENGTH, base * (1 + 0.5 * down)),
        half:
          (long ? 4.5 + Math.random() * 4.5 : 2 + Math.random() * 2.5) *
          (1 + 0.3 * down),
        droop: 0.6 + Math.random() * 1.1,
        whipAmp: 0.3 + Math.random() * 0.4,
        whipFreq: 0.22 + Math.random() * 0.25,
        whipSpeed: 0.005 + Math.random() * 0.006,
        phase: Math.random() * Math.PI * 2,
        left: new Float32Array((SEGMENTS + 1) * 2),
        right: new Float32Array((SEGMENTS + 1) * 2),
        tipX: 0,
        tipY: 0,
      })
    }
  }
  // Thin first so the thick ones paint on top.
  return fringe.sort((a, b) => a.half - b.half)
}

/** Lumpy edge: how far past the circle the mass bulges at a given angle. */
function makeEdge(): (angle: number, time: number) => number {
  const waves = Array.from({ length: 3 }, (_, i) => ({
    freq: 3 + i * 2 + Math.floor(Math.random() * 3),
    phase: Math.random() * Math.PI * 2,
    speed: (Math.random() - 0.5) * 0.002,
    amp: 0.5 / (i + 1),
  }))
  return (angle: number, time: number): number => {
    let n = 0
    for (const w of waves) {
      n += Math.sin(angle * w.freq + w.phase + time * w.speed) * w.amp
    }
    // Only bulge outward: the circle underneath is the revealed page.
    return Math.max(0, n)
  }
}

/**
 * Lays one tentacle out from its root on the reveal edge (radius r) into its
 * scratch buffers. It starts pointing outward, bends toward the ground along
 * its length and whips side to side. Returns false when it is off screen.
 */
function layoutTentacle(
  t: Tentacle,
  ox: number,
  oy: number,
  r: number,
  bulge: number,
  grow: number,
  time: number,
  w: number,
  h: number
): boolean {
  const length = t.length * grow
  if (length < 2) return false
  // Root sits a little inside the edge so it merges with the black band.
  const rootR = Math.max(0, r + bulge - t.half * 2)
  let x = ox + Math.cos(t.angle) * rootR
  let y = oy + Math.sin(t.angle) * rootR
  const margin = length + 20
  if (x < -margin || x > w + margin || y < -margin || y > h + margin) {
    return false
  }

  const step = length / SEGMENTS
  const out = t.angle + t.tilt
  const outX = Math.cos(out)
  const outY = Math.sin(out)
  let dx = outX
  let dy = outY

  for (let j = 0; j <= SEGMENTS; j++) {
    const f = j / SEGMENTS
    if (j > 0) {
      // Pull the heading toward straight down, more toward the tip.
      const g = clamp(t.droop * f * 0.5)
      const hx = outX * (1 - g)
      const hy = outY * (1 - g) + g
      const a =
        Math.sin(time * t.whipSpeed + j * t.whipFreq + t.phase) * t.whipAmp * f
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      const rx = hx * ca - hy * sa
      const ry = hx * sa + hy * ca
      const len = Math.hypot(rx, ry) || 1
      dx = rx / len
      dy = ry / len
      x += dx * step
      y += dy * step
    }
    // Stays thick for most of its length, then pinches to a point.
    const half =
      t.half * Math.pow(1 - f, 0.6) * (1 + 0.2 * Math.sin(f * 9 + t.phase)) +
      0.3
    t.left[j * 2] = x - dy * half
    t.left[j * 2 + 1] = y + dx * half
    t.right[j * 2] = x + dy * half
    t.right[j * 2 + 1] = y - dx * half
  }
  t.tipX = x
  t.tipY = y
  return true
}

function fillTentacle(ctx: CanvasRenderingContext2D, t: Tentacle): void {
  const { left, right } = t
  ctx.beginPath()
  ctx.moveTo(left[0], left[1])
  for (let j = 1; j <= SEGMENTS; j++) ctx.lineTo(left[j * 2], left[j * 2 + 1])
  for (let j = SEGMENTS; j >= 0; j--) ctx.lineTo(right[j * 2], right[j * 2 + 1])
  ctx.closePath()
  ctx.fill()
}

function strokeRim(ctx: CanvasRenderingContext2D, t: Tentacle): void {
  const { left } = t
  ctx.beginPath()
  ctx.moveTo(left[0], left[1])
  for (let j = 1; j <= SEGMENTS; j++) ctx.lineTo(left[j * 2], left[j * 2 + 1])
  ctx.stroke()
}

/** The solid black body of the mass: a lumpy ring just inside the edge. */
function drawBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  edge: (angle: number, time: number) => number,
  lump: number,
  time: number
): void {
  if (r < 1) return
  const inner = Math.max(0, r - BAND)
  const outer = r + lump
  const gradient = ctx.createRadialGradient(x, y, inner, x, y, outer)
  const solidFrom = clamp((r - inner - 20) / Math.max(1, outer - inner))
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)")
  gradient.addColorStop(solidFrom * 0.8, "rgba(0, 0, 0, 0.85)")
  gradient.addColorStop(solidFrom, "rgba(0, 0, 0, 1)")
  gradient.addColorStop(1, "rgba(0, 0, 0, 1)")
  ctx.fillStyle = gradient
  ctx.beginPath()
  const steps = 72
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const rr = r + edge(a, time) * lump
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  if (inner > 0) {
    ctx.moveTo(x + inner, y)
    ctx.arc(x, y, inner, 0, Math.PI * 2, true)
  }
  ctx.fill("evenodd")
}

function spawnSpark(sparks: Spark[], x: number, y: number): void {
  if (sparks.length >= MAX_SPARKS) return
  const angle = Math.random() * Math.PI * 2
  const speed = 0.5 + Math.random() * 2
  const maxLife = 350 + Math.random() * 400
  sparks.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: maxLife,
    maxLife,
    size: 0.8 + Math.random() * 1.2,
  })
}

/** Lightning green sparks with a cheap bloom: a wide faint pass, a core. */
function stepSparks(
  ctx: CanvasRenderingContext2D,
  sparks: Spark[],
  dt: number
): void {
  if (sparks.length === 0) return
  const k = dt / 16.67
  ctx.globalCompositeOperation = "lighter"
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life -= dt
    if (s.life <= 0) {
      sparks[i] = sparks[sparks.length - 1]
      sparks.pop()
      continue
    }
    s.vx *= 0.96
    s.vy *= 0.96
    s.x += s.vx * k
    s.y += s.vy * k
    const a = s.life / s.maxLife

    ctx.beginPath()
    ctx.moveTo(s.x - s.vx * 5, s.y - s.vy * 5)
    ctx.lineTo(s.x, s.y)
    ctx.strokeStyle = `rgba(57, 255, 20, ${a * 0.3})`
    ctx.lineWidth = s.size * 4
    ctx.stroke()
    ctx.strokeStyle = `rgba(230, 255, 220, ${a})`
    ctx.lineWidth = s.size
    ctx.stroke()
  }
  ctx.globalCompositeOperation = "source-over"
}

/**
 * Builds the scene and returns a function that draws one frame at time
 * fraction `t` (0..1). It returns false once there is nothing left to draw.
 * Kept apart from the DOM wiring so frames can be rendered offline.
 */
export function createScene(
  ctx: CanvasRenderingContext2D,
  { origin, width: w, height: h, enter }: SceneOptions
): (t: number, now: number, dt: number) => boolean {
  // The edge mostly travels from the button toward the middle of the screen.
  const toward = Math.atan2(h / 2 - origin.y, w / 2 - origin.x)
  const fringe = buildFringe(w < 640, toward)
  const edge = makeEdge()
  const visible: Tentacle[] = []
  const sparks: Spark[] = []
  const reach = revealReach(origin.x, origin.y, w, h)
  const { x: ox, y: oy } = origin
  const rims: [string, number, number][] = [
    [RIM_WIDE, 5, 4.5],
    [RIM_MID, 1.6, 0],
    [RIM_CORE, 0.7, 0],
  ]

  return (t: number, now: number, dt: number): boolean => {
    const u = forwardTime(t, enter)
    const r = revealRadius(u, reach)
    // A splat of short spikes at first; full length once the mass has room.
    const grow = smoothstep(u / 0.08) * clamp(0.3 + r / 260)
    // Faint at first, darker as it spreads.
    const mass = massOpacity(u)
    // Fade the fringe as the edge leaves the screen, so nothing pops.
    const presence = 1 - smoothstep((u - (U_MAX - 0.12)) / 0.12)

    ctx.clearRect(0, 0, w, h)

    if (presence > 0 && grow > 0) {
      ctx.globalAlpha = mass * presence
      // How far the lumps stick out past the circle; small for the splat.
      const lump = Math.min(90, r * 0.25)
      drawBand(ctx, ox, oy, r, edge, lump, now)

      visible.length = 0
      for (const tentacle of fringe) {
        const bulge = edge(tentacle.angle, now) * lump
        if (layoutTentacle(tentacle, ox, oy, r, bulge, grow, now, w, h)) {
          visible.push(tentacle)
        }
      }

      ctx.fillStyle = BODY
      for (const tentacle of visible) fillTentacle(ctx, tentacle)

      ctx.globalCompositeOperation = "lighter"
      for (const [style, lineWidth, minHalf] of rims) {
        ctx.strokeStyle = style
        ctx.lineWidth = lineWidth
        for (const tentacle of visible) {
          if (tentacle.half >= minHalf) strokeRim(ctx, tentacle)
        }
      }
      ctx.globalCompositeOperation = "source-over"
      ctx.globalAlpha = 1

      if (enter && u < U_MAX - 0.1 && visible.length > 0) {
        for (let i = 0; i < 2; i++) {
          const pick = visible[Math.floor(Math.random() * visible.length)]
          if (pick.half > 4 && Math.random() < 0.6) {
            spawnSpark(sparks, pick.tipX, pick.tipY)
          }
        }
      }
    }

    stepSparks(ctx, sparks, dt)
    return t < 1 || sparks.length > 0
  }
}

interface Layer {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  dpr: number
}

let cachedLayer: Layer | null = null

/**
 * Returns a full-viewport canvas, reusing the last one while the viewport
 * hasn't changed. Allocating a canvas this size costs a few milliseconds,
 * so the toggle calls warmTakeover() on hover or focus to do it before the
 * click instead of in the frame where the animation starts.
 */
function getLayer(): Layer | null {
  const w = window.innerWidth
  const h = window.innerHeight
  // Fast-moving shapes don't need full retina resolution, and the fill cost
  // grows with the square of this.
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
  const c = cachedLayer
  if (c && c.w === w && c.h === h && c.dpr === dpr) return c

  const canvas = document.createElement("canvas")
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
  cachedLayer = { canvas, ctx, w, h, dpr }
  return cachedLayer
}

/** Allocates the canvas ahead of time, so the click has less to do. */
export function warmTakeover(): void {
  if (typeof window === "undefined" || running || prefersReducedMotion()) {
    return
  }
  getLayer()
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/**
 * Plays the takeover and applies the theme. Resolves when the animation is
 * done. Calls made while one is running just apply the theme.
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

  const layer = getLayer()
  if (!layer) {
    apply()
    return
  }

  running = true
  const { canvas, ctx, w, h, dpr } = layer
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = "source-over"
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  ctx.clearRect(0, 0, w, h)
  const root = document.documentElement
  const enter = direction === "enter"
  const duration = enter ? ENTER_DURATION : EXIT_DURATION
  const useViewTransition = typeof document.startViewTransition === "function"
  // Built before the transition starts, so the first frame has no hitch.
  const draw = createScene(ctx, { origin, width: w, height: h, enter })
  const reach = revealReach(origin.x, origin.y, w, h)

  let raf = 0
  let started = 0
  let previous = 0

  const frame = (now: number): void => {
    if (!started) {
      started = now
      previous = now
    }
    const dt = Math.min(40, now - previous)
    previous = now
    const t = clamp((now - started) / duration)
    const more = draw(t, now, dt)

    // No view transitions: swap the theme once the mass covers most of it.
    if (!useViewTransition && t >= 0.5) apply()

    if (more) raf = requestAnimationFrame(frame)
  }

  try {
    if (!useViewTransition) {
      document.body.appendChild(canvas)
      raf = requestAnimationFrame(frame)
      await wait(duration + 800)
      return
    }

    canvas.style.viewTransitionName = LAYER_NAME
    root.dataset.doomTransition = direction
    document.body.appendChild(canvas)

    const transition = document.startViewTransition(apply)
    await transition.ready
    raf = requestAnimationFrame(frame)

    // Sample the same radius and opacity curves the canvas uses, so the edge
    // of the revealed page and the tentacles stay in step.
    const frames: Keyframe[] = []
    for (let k = 0; k < CLIP_KEYFRAMES; k++) {
      const t = k / (CLIP_KEYFRAMES - 1)
      const u = forwardTime(t, enter)
      const r = revealRadius(u, reach)
      frames.push({
        offset: t,
        clipPath: `circle(${r.toFixed(1)}px at ${origin.x.toFixed(1)}px ${origin.y.toFixed(1)}px)`,
        opacity: massOpacity(u),
      })
    }
    // Enter reveals the new page; exit shrinks the doomsday snapshot, which
    // sits on top for the exit (see globals.css).
    root.animate(frames, {
      duration,
      easing: "linear",
      fill: "both",
      pseudoElement: enter
        ? "::view-transition-new(root)"
        : "::view-transition-old(root)",
    })

    // Keeps the transition alive until the fringe has left the screen.
    root.animate([{ opacity: 1 }, { opacity: 1 }], {
      duration: duration + 150,
      pseudoElement: `::view-transition-new(${LAYER_NAME})`,
    })

    await transition.finished
  } catch {
    // A skipped or failed transition still has to land on the new theme.
  } finally {
    apply()
    cancelAnimationFrame(raf)
    canvas.remove()
    canvas.style.viewTransitionName = ""
    ctx.clearRect(0, 0, w, h)
    delete root.dataset.doomTransition
    running = false
  }
}
