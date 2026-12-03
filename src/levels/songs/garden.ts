import type { Thing, Trigger, Vec } from '../../engine/types'
import { inc, num } from '../../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { card, FLASHLIGHT, line, photo, footsteps, tex } from '../room'
import { falseWindow, morningSkybox } from '../props/false-windows'
import { bareBranch, gardenGate, looseNet, standingMirror } from '../props/room-accents'
import { gardenLantern, litFixture } from '../props/room-fixtures'
import { calamansiPile, feather, gardenShears, overgrownChair, paleAster, steelKnife, wateringCan } from '../props/scenery'

const CEILING_HEIGHT = 2.1
const lanterns = [{ x: 8.4, y: 12.1 }, { x: 4.2, y: 8.2 }, { x: 11.7, y: 7.4 }, { x: 7.0, y: 2.55 }]
  .map((at, i) => litFixture(`garden_lantern_${i + 1}`, at, CEILING_HEIGHT,
    { color: '#e8d9a9', intensity: 0.56, radius: 3.1, flicker: 0.06 }, gardenLantern))
const WALL = { color: '#7a6a5a', solid: true, image: photo('wallpaper') }
const windows = ([[{ x: 0, y: 7 }, 'e'], [{ x: 16, y: 11 }, 'w']] as const).flatMap(([tile, face]) => falseWindow({
  id: `garden_false_window_${face}`, tile, tiles: 2, face,
  sill: 0.5, head: 1.72, ceiling: CEILING_HEIGHT, wall: WALL, trim: '#7f7e68', glow: '#e9f3d2',
}))

// The garden runs north: each doorway grows shut once he is two rows past it.
const MAP = [
  '#################',
  '#===M=====H=====#',
  '#===============#',
  '#==PP==k===G====#',
  '#===============#',
  '########O########',
  '#===============#',
  'w==W====f====PP=#',
  'w===============#',
  '#====PP======C==#',
  '###O#############',
  '#===============w',
  '#===PP=====PP===w',
  '#=======@=======#',
  '#################',
]
const key = (v: Vec) => `${v.x},${v.y}`
const cells = MAP.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '#' || ch === 'w' ? [] : [{ x, y }])))
const doors = cells.filter((c) => MAP[c.y][c.x] === 'O')

// Each step blooms flowers on the tile he just left.
const blooms = cells.map(
  (c): Thing => ({
    id: `e_bloom_${c.x}_${c.y}`,
    at: c,
    height: 0.1,
    solid: false,
    color: '#c06080',
    image: tex('<rect x="3" y="3" width="3" height="3" fill="#e07aa0"/><rect x="4" y="4" width="1" height="1" fill="#ffe080"/><rect x="10" y="8" width="3" height="3" fill="#c090e0"/><rect x="11" y="9" width="1" height="1" fill="#ffe080"/><rect x="5" y="11" width="3" height="3" fill="#ffffff"/><rect x="6" y="12" width="1" height="1" fill="#ffe080"/>'),
    shown: (s) => s.flags[`bloom:${key(c)}`] === true,
    lines: [],
  }),
)
const steps = cells.map(
  (c): Trigger => ({
    at: c,
    enter: (ctx) => {
      const last = ctx.state.flags.garden_trail
      if (typeof last === 'string' && last !== key(c)) ctx.set(`bloom:${last}`, true)
      ctx.set('garden_trail', key(c))
      for (const d of doors) if (c.y <= d.y - 2) ctx.set(`seal:${key(d)}`, true)
    },
  }),
)

