/**
 * Doomsday takeover transition.
 *
 * Clicking the doomsday toggle whips glossy black tendrils with glowing,
 * lightning green edges out of the button, with green lightning crackling
 * along them. The new theme is revealed behind them by a circle with a
 * glowing green front that trails the tendril tips. Then the tendrils let go
 * of the button and slide off the screen. Leaving doomsday plays the same
 * timeline backwards: the tendrils come back in from the edges and drag the
 * doomsday page back into the button.
 *
 * Built on the View Transitions API: the old page is a frozen snapshot, the
 * new page is live, and the tendril canvas has its own `view-transition-name`
 * so it keeps animating above both. The reveal is a plain `circle()` clip
 * animated by the browser through WAAPI. Tendril geometry is built once up
 * front into typed arrays, so a frame is arithmetic plus a few fills and
 * strokes per tendril. Browsers without the API get the tendrils as a plain
 * overlay with the theme swapped mid-way. Reduced motion skips the animation.
 */

export type TakeoverDirection = "enter" | "exit"

export interface TakeoverOptions {
  /** Viewport point the tendrils grow from (usually the toggle's center). */
  origin: { x: number; y: number }
  direction: TakeoverDirection
  /** Synchronously applies the next theme to the DOM. */
  apply: () => void
}

export interface SceneOptions {
  origin: { x: number; y: number }
  width: number
  height: number
  enter: boolean
  /** Draw the glowing front of the reveal circle (view transition path). */
  showFront: boolean
}

interface Tendril {
  /** Rest positions of the spine, interleaved x,y. */
  spine: Float32Array
  /** Unit normals of the spine at rest, interleaved x,y. */
  normal: Float32Array
  /** Half width at each spine point before head and tail tapering. */
  half: Float32Array
  /** Scratch buffers for the outline of the current frame, interleaved x,y. */
  left: Float32Array
  right: Float32Array
  /** Scratch buffer for the deformed spine of the current frame. */
  center: Float32Array
  count: number
  width: number
  /** Growth progress (0..1) at which this tendril starts. */
  startAt: number
  /** Share of the growth window this tendril needs to reach full length. */
  span: number
  /** Lateral whip that travels down the body. */
  whipAmp: number
  whipFreq: number
  whipSpeed: number
  phase: number
  /** Points drawn in the last frame (0 when hidden). */
  drawn: number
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
export const ENTER_DURATION = 2300
export const EXIT_DURATION = 2000
const STEP_PX = 12
const MAX_SPARKS = 160
const BOLT_REFRESH_MS = 70

// Timeline in forward time u (0..1). Exit runs it backwards.
const GROW_END = 0.5
const REVEAL_START = 0.1
const REVEAL_END = 0.62
const RELEASE_START = 0.52
const RELEASE_END = 0.96
const LIGHTNING_END = 0.7
// cubic-bezier shared by the CSS clip and the glowing front on the canvas.
const REVEAL_BEZIER: [number, number, number, number] = [0.5, 0, 0.3, 1]

// Lightning green on black.
const BODY = "#000000"
const GLOW_WIDE = "rgba(57, 255, 20, 0.12)"
const GLOW_MID = "rgba(57, 255, 20, 0.5)"
const GLOW_CORE = "rgba(225, 255, 210, 0.85)"
const SHEEN = "rgba(120, 255, 90, 0.18)"

const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v))
const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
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

