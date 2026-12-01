import { defineLevel } from '../engine/level'
import type { Ctx, Level, Line, Thing, Trigger, Vec } from '../engine/types'

export type Register = 'prince' | 'legend' | 'statue_real' | 'song' | 'song_subtitled' | 'redaction' | 'system'

// Speaker stands in for the register until registers get their own text box looks.
export const ph = (register: Register, what: string) => ({ speaker: register, text: `PLACEHOLDER: ${what}` })

// Labeled gray card: stand-in for any missing image or video.
export const card = (label: string, color = '#3a3a3a') =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="${color}"/><text x="160" y="124" fill="#ddd" font-family="monospace" font-size="14" text-anchor="middle">${label}</text></svg>`,
  )}`

const TILES: Level['tiles'] = {
  '#': { color: '#3a3a3a', solid: true },
  '.': { color: '#161616' },
  x: { color: '#4a4a20' },
}

// Covers the whole room and sets the `room` flag, so it fires once per visit, when the player is placed.
const arrival = (id: string, arrive?: (ctx: Ctx) => void): Trigger => ({
  at: { x: 0, y: 0 },
  size: { x: 99, y: 99 },
  when: (s) => s.flags.room !== id,
  enter: (ctx) => {
    ctx.set('room', id)
    arrive?.(ctx)
  },
})

type Room = Omit<Level, 'tiles' | 'triggers'> & {
  exit?: (ctx: Ctx) => void
  exitWhen?: Trigger['when']
  arrive?: (ctx: Ctx) => void
}

// Gray-box room; `x` tiles run `exit` while `exitWhen` holds.
export function grayBox({ exit, exitWhen, arrive, ...level }: Room): Level {
  const exits: Trigger[] = level.map.flatMap((row, y) =>
    [...row].flatMap((ch, x) => (exit && ch === 'x' ? [{ at: { x, y }, when: exitWhen, enter: exit }] : [])),
  )
  return defineLevel({
    ceiling: { color: '#0d0d10', height: 1.5 },
    lighting: { ambient: 0.5 },
    ...level,
    tiles: TILES,
    triggers: [arrival(level.id, arrive), ...exits],
  })
}

// Card view: nothing to walk; plays its lines over a full-screen card, then `then` runs.
export const cardRoom = (id: string, label: string, lines: Line[], then?: (ctx: Ctx) => void): Level =>
  defineLevel({
    id,
    view: 'top',
    map: ['.'],
    tiles: TILES,
    spawn: { x: 0, y: 0 },
    things: [],
    enter: lines.map((l) => ({ ...(typeof l === 'string' ? { text: l } : l), image: card(label), full: true })),
    triggers: [arrival(id, then && (({ wait }) => wait(0, then)))],
  })

export const prop = (id: string, at: Vec, color: string, lines: Line[], extra: Partial<Thing> = {}): Thing => ({
  id,
  at,
  color,
  lines,
  ...extra,
})
