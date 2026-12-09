# morphdots

<img src="docs/tour.gif" width="160" height="160" alt="One loader morphing through every kind of work, then settling into a tick">

Animated dot-grid loaders, one pattern per kind of work. When the kind changes, the dots morph into the
new pattern one by one, from the centre out, so there is never a hard cut or a blank frame. At the end
of a task they settle into a tick.

They come from [LARP](https://github.com/pxldi/larp), where they show what a Claude Code session is
doing.

| | Kind | Pattern | Default colour |
| --- | --- | --- | --- |
| <img src="docs/think.gif" width="72" height="72" alt="think"> | `think` | dots swell on their own slow beat | accent |
| <img src="docs/command.gif" width="72" height="72" alt="command"> | `command` | lines of output scroll up | amber |
| <img src="docs/read.gif" width="72" height="72" alt="read"> | `read` | a sweep goes round with a fading trail | blue |
| <img src="docs/edit.gif" width="72" height="72" alt="edit"> | `edit` | a cursor writes the grid, then it clears | accent |
| <img src="docs/web.gif" width="72" height="72" alt="web"> | `web` | rings travel out from the centre | blue |
| <img src="docs/agent.gif" width="72" height="72" alt="agent"> | `agent` | three lights circle the centre | amber |
| <img src="docs/tool.gif" width="72" height="72" alt="tool"> | `tool` | columns rise and fall like a level meter | accent |
| <img src="docs/spin.gif" width="72" height="72" alt="spin"> | `spin` | a light runs round the edge (made for 3×3) | accent |
| <img src="docs/done.gif" width="72" height="72" alt="done"> | `done` | settles into a tick, here after `edit` | muted |

`idle` (one dim centre dot) and `off` (nothing) are still.

No dependencies. The React component is optional. The loaders need no stylesheet. With
`prefers-reduced-motion` each pattern holds one still frame and a kind change is a short crossfade.

## Install

```bash
npm install morphdots
```

## React

```tsx
import { Dots } from 'morphdots/react'

<Dots kind={busy ? 'command' : 'done'} size={20} />
```

| Prop | Default | |
| --- | --- | --- |
| `kind` | | the pattern; changing it morphs |
| `size` | `16` | width and height, px or any CSS length |
| `grid` | `5` | `5` or `3` dots per side |
| `colour` | the kind's | any CSS colour |
| `quiet` | `false` | dimmer and slower, for background work |
| `label` | the kind | accessible name |

## Without a framework

```ts
import { DotGrid } from 'morphdots'

const el = document.querySelector<HTMLElement>('#loader')! // empty, with a width and height
const dots = new DotGrid(el, 5)
dots.set('read')
dots.set('edit') // morphs
dots.set('done')
dots.destroy()
```

All loaders on a page share one `requestAnimationFrame` loop. A loader at rest is not drawn.

## Colours

Set these CSS variables on a loader or any parent:

```css
:root {
  --morphdots-accent: #e08a65;
  --morphdots-amber: #e9b02c;
  --morphdots-blue: #7f9ff5;
  --morphdots-muted: #72757d;
}
```

## Development

```bash
npm install
npm test
npm run demo   # every kind in the browser
npm run gifs   # redraws docs/*.gif with the real engine
```

## Licence

MIT