function makeTendril(
  x0: number,
  y0: number,
  angle: number,
  length: number,
  width: number,
  startAt: number,
  span: number,
  depth: number,
  out: Tendril[]
): void {
  const count = Math.max(8, Math.round(length / STEP_PX)) + 1
  const spine = new Float32Array(count * 2)
  const normal = new Float32Array(count * 2)
  const half = new Float32Array(count)
  const curl = (Math.random() - 0.5) * 0.045
  const waveFreq = 0.12 + Math.random() * 0.2
  const waveAmp = 0.035 + Math.random() * 0.05
  const wavePhase = Math.random() * Math.PI * 2
  const step = length / (count - 1)

  let a = angle
  let x = x0
  let y = y0
  for (let i = 0; i < count; i++) {
    if (i > 0) {
      a += curl + Math.sin(i * waveFreq + wavePhase) * waveAmp
      x += Math.cos(a) * step
      y += Math.sin(a) * step
    }
    spine[i * 2] = x
    spine[i * 2 + 1] = y
    const along = i / (count - 1)
    // Thick near the root with a slight bulge, then a long thin whip.
    half[i] =
      (width / 2) *
      Math.pow(1 - along, 0.7) *
      (1 + 0.3 * Math.sin(along * Math.PI))

    const canFork = depth < 2 && along > 0.08 && along < 0.75
    if (canFork && Math.random() < (depth === 0 ? 0.05 : 0.03)) {
      const side = Math.random() < 0.5 ? -1 : 1
      makeTendril(
        x,
        y,
        a + side * (0.3 + Math.random() * 0.7),
        length * (0.25 + Math.random() * 0.35) * (1.1 - along),
        Math.max(3, width * (0.3 + Math.random() * 0.2) * (1 - along * 0.5)),
        startAt + span * along,
        span * (0.5 + Math.random() * 0.25),
        depth + 1,
        out
      )
    }
  }

  for (let i = 0; i < count; i++) {
    const p = Math.max(0, i - 1)
    const n = Math.min(count - 1, i + 1)
    const dx = spine[n * 2] - spine[p * 2]
    const dy = spine[n * 2 + 1] - spine[p * 2 + 1]
    const len = Math.hypot(dx, dy) || 1
    normal[i * 2] = -dy / len
    normal[i * 2 + 1] = dx / len
  }

  out.push({
    spine,
    normal,
    half,
    left: new Float32Array(count * 2 + 2),
    right: new Float32Array(count * 2 + 2),
    center: new Float32Array(count * 2 + 2),
    count,
    width,
    startAt,
    span,
    whipAmp: 4 + Math.random() * 9,
    whipFreq: 0.16 + Math.random() * 0.18,
    whipSpeed: 0.004 + Math.random() * 0.004,
    phase: Math.random() * Math.PI * 2,
    drawn: 0,
  })
}

function buildTendrils(x: number, y: number, w: number, h: number): Tendril[] {
  const reach = coverRadius(x, y, w, h)
  const trunks = w < 640 ? 14 : 22
  const slice = (Math.PI * 2) / trunks
  const tendrils: Tendril[] = []

  for (let i = 0; i < trunks; i++) {
    const angle = i * slice + (Math.random() - 0.5) * slice * 0.9
    // Long enough that most tips leave the screen when they slide out.
    const length = reach * (0.85 + Math.random() * 0.65)
    const width = 16 + Math.random() * 20
    makeTendril(
      x,
      y,
      angle,
      length,
      width,
      Math.random() * 0.1,
      0.6 + Math.random() * 0.3,
      0,
      tendrils
    )
  }

  // Thin first so the thick trunks paint on top.
  return tendrils.sort((a, b) => a.width - b.width)
}

/**
 * Lays out one tendril between fractional spine indices `tail` and `head`
 * into its scratch buffers: a pointed tip at the head, a pointed end at the
 * tail once it has let go, and a lateral whip travelling down the body.
 */
