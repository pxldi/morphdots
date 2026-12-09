'use client'

import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { DotGrid } from './engine.ts'
import type { DotKind } from './patterns.ts'

export type { DotKind } from './patterns.ts'

/**
 * An animated grid of dots for one kind of work. Changing `kind` morphs the dots into the new pattern;
 * the element stays mounted, so there is never a blank frame between two kinds.
 */
export function Dots({
  kind,
  size = 16,
  grid = 5,
  colour,
  quiet = false,
  label,
  className,
  style
}: {
  kind: DotKind
  /** Width and height in px, or any CSS length. */
  size?: number | string
  grid?: 3 | 5
  /** Overrides the kind's own colour. */
  colour?: string
  /** Dimmer and slower, for work left in the background. */
  quiet?: boolean
  /** The accessible name; defaults to the kind. */
  label?: string
  className?: string
  style?: CSSProperties
}) {
  const el = useRef<HTMLSpanElement>(null)
  const engine = useRef<DotGrid | null>(null)
  useLayoutEffect(() => {
    const g = new DotGrid(el.current!, grid)
    engine.current = g
    return () => {
      g.destroy()
      engine.current = null
    }
  }, [grid])
  useLayoutEffect(() => {
    engine.current?.set(kind, { colour: colour ?? null, quiet })
  }, [kind, colour, quiet, grid])
  return <span ref={el} role="img" aria-label={label ?? kind} className={className} style={{ ...style, width: size, height: size }} />
}