// Song 2, asters in early spring: the mountain waking, flowers opening. Knife: recognize it in disguise.
export const garden = songRoom({
  n: 2,
  name: 'The Garden',
  view: '3d',
  ambience: { src: '/sounds/garden.ogg', volume: 0.6 },
  tiles: {
    '=': { color: '#6a5038', image: photo('floorboards'), step: footsteps('wood') },
    '#': WALL,
    w: { ...WALL, wall: false },
  },
  // Weak lanterns in the dark house. Her pink light still dominates the flowers.
  effects: { bloom: 0.6, desaturate: -0.25, dither: 0.4, tint: { color: '#ff90c0', amount: 0.2 } },
  ceiling: { height: CEILING_HEIGHT, color: '#746d60', image: photo('plaster') },
  skybox: morningSkybox,
  lighting: { ambient: 0.12, player: { ...FLASHLIGHT, radius: 7 } },
  map: MAP,
  legend: {
    O: {
      id: 'e_overgrowth',
      tile: '=',
      color: '#3a6a3a',
      image: photo('overgrowth'),
      lines: [line('prince', 'The way I came is grown over. Good. No one need follow me in.')],
      wrap: (t) => ({ ...t, shown: (s) => s.flags[`seal:${key(t.at)}`] === true }),
    },
    P: {
      tile: '=', color: '#a04070', height: 0.3,
      image: tex(
        '<path d="M4 2h1v8H4zM10 4h1v6h-1zM15 1h1v9h-1zM21 5h1v5h-1zM27 3h1v7h-1z" fill="#617343"/>' +
        '<path d="M3 1h3v3H3zM9 3h3v3H9zM14 0h3v3h-3zM20 4h3v3h-3zM26 2h3v3h-3z" fill="#b77393"/>' +
        '<path d="M4 2h1v1H4zM10 4h1v1h-1zM15 1h1v1h-1zM21 5h1v1h-1zM27 3h1v1h-1z" fill="#dfb88b"/>',
        32, 10,
      ),
      lines: [line('prince', 'Asters push up through the floorboards. Every head is turned toward her.')],
    },
    H: her(2, [line('song', '♪ small bright notes opening one by one, like a mountain waking ♪'), line('song', '♪ the petals turn to follow it, away from the door ♪')], {
      tile: '=',
      light: { color: '#ffa0c8', intensity: 1.3, radius: 5 },
    }),
    k: twin(
      {
        id: 'e_shears',
        tile: '=',
        color: '#8a8a70',
        height: 0.1,
        model: gardenShears,
        shown: (s) => !knifeFound(2)(s),
        lines: [
          {
            ...line('prince', 'Garden shears lie among the flowers.'),
            choices: [
              { text: 'Trim a few stems', lines: [line('prince', 'The cut stems are open again by the time I turn. They grow back.')] },
              { text: 'Turn the blades to the light', lines: [line('prince', 'Not shears. A knife, one blade, long. I will keep it. It is for my own arm.')], after: findKnife(2) },
            ],
          },
        ],
      },
      { color: '#b0b0c0', model: steelKnife, lines: [line('prince', 'The knife, steel, with grass on it.')] },
    ),
    W: twin(
      { id: 'e_watering_can', tile: '=', color: '#5a7a8a', height: 0.4, model: wateringCan, lines: [line('prince', 'A watering can. The garden has been dry a long time. I will not use it.')] },
      { color: '#6a9a2a', model: calamansiPile, lines: (s) => [line('prince', `The calamansi. ${num(s, 'calamansi')} left.`)] },
    ),
    f: twin(
      { id: 'e_flower', tile: '=', color: '#e080a0', height: 0.2, model: paleAster, lines: [line('prince', 'One flower, paler than the rest. I pick it for the king.')] },
      { color: '#a0a0a0', model: feather, lines: [line('prince', 'A feather, off her branch. I put it in my coat.')] },
      'feather',
    ),
    M: twin(
      {
        id: 'e_mirror',
        tile: '=',
        color: '#8a9aa0',
        height: 1.2,
        model: standingMirror,
        lines: [line('prince', 'My reflection. Tidy, tired, awake.'), { ...line('prince', 'Behind my shoulder, a woman. Gone. Nerves.'), image: card('bride flicker') }],
        after: (ctx) => inc(ctx, 'bride_flickers'),
      },
      { color: '#3a3020', model: bareBranch, lines: [line('prince', 'No glass. A bare branch, and no leaves on it.')] },
    ),
    G: twin(
      { id: 'e_gate_latch', tile: '=', color: '#5a4a3a', height: 0.8, model: gardenGate, lines: [line('prince', 'A garden gate. The latch is stiff. I work it loose, and the gate swings easy.')] },
      { color: '#6a6a6a', model: looseNet, lines: [line('prince', 'A net, rusted at the knots, hung across the gate. I am setting it.')] },
      'net',
    ),
    C: {
      id: 'e_overgrown_chair', tile: '=', color: '#4a5a3a', height: 0.6, model: overgrownChair,
      lines: [{ ...line('prince', 'A chair, grown through with vine. The seat looks soft.'), choices: [rest('Sit down, only for a minute')] }],
    },
  },
  things: [...blooms, ...lanterns, ...windows],
  triggers: steps,
})