function layoutTendril(
  t: Tendril,
  tail: number,
  head: number,
  time: number
): number {
  const last = t.count - 1
  head = Math.min(head, last)
  tail = Math.max(0, tail)
  if (head - tail < 0.6) return 0

  const i0 = Math.floor(tail)
  const i1 = Math.ceil(head)
  const tipLen = 6
  const { spine, normal, half, left, right, center } = t
  let n = 0

  for (let i = i0; i <= i1; i++) {
    // The first and last samples sit exactly on the fractional tail and head.
    const s = i === i0 ? tail : i === i1 ? head : i
    const a = Math.min(last, Math.floor(s))
    const b = Math.min(last, a + 1)
    const f = s - a

    const sx = spine[a * 2] + (spine[b * 2] - spine[a * 2]) * f
    const sy = spine[a * 2 + 1] + (spine[b * 2 + 1] - spine[a * 2 + 1]) * f
    const nx = normal[a * 2]
    const ny = normal[a * 2 + 1]

    const whip =
      Math.sin(time * t.whipSpeed - s * t.whipFreq + t.phase) *
      t.whipAmp *
      (s / last)
    const cx = sx + nx * whip
    const cy = sy + ny * whip

    const taperHead = smoothstep((head - s) / tipLen)
    const taperTail = tail > 0 ? smoothstep((s - tail) / tipLen) : 1
    const hw = half[a] * taperHead * taperTail + 0.4

    center[n * 2] = cx
    center[n * 2 + 1] = cy
    left[n * 2] = cx + nx * hw
    left[n * 2 + 1] = cy + ny * hw
    right[n * 2] = cx - nx * hw
    right[n * 2 + 1] = cy - ny * hw
    n++
  }
  return n < 2 ? 0 : n
}

function outlinePath(ctx: CanvasRenderingContext2D, t: Tendril): void {
  const { left, right, drawn: n } = t
  ctx.beginPath()
  ctx.moveTo(left[0], left[1])
  for (let i = 1; i < n; i++) ctx.lineTo(left[i * 2], left[i * 2 + 1])
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i * 2], right[i * 2 + 1])
  ctx.closePath()
}

/** Black bodies with a faint sheen, drawn normally. */
function drawBodies(ctx: CanvasRenderingContext2D, tendrils: Tendril[]): void {
  ctx.fillStyle = BODY
  for (const t of tendrils) {
    if (!t.drawn) continue
    outlinePath(ctx, t)
    ctx.fill()
  }
  ctx.strokeStyle = SHEEN
  for (const t of tendrils) {
    if (!t.drawn || t.width < 20) continue
    const { center, drawn: n } = t
    ctx.beginPath()
    ctx.moveTo(center[0], center[1])
    for (let i = 1; i < n; i++) ctx.lineTo(center[i * 2], center[i * 2 + 1])
    ctx.lineWidth = t.width * 0.14
    ctx.stroke()
  }
}

