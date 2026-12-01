import type { Thing, Trigger, Vec } from '../engine/types'
import { inc, num } from '../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { card, ph, tex } from './room'

// The garden runs north: each doorway grows shut once he is two rows past it.
const MAP = [
  '#################',
  '#===M=====H=====#',
  '#===============#',
  '#==PP==k===G====#',
  '#===============#',
  '########O########',
  '#===============#',
  '#==W====f====PP=#',
  '#===============#',
  '#====PP======C==#',
  '###O#############',
  '#===============#',
  '#===PP=====PP===#',
  '#=======@=======#',
  '#################',
]
const key = (v: Vec) => `${v.x},${v.y}`
const cells = MAP.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '#' ? [] : [{ x, y }])))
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
  view: 'top',
  tiles: {
    '=': { color: '#6a5038', image: tex('<rect width="16" height="16" fill="#6a5038"/><rect y="7" width="16" height="1" fill="#4a3826"/><rect x="5" width="1" height="7" fill="#4a3826"/><rect x="12" y="8" width="1" height="8" fill="#4a3826"/><rect x="9" y="3" width="1" height="2" fill="#4a8a3a"/><rect x="2" y="11" width="1" height="2" fill="#4a8a3a"/>') },
    '#': { color: '#7a6a5a', solid: true, image: tex('<rect width="16" height="16" fill="#7a6a5a"/><rect x="3" width="1" height="16" fill="#6a8a4a"/><rect x="4" y="5" width="2" height="1" fill="#6a8a4a"/><rect x="11" width="1" height="16" fill="#6a8a4a"/><rect x="9" y="10" width="2" height="1" fill="#6a8a4a"/>') },
  },
  // Spring: everything blooms and turns pink at the edges.
  effects: { bloom: 1, desaturate: -0.25, dither: 0.4, tint: { color: '#ff90c0', amount: 0.15 } },
  lighting: { ambient: 0.5, ambientColor: '#fff0f4' },
  map: MAP,
  legend: {
    O: {
      id: 'e_overgrowth',
      tile: '=',
      color: '#3a6a3a',
      image: tex('<rect width="16" height="16" fill="#2a5a2a"/><rect x="2" y="1" width="3" height="14" fill="#3a7a3a"/><rect x="9" y="3" width="4" height="12" fill="#3a7a3a"/><rect x="4" y="6" width="2" height="2" fill="#e07aa0"/><rect x="11" y="10" width="2" height="2" fill="#e07aa0"/>'),
      lines: [ph('prince', 'the way he came is grown over')],
      wrap: (t) => ({ ...t, shown: (s) => s.flags[`seal:${key(t.at)}`] === true }),
    },
    P: { tile: '=', color: '#a04070', height: 0.3, lines: [ph('prince', 'flowers through the floorboards, turned toward her song')] },
    H: her(2, [ph('song', 'the mountain waking; the flowers open and turn to follow the sound, not him')], { tile: '=' }),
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
      { id: 'e_watering_can', tile: '=', color: '#5a7a8a', height: 0.4, lines: [ph('prince', 'water for the garden')] },
      { color: '#6a9a2a', lines: (s) => [ph('prince', `the calamansi: ${num(s, 'calamansi')} left`)] },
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
        lines: [ph('prince', 'his reflection'), { ...ph('prince', "then a woman's face"), image: card('bride flicker') }],
        after: (ctx) => inc(ctx, 'bride_flickers'),
      },
      { color: '#3a3020', lines: [ph('prince', 'nothing: a bare branch')] },
    ),
    G: twin(
      { id: 'e_gate_latch', tile: '=', color: '#5a4a3a', height: 0.8, lines: [ph('prince', 'a garden gate; he works the latch')] },
      { color: '#6a6a6a', lines: [ph('prince', 'a net being set')] },
      'net',
    ),
    C: { id: 'e_overgrown_chair', tile: '=', color: '#4a5a3a', height: 0.6, lines: [{ ...ph('prince', 'an overgrown chair'), choices: [rest('PLACEHOLDER: sit')] }] },
  },
  things: blooms,
  triggers: steps,
})
