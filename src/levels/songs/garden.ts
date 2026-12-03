import type { Thing, Trigger, Vec } from '../../engine/types'
import { inc, num } from '../../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { card, FLASHLIGHT, photo, ph, tex } from '../room'
import { falseWindow, skybox } from '../props/false-windows'
import { bareBranch, gardenGate, looseNet, standingMirror } from '../props/room-accents'
import { gardenLantern, litFixture } from '../props/room-fixtures'
import { overgrownChair, wateringCan } from '../props/scenery'

const CEILING_HEIGHT = 2.1
const lanterns = [{ x: 8.4, y: 12.1 }, { x: 4.2, y: 8.2 }, { x: 11.7, y: 7.4 }, { x: 7.0, y: 2.55 }]
  .map((at, i) => litFixture(`garden_lantern_${i + 1}`, at, CEILING_HEIGHT,
    { color: '#e8d9a9', intensity: 0.56, radius: 3.1, flicker: 0.06 }, gardenLantern))
const WALL = { color: '#7a6a5a', solid: true, image: photo('wallpaper') }
const windows = ([[{ x: 0, y: 7 }, 'e'], [{ x: 16, y: 11 }, 'w']] as const).flatMap(([tile, face]) => falseWindow({
  id: `garden_false_window_${face}`, tile, tiles: 2, face,
  sill: 0.5, head: 1.72, ceiling: CEILING_HEIGHT, wall: WALL, trim: '#7f7e68', glow: '#d8b2d0',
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
  tiles: {
    '=': { color: '#6a5038', image: photo('floorboards') },
    '#': WALL,
    w: { ...WALL, wall: false },
  },
  // Weak lanterns in the dark house. Her pink light still dominates the flowers.
  effects: { bloom: 0.6, desaturate: -0.25, dither: 0.4, tint: { color: '#ff90c0', amount: 0.2 } },
  ceiling: { height: CEILING_HEIGHT, color: '#746d60', image: photo('plaster') },
  skybox: skybox({
    zenith: '#4c4774', sky: '#86699a', horizon: '#d39cae', far: '#4b4c5b', near: '#32333e', ground: '#24252d',
    sun: { color: '#f6c897', faces: [0, 1], twin: true },
  }),
  lighting: { ambient: 0.12, player: { ...FLASHLIGHT, radius: 7 } },
  map: MAP,
  legend: {
    O: {
      id: 'e_overgrowth',
      tile: '=',
      color: '#3a6a3a',
      image: photo('overgrowth'),
      lines: [ph('prince', 'the way he came is grown over')],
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
      lines: [ph('prince', 'flowers through the floorboards, turned toward her song')],
    },
    H: her(2, [ph('song', 'the mountain waking; the flowers open and turn to follow the sound, not him')], {
      tile: '=',
      light: { color: '#ffa0c8', intensity: 1.3, radius: 5 },
    }),
    k: twin(
      {
        id: 'e_shears',
        tile: '=',
        color: '#8a8a70',
        height: 0.1,
        shown: (s) => !knifeFound(2)(s),
        lines: [
          {
            ...ph('prince', 'garden shears among the flowers'),
            choices: [
              { text: 'PLACEHOLDER: trim the flowers', lines: [ph('prince', 'the flowers grow back')] },
              { text: 'PLACEHOLDER: look at the blades', lines: [ph('prince', 'not shears: the knife')], after: findKnife(2) },
            ],
          },
        ],
      },
      { color: '#b0b0c0', lines: [ph('prince', 'the knife')] },
    ),
    W: twin(
      { id: 'e_watering_can', tile: '=', color: '#5a7a8a', height: 0.4, model: wateringCan, lines: [ph('prince', 'water for the garden')] },
      { color: '#6a9a2a', model: undefined, lines: (s) => [ph('prince', `the calamansi: ${num(s, 'calamansi')} left`)] },
    ),
    f: twin(
      { id: 'e_flower', tile: '=', color: '#e080a0', height: 0.2, lines: [ph('prince', 'one flower to pick; he picks it')] },
      { color: '#a0a0a0', lines: [ph('prince', 'a feather off her branch')] },
      'feather',
    ),
    M: twin(
      {
        id: 'e_mirror',
        tile: '=',
        color: '#8a9aa0',
        height: 1.2,
        model: standingMirror,
        lines: [ph('prince', 'his reflection'), { ...ph('prince', "then a woman's face"), image: card('bride flicker') }],
        after: (ctx) => inc(ctx, 'bride_flickers'),
      },
      { color: '#3a3020', model: bareBranch, lines: [ph('prince', 'nothing: a bare branch')] },
    ),
    G: twin(
      { id: 'e_gate_latch', tile: '=', color: '#5a4a3a', height: 0.8, model: gardenGate, lines: [ph('prince', 'a garden gate; he works the latch')] },
      { color: '#6a6a6a', model: looseNet, lines: [ph('prince', 'a net being set')] },
      'net',
    ),
    C: {
      id: 'e_overgrown_chair', tile: '=', color: '#4a5a3a', height: 0.6, model: overgrownChair,
      lines: [{ ...ph('prince', 'an overgrown chair'), choices: [rest('PLACEHOLDER: sit')] }],
    },
  },
  things: [...blooms, ...lanterns, ...windows],
  triggers: steps,
})