/** Lightning green rim on one edge: wide glow, mid glow, white-hot core. */
function drawEdges(ctx: CanvasRenderingContext2D, tendrils: Tendril[]): void {
  ctx.globalCompositeOperation = "lighter"
  const passes: [string, number][] = [
    [GLOW_WIDE, 6],
    [GLOW_MID, 1.8],
    [GLOW_CORE, 0.7],
  ]
  for (const [style, lineWidth] of passes) {
    ctx.strokeStyle = style
    ctx.lineWidth = lineWidth
    for (const t of tendrils) {
      if (!t.drawn) continue
      // Only the trunks get the wide glow; on thin ones it would swamp them.
      if (t.width < 16 && lineWidth > 3) continue
      const { left, drawn: n } = t
      ctx.beginPath()
      ctx.moveTo(left[0], left[1])
      for (let i = 1; i < n; i++) ctx.lineTo(left[i * 2], left[i * 2 + 1])
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation = "source-over"
}

/** A jagged bolt that follows a tendril's spine, re-rolled every few frames. */
function buildBolt(t: Tendril, out: number[]): void {
  out.length = 0
  const n = t.drawn
  if (n < 4) return
  const c = t.center
  for (let i = 0; i < n; i += 2) {
    const p = Math.max(0, i - 1)
    const q = Math.min(n - 1, i + 1)
    const dx = c[q * 2] - c[p * 2]
    const dy = c[q * 2 + 1] - c[p * 2 + 1]
    const len = Math.hypot(dx, dy) || 1
    const jitter = (Math.random() - 0.5) * (6 + 14 * (i / n))
    out.push(c[i * 2] - (dy / len) * jitter, c[i * 2 + 1] + (dx / len) * jitter)
  }
}

function drawBolts(
  ctx: CanvasRenderingContext2D,
  bolts: number[][],
  strength: number
): void {
  if (strength <= 0.01) return
  ctx.globalCompositeOperation = "lighter"
  const passes: [number, number, number][] = [
    // r, g, b, then alpha and width come from the loop
    [57, 255, 20],
    [57, 255, 20],
    [235, 255, 225],
  ]
  const widths = [9, 3, 1.1]
  const alphas = [0.12, 0.45, 0.95]
  for (let p = 0; p < passes.length; p++) {
    const [r, g, b] = passes[p]
    ctx.lineWidth = widths[p]
    for (const bolt of bolts) {
      if (bolt.length < 4) continue
      const flicker = 0.6 + Math.random() * 0.4
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alphas[p] * strength * flicker})`
      ctx.beginPath()
      ctx.moveTo(bolt[0], bolt[1])
      for (let i = 2; i < bolt.length; i += 2) ctx.lineTo(bolt[i], bolt[i + 1])
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation = "source-over"
}

/** The glowing green front of the reveal circle. */
function drawFront(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  strength: number
): void {
  if (r < 2 || strength <= 0.01) return
  ctx.globalCompositeOperation = "lighter"
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(57, 255, 20, ${0.14 * strength})`
  ctx.lineWidth = 30
  ctx.stroke()
  ctx.strokeStyle = `rgba(57, 255, 20, ${0.4 * strength})`
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.strokeStyle = `rgba(230, 255, 220, ${0.85 * strength})`
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.globalCompositeOperation = "source-over"
}

function spawnSpark(sparks: Spark[], x: number, y: number): void {
  if (sparks.length >= MAX_SPARKS) return
  const angle = Math.random() * Math.PI * 2
  const speed = 0.6 + Math.random() * 2.2
  const maxLife = 400 + Math.random() * 450
  sparks.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: maxLife,
    maxLife,
    size: 0.8 + Math.random() * 1.4,
  })
}

