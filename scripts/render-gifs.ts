// Renders the README's GIFs with the real engine: a stub DOM collects what DotGrid writes to each dot,
// and this script draws those values into frames. Run with `npm run gifs`; output goes to docs/.
import { mkdirSync, writeFileSync } from 'node:fs'
import gifenc from 'gifenc'
import { DotGrid, drawAll, driveManually } from '../src/engine.ts'
import type { DotKind } from '../src/patterns.ts'

const { GIFEncoder, applyPalette, quantize } = gifenc

type Style = Record<string, string>
type Stub = { style: Style; className: string; remove(): void; appendChild(c: Stub): void; children: Stub[] }

const stub = (): Stub => {
  const s: Stub = { style: {}, className: '', children: [], remove() {}, appendChild: (c) => void s.children.push(c) }
  return s
}
;(globalThis as any).document = { createElement: stub }

let now = 0
driveManually(() => now)

const BG = [0x16, 0x17, 0x19]
const FPS = 50
const DT = 1000 / FPS

// Colour maths for color-mix(in oklab, …), the way the engine blends a dot from one colour to the next.
const hex = (h: string): number[] => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
const toLin = (c: number): number => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toSrgb = (c: number): number => 255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055))
function oklab([r, g, b]: number[]): number[] {
  const [R, G, B] = [r, g, b].map(toLin)
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function srgb([L, a, b]: number[]): number[] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(toSrgb)
}
/** A dot's colour as the engine wrote it: a kind's colour, or a color-mix() between two of them. */
function colourOf(css: string): number[] {
  const hexes = css.match(/#[0-9a-f]{6}/gi) ?? ['#ffffff']
  const mix = css.match(/color-mix\(in oklab, .*? ([\d.]+)%/)
  if (!mix) return hex(hexes[0])
  const p = Number(mix[1]) / 100
  const [to, from] = [oklab(hex(hexes[0])), oklab(hex(hexes[1] ?? hexes[0]))]
  return srgb(to.map((v, k) => from[k] + (v - from[k]) * p))
}

/** One loader on a square tile, `px` wide, its grid `grid` px wide in the middle. */
function tile(n: 3 | 5, px: number, grid: number) {
  const root = stub()
  const g = new DotGrid(root as unknown as HTMLElement, n)
  const frames: Uint8Array[] = []
  const snap = (): void => {
    const buf = new Uint8Array(px * px * 4)
    for (let i = 0; i < px * px; i++) buf.set([...BG, 255], i * 4)
    const cell = grid / n
    const off = (px - grid) / 2
    root.children.forEach((d, i) => {
      const v = Number(d.style.opacity ?? 0)
      if (v <= 0.002) return
      const scale = Number(d.style.transform?.match(/scale\(([\d.]+)\)/)?.[1] ?? 0.45)
      const rad = (cell * 0.72 * scale) / 2
      const cx = off + (i % n) * cell + cell / 2
      const cy = off + Math.floor(i / n) * cell + cell / 2
      const col = colourOf(d.style.color ?? '')
      // 4×4 samples per pixel for smooth edges.
      for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++)
        for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
          if (x < 0 || y < 0 || x >= px || y >= px) continue
          let hit = 0
          for (let sy = 0; sy < 4; sy++)
            for (let sx = 0; sx < 4; sx++) if ((x + (sx + 0.5) / 4 - cx) ** 2 + (y + (sy + 0.5) / 4 - cy) ** 2 <= rad * rad) hit++
          if (!hit) continue
          const a = (hit / 16) * v
          const k = (y * px + x) * 4
          for (let c = 0; c < 3; c++) buf[k + c] = Math.round(buf[k + c] + (col[c] - buf[k + c]) * a)
        }
    })
    frames.push(buf)
  }
  return { g, frames, snap }
}

/** Advance the clock to `ms`, recording a frame every DT from `from` on. */
function run(t: ReturnType<typeof tile>, to: number, from = -Infinity): void {
  while (now < to) {
    now += DT
    drawAll()
    if (now >= from) t.snap()
  }
}

function write(name: string, px: number, frames: Uint8Array[]): void {
  // One palette for all frames, so colours do not flicker from frame to frame.
  const sample = new Uint8Array(frames.length * px * px * 4)
  frames.forEach((f, k) => sample.set(f, k * f.length))
  const palette = quantize(sample, 256)
  const enc = GIFEncoder()
  for (const f of frames) enc.writeFrame(applyPalette(f, palette), px, px, { palette, delay: DT })
  enc.finish()
  writeFileSync(`docs/${name}.gif`, enc.bytes())
  console.log(`docs/${name}.gif  ${frames.length} frames  ${(enc.bytes().length / 1024).toFixed(0)} KiB`)
}

mkdirSync('docs', { recursive: true })

// The tour: every kind morphs into the next, the last settles into a tick and goes dark, and the loop
// starts again by lighting up from the centre.
{
  now = 0
  const t = tile(5, 160, 104)
  const tour: DotKind[] = ['think', 'command', 'read', 'edit', 'web', 'agent', 'tool']
  const step = 1700
  t.g.set(tour[0])
  t.snap()
  tour.slice(1).forEach((kind, k) => {
    run(t, (k + 1) * step)
    t.g.set(kind)
  })
  run(t, tour.length * step)
  t.g.set('done')
  run(t, tour.length * step + 1800)
  t.g.set('off')
  run(t, tour.length * step + 2400)
  write('tour', 160, t.frames)
}

// One loop per kind, recorded once the pattern runs on its own, as long as the pattern's own period.
const loops: [DotKind, 3 | 5, number][] = [
  ['think', 5, 2400],
  ['command', 5, 3400],
  ['read', 5, 3000],
  ['edit', 5, 2380],
  ['web', 5, 1300],
  ['agent', 5, 2200],
  ['tool', 5, 1900],
  ['spin', 3, 1520]
]
for (const [kind, n, period] of loops) {
  now = 0
  const t = tile(n, 72, n === 5 ? 48 : 30)
  t.g.set(kind)
  run(t, 2000 + period, 2000 + DT)
  write(kind, 72, t.frames)
}

// Done: a turn of work ends in a tick, then the dots go dark and the next turn starts.
{
  now = 0
  const t = tile(5, 72, 48)
  t.g.set('edit')
  t.snap()
  run(t, 1400)
  t.g.set('done')
  run(t, 3400)
  t.g.set('off')
  run(t, 4000)
  write('done', 72, t.frames)
}
