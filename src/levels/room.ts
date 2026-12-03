import { defineLevel, resolve } from '../engine/level'
import type { Ctx, Effects, Frames, Level, Light, Line, Thing, Trigger, Vec } from '../engine/types'
import { bleed, perception } from '../game/state'

export type Register = 'prince' | 'legend' | 'statue_real' | 'song' | 'song_subtitled' | 'redaction' | 'system'

// A spoken line. The speaker is the register; registers will get their own text box looks.
export const line = (register: Register, text: string) => ({ speaker: register, text })

// Labeled gray card: stand-in for any missing image or video.
export const card = (label: string, color = '#3a3a3a') =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="${color}"/><text x="160" y="124" fill="#ddd" font-family="monospace" font-size="14" text-anchor="middle">${label}</text></svg>`,
  )}`

// Pixel texture from SVG shapes on a `w` by `h` canvas: tiles repeat it once per tile, sprites stretch it.
export const tex = (shapes: string, w = 16, h = w) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" shape-rendering="crispEdges">${shapes}</svg>`)}`

// Photo textures (public/textures, CC0), crushed to 64×64: see CREDITS.md there.
export const photo = (name: string) => `/textures/${name}.png`

// Footstep variants built by scripts/sounds.sh: public/sounds/step-<name>-1.ogg and on.
export const footsteps = (name: string, n = 6) => Array.from({ length: n }, (_, i) => `/sounds/step-${name}-${i + 1}.ogg`)

// Outdoors on Tabor: rock, forest, grass, dirt paths and a night stream.
const TILES: Level['tiles'] = {
  '#': { color: '#4a443c', solid: true, image: photo('rock') },
  '^': { color: '#2a4630', solid: true, image: photo('canopy') },
  '.': { color: '#2c2620', image: photo('grass'), step: footsteps('grass') },
  ':': { color: '#5e4e36', image: photo('dirt'), step: footsteps('rock') },
  '~': { color: '#24405a', water: { color: '#16283a', sky: '#0a0d1a', waves: 0.7 } },
  x: { color: '#8a7a3a' },
}

// A cold handheld light for the dream rooms; the default torch is for the real mountain.
export const FLASHLIGHT: Light = { color: '#f2ece0', intensity: 1.5, radius: 5.5, flicker: 0.04 }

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

// A map letter: each 4-connected block of one letter becomes one object that size, standing on `tile` (default '.').
// Uppercase letters default to solid, lowercase to walk-on. Ids: `id` (then `id_2`, ...) or `<room>_<letter><n>`.
export type Piece = Omit<Thing, 'id' | 'at' | 'size'> & { id?: string; tile?: string; wrap?: (thing: Thing) => Thing | Thing[] }

function parse(room: string, map: string[], legend: Record<string, Piece>) {
  const grid = map.map((row) => [...row])
  const things: Thing[] = []
  const count: Record<string, number> = {}
  let spawn: Vec | undefined
  grid.forEach((row, y) =>
    row.forEach((ch, x) => {
      if (ch === '@') spawn = { x, y }
      const piece = legend[ch]
      if (!piece) return
      const cells: Vec[] = []
      const stack = [{ x, y }]
      while (stack.length > 0) {
        const c = stack.pop()!
        if (grid[c.y]?.[c.x] !== ch) continue
        grid[c.y][c.x] = piece.tile ?? '.'
        cells.push(c)
        stack.push({ x: c.x + 1, y: c.y }, { x: c.x - 1, y: c.y }, { x: c.x, y: c.y + 1 }, { x: c.x, y: c.y - 1 })
      }
      const xs = cells.map((c) => c.x)
      const ys = cells.map((c) => c.y)
      const at = { x: Math.min(...xs), y: Math.min(...ys) }
      const n = (count[ch] = (count[ch] ?? 0) + 1)
      const { id, tile: _, wrap = (t: Thing) => t, ...rest } = piece
      things.push(
        ...[
          wrap({
            solid: ch !== ch.toLowerCase(),
            ...rest,
            id: id ? (n > 1 ? `${id}_${n}` : id) : `${room}_${ch}${n}`,
            at,
            size: { x: Math.max(...xs) - at.x + 1, y: Math.max(...ys) - at.y + 1 },
          }),
        ].flat(),
      )
    }),
  )
  // The start tile continues a path it sits on.
  if (spawn) grid[spawn.y][spawn.x] = grid[spawn.y][spawn.x - 1] === ':' || grid[spawn.y][spawn.x + 1] === ':' ? ':' : '.'
  return { map: grid.map((row) => row.join('')), things, spawn }
}