/** Green energy streaks with a cheap bloom: a wide faint pass, then a core. */
function stepSparks(
  ctx: CanvasRenderingContext2D,
  sparks: Spark[],
  dt: number
): void {
  if (sparks.length === 0) return
  const k = dt / 16.67
  ctx.globalCompositeOperation = "lighter"
  ctx.lineCap = "round"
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
    const tx = s.x - s.vx * 5
    const ty = s.y - s.vy * 5
    const a = s.life / s.maxLife

    ctx.beginPath()
    ctx.moveTo(tx, ty)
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
 * Builds the tendril scene and returns a function that draws one frame at
 * time fraction `t` (0..1). It returns false once there is nothing left to
 * draw. Exported separately from the DOM wiring so it can be rendered
 * frame by frame for testing.
 */
export function createScene(
  ctx: CanvasRenderingContext2D,
  { origin, width: w, height: h, enter, showFront }: SceneOptions
): (t: number, now: number, dt: number) => boolean {
  const tendrils = buildTendrils(origin.x, origin.y, w, h)
  const trunks = tendrils.filter((t) => t.width >= 16)
  const sparks: Spark[] = []
  const bolts: number[][] = [[], [], [], []]
  const reach = coverRadius(origin.x, origin.y, w, h) + 30
  let boltClock = BOLT_REFRESH_MS

  return (t: number, now: number, dt: number): boolean => {
    // Forward time: exit plays the enter timeline backwards.
    const u = enter ? t : 1 - t
    const grow = easeInOutSine(clamp(u / GROW_END))
    const release = easeInOutCubic(
      clamp((u - RELEASE_START) / (RELEASE_END - RELEASE_START))
    )

    ctx.clearRect(0, 0, w, h)

    if (showFront) {
      const p = clamp((u - REVEAL_START) / (REVEAL_END - REVEAL_START))
      drawFront(
        ctx,
        origin.x,
        origin.y,
        reach * revealEase(p),
        Math.sin(Math.PI * p)
      )
    }

    for (const tendril of tendrils) {
      const local = clamp((grow - tendril.startAt) / tendril.span)
      const last = tendril.count - 1
      tendril.drawn = layoutTendril(tendril, release * last, local * last, now)
      const growing = enter && local > 0 && local < 1 && tendril.width >= 16
      if (tendril.drawn && growing && Math.random() < 0.4) {
        const n = tendril.drawn - 1
        spawnSpark(sparks, tendril.center[n * 2], tendril.center[n * 2 + 1])
      }
    }

    drawBodies(ctx, tendrils)
    drawEdges(ctx, tendrils)

    const lightning = 1 - smoothstep((u - (LIGHTNING_END - 0.12)) / 0.12)
    boltClock += dt
    if (boltClock >= BOLT_REFRESH_MS) {
      boltClock = 0
      for (const bolt of bolts) {
        const pick = trunks[Math.floor(Math.random() * trunks.length)]
        if (pick) buildBolt(pick, bolt)
      }
    }
    drawBolts(ctx, bolts, lightning)
    stepSparks(ctx, sparks, dt)

    return t < 1 || sparks.length > 0
  }
}

function createCanvas(
  w: number,
  h: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const canvas = document.createElement("canvas")
  // Fast-moving shapes don't need full retina resolution, and the fill cost
  // grows with the square of this.
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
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
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  return { canvas, ctx }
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
  const useViewTransition = typeof document.startViewTransition === "function"
  // Built before the transition starts, so the first frame has no hitch.
  const draw = createScene(ctx, {
    origin,
    width: w,
    height: h,
    enter,
    showFront: useViewTransition,
  })
  const reach = coverRadius(origin.x, origin.y, w, h) + 30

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

    // No view transitions: swap the theme once the screen is mostly covered.
    if (!useViewTransition && t >= 0.4) apply()

    if (more) raf = requestAnimationFrame(frame)
  }

  try {
    if (!useViewTransition) {
      document.body.appendChild(canvas)
      raf = requestAnimationFrame(frame)
      await wait(duration + 900)
      return
    }

    canvas.style.viewTransitionName = TENDRIL_LAYER_NAME
    root.dataset.doomTransition = direction
    document.body.appendChild(canvas)

    const transition = document.startViewTransition(apply)
    await transition.ready
    raf = requestAnimationFrame(frame)

    const at = `${origin.x.toFixed(1)}px ${origin.y.toFixed(1)}px`
    const closed = `circle(0px at ${at})`
    const open = `circle(${reach.toFixed(0)}px at ${at})`
    const revealLength = (REVEAL_END - REVEAL_START) * duration
    const [x1, y1, x2, y2] = REVEAL_BEZIER

    if (enter) {
      root.animate(
        { clipPath: [closed, open] },
        {
          duration: revealLength,
          delay: REVEAL_START * duration,
          easing: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
          fill: "both",
          pseudoElement: "::view-transition-new(root)",
        }
      )
    } else {
      // Mirror of the enter reveal, on the doomsday snapshot that sits on top.
      // The reversed bezier keeps the front in step with the canvas ring.
      root.animate(
        { clipPath: [open, closed] },
        {
          duration: revealLength,
          delay: (1 - REVEAL_END) * duration,
          easing: `cubic-bezier(${1 - x2}, ${1 - y2}, ${1 - x1}, ${1 - y1})`,
          fill: "both",
          pseudoElement: "::view-transition-old(root)",
        }
      )
    }

    // Keeps the transition alive until the tendrils have left the screen.
    root.animate([{ opacity: 1 }, { opacity: 1 }], {
      duration: duration + 200,
      pseudoElement: `::view-transition-new(${TENDRIL_LAYER_NAME})`,
    })

    await transition.finished
  } catch {
    // A skipped or failed transition still has to land on the new theme.
  } finally {
    apply()
    cancelAnimationFrame(raf)
    canvas.remove()
    delete root.dataset.doomTransition
    running = false
  }
}
