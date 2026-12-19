/**
 * A glowing green circle of runes and circuit traces laid on the floor at the
 * bottom of the screen, seen at a low angle. Original geometry, drawn once as
 * SVG. It is always in the DOM but only shown by CSS in doomsday mode
 * (`.doom-floor` in globals.css), so there is no flash when the theme loads.
 */

const C = 500

function polar(r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180
  return [C + r * Math.cos(a), C + r * Math.sin(a)]
}

function arc(r: number, from: number, to: number): string {
  const [x1, y1] = polar(r, from)
  const [x2, y2] = polar(r, to)
  const large = to - from > 180 ? 1 : 0
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`
}

function line(r1: number, r2: number, deg: number): string {
  const [x1, y1] = polar(r1, deg)
  const [x2, y2] = polar(r2, deg)
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
}

/** A star polygon through `points` evenly spaced points, skipping `skip`. */
function star(r: number, points: number, skip: number, rotate = 0): string {
  const parts: string[] = []
  for (let i = 0; i <= points; i++) {
    const [x, y] = polar(r, rotate + ((i * skip) % points) * (360 / points))
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return parts.join("")
}

/** Right-angled circuit traces: out along a spoke, around an arc, out again. */
function trace(deg: number, r1: number, r2: number, sweep: number): string {
  const [x1, y1] = polar(r1, deg)
  const [x2, y2] = polar(r2, deg)
  const [x3, y3] = polar(r2, deg + sweep)
  const [x4, y4] = polar(r2 + 34, deg + sweep)
  const flag = sweep > 0 ? 1 : 0
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r2} ${r2} 0 0 ${flag} ${x3.toFixed(1)} ${y3.toFixed(1)}L${x4.toFixed(1)} ${y4.toFixed(1)}`
}

const RINGS = [486, 452, 372, 300, 196, 120, 64]
const SPOKES = Array.from({ length: 12 }, (_, i) => i * 30)
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5)
const TRACES = Array.from({ length: 10 }, (_, i) => ({
  deg: 9 + i * 36,
  r1: 196,
  r2: 236 + (i % 3) * 22,
  sweep: i % 2 === 0 ? 14 : -14,
}))
const ARCS = Array.from({ length: 6 }, (_, i) => i * 60)
const NODES = SPOKES.map((deg) => polar(372, deg))

const RUNE_PATHS: string[] = [
  ...TICKS.map((deg) => line(452, deg % 30 === 0 ? 418 : 438, deg)),
  ...SPOKES.map((deg) => line(196, 300, deg + 15)),
  ...ARCS.map((deg) => arc(410, deg + 8, deg + 52)),
  ...TRACES.map((t) => trace(t.deg, t.r1, t.r2, t.sweep)),
  star(300, 7, 3, 0),
  star(196, 5, 2, 18),
]

export function RuneFloor() {
  return (
    <div aria-hidden="true" className="doom-floor">
      <svg viewBox="0 0 1000 1000" className="doom-floor-disc">
        <defs>
          <g id="doom-rune" fill="none">
            {RINGS.map((r) => (
              <circle key={r} cx={C} cy={C} r={r} />
            ))}
            {RUNE_PATHS.map((d, i) => (
              <path key={i} d={d} />
            ))}
            {NODES.map(([x, y], i) => (
              <circle key={`n${i}`} cx={x} cy={y} r={9} />
            ))}
          </g>
        </defs>
        <use href="#doom-rune" className="doom-floor-glow" />
        <use href="#doom-rune" className="doom-floor-core" />
      </svg>
    </div>
  )
}