export type Room = Omit<Level, 'tiles' | 'triggers' | 'spawn' | 'things'> & {
  // Added to the shared tiles.
  tiles?: Level['tiles']
  triggers?: Trigger[]
  // Defaults to the map's `@`.
  spawn?: Vec
  legend?: Record<string, Piece>
  // Extra objects, after the map's (so map objects win interaction ties).
  things?: Thing[]
  exit?: (ctx: Ctx) => void
  exitWhen?: Trigger['when']
  arrive?: (ctx: Ctx) => void
}

// TUNE: the shared look. Both views are dark outside the torch; top-down keeps a little ambient to read the room.
const TORCH: Light = { color: '#ffb060', intensity: 1.3, radius: 4.5, flicker: 0.35 }
const EFFECTS: Effects = { vignette: 0.7, grain: 0.25, scanlines: 0.1, dither: 0.6, bloom: 0.8 }
// Grain and dither crawl over the void around a top-down room; bloom blows out the player.
const TOP_EFFECTS: Effects = { grain: 0.12, scanlines: 0.05, dither: 0.35, bloom: 0.35 }

// Room from an ASCII map; `x` tiles run `exit` while `exitWhen` holds.
export function grayBox({ exit, exitWhen, arrive, legend = {}, things = [], tiles, triggers = [], ...level }: Room): Level {
  const parsed = parse(level.id, level.map, legend)
  const spawn = level.spawn ?? parsed.spawn
  if (!spawn) throw new Error(`${level.id}: no spawn and no '@' in the map`)
  const exits: Trigger[] = parsed.map.flatMap((row, y) =>
    [...row].flatMap((ch, x) => (exit && ch === 'x' ? [{ at: { x, y }, when: exitWhen, enter: exit }] : [])),
  )
  return defineLevel({
    ceiling: { color: '#0d0d10', height: 1.5 },
    lighting: (s) => ({ ambient: s.view === '3d' ? 0.03 : 0.12, player: s.view === '3d' ? TORCH : { ...TORCH, radius: 5.5 } }),
    fog: (s) => (s.view === '3d' ? { distance: 6.5 } : { distance: 11 }),
    ...level,
    map: parsed.map,
    spawn,
    things: [...parsed.things, ...things],
    effects: (s) => ({ ...EFFECTS, ...(s.view === 'top' && TOP_EFFECTS), bleed: bleed(s), ...(level.effects && resolve(level.effects, s)) }),
    perception,
    tiles: { ...TILES, ...tiles },
    triggers: [arrival(level.id, arrive), ...exits, ...triggers],
  })
}

// Card view: nothing to walk; its lines play over a full-screen card (a line's own `image` wins).
const cards = (id: string, label: string, lines: Line[], arrive?: (ctx: Ctx) => void): Level =>
  defineLevel({
    id,
    view: 'top',
    map: ['.'],
    tiles: TILES,
    spawn: { x: 0, y: 0 },
    things: [],
    enter: lines.map((l) => ({ image: card(label), full: true, ...(typeof l === 'string' ? { text: l } : l) })),
    triggers: [arrival(id, arrive)],
  })

// Plays its cards, then `then` runs.
export const cardRoom = (id: string, label: string, lines: Line[], then?: (ctx: Ctx) => void): Level =>
  cards(id, label, lines, then && (({ wait }) => wait(0, then)))

// The game ends here: its cards play, then the final image (an image-only line) stays on screen for good.
export const endRoom = (id: string, label: string, lines: Line[], final: Frames): Level =>
  cards(id, label, [...lines, { image: final, full: true }], ({ image }) => image(final))

export const prop = (id: string, at: Vec, color: string, lines: Line[], extra: Partial<Thing> = {}): Thing => ({
  id,
  at,
  color,
  lines,
  ...extra,
})
