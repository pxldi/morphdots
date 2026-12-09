import { DotGrid, WORKING, type DotKind } from '../src/index.ts'

const ALL: DotKind[] = [...WORKING, 'idle', 'done']

function loader(parent: HTMLElement, kind: DotKind, size: number, grid = 5, quiet = false): DotGrid {
  const fig = document.createElement('figure')
  const el = document.createElement('span')
  el.style.width = el.style.height = `${size}px`
  const cap = document.createElement('figcaption')
  cap.textContent = kind
  fig.append(el, cap)
  parent.append(fig)
  const g = new DotGrid(el, grid)
  g.set(kind, { quiet })
  return g
}

for (const kind of ALL) loader(document.getElementById('five')!, kind, 40)
for (const kind of ['spin', 'think', 'agent', 'done'] as DotKind[]) loader(document.getElementById('three')!, kind, 28, 3)
for (const kind of ['command', 'agent'] as DotKind[]) loader(document.getElementById('quiet')!, kind, 40, 5, true)

const bigEl = document.getElementById('big')!
bigEl.style.width = bigEl.style.height = '96px'
const big = new DotGrid(bigEl, 5)
const buttons = document.getElementById('buttons')!
const pick = (kind: DotKind): void => {
  big.set(kind)
  for (const b of buttons.children) b.setAttribute('aria-pressed', String(b.textContent === kind))
}
for (const kind of ALL) {
  const b = document.createElement('button')
  b.textContent = kind
  b.onclick = () => pick(kind)
  buttons.append(b)
}
pick('think')
