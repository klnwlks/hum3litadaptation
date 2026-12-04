import type { Thing, Trigger } from '../../engine/types'
import { dreamAction, num } from '../../game/state'
import { findKnife, her, songRoom } from './dream'
import { cageLockAndKey, closingCageBars, emptyPerch, openCageDoor } from '../props/royal-props'
import { card, line, photo, footsteps } from '../room'

const C = 10
const LIGHT = '#f0d080'
// Walking toward the center shrinks the room: reaching `within` tiles of it closes bars at `bars`, two tiles out
// so they never land on him.
const RINGS = [
  { within: 6, bars: 8 },
  { within: 3, bars: 5 },
  { within: 1, bars: 3 },
]

const barModels = RINGS.map(({ bars: r }) => [closingCageBars(2 * r + 1, 0), closingCageBars(2 * r - 1, Math.PI / 2)])

const bars = RINGS.flatMap(({ bars: r }, i): Thing[] =>
  [
    { at: { x: C - r, y: C - r }, size: { x: 2 * r + 1, y: 1 } },
    { at: { x: C - r, y: C + r }, size: { x: 2 * r + 1, y: 1 } },
    { at: { x: C - r, y: C - r + 1 }, size: { x: 1, y: 2 * r - 1 } },
    { at: { x: C + r, y: C - r + 1 }, size: { x: 1, y: 2 * r - 1 } },
  ].map((side, k) => ({
    ...side,
    id: `e_cage_bars_${i}_${k}`,
    color: LIGHT,
    glow: true,
    height: 4,
    model: barModels[i][k < 2 ? 0 : 1],
    shown: (s) => num(s, 'cage_ring') > i,
    lines: [],
  })),
)

const closing = RINGS.map(
  ({ within }, i): Trigger => ({
    at: { x: C - within, y: C - within },
    size: { x: 2 * within + 1, y: 2 * within + 1 },
    when: (s) => num(s, 'cage_ring') <= i,
    enter: (ctx) => {
      ctx.set('cage_ring', i + 1)
      if (i < RINGS.length - 1) return
      // At the center the search ends: he never put it down.
      findKnife(7)(ctx)
    },
  }),
)

// Song 7, gold: the cycle closing, "a century of peace". Knife: accept it. No flicker: the cut proves nothing.
export const cage = songRoom({
  n: 7,
  name: 'The Cage',
  view: '3d',
  ambience: { src: '/sounds/cage.ogg', volume: 0.6 },
  tiles: {
    '.': { color: '#3a3220', image: photo('black-marble'), step: footsteps('marble', 4) },
    '#': { color: '#c0a050', solid: true, glow: true, image: photo('gold-bars') },
  },
  // The most beautiful room: a cathedral of white light, closing in at the edges as he walks inward.
  effects: (s) => ({ bloom: 1, dither: 0.3, tint: { color: '#fff0d0', amount: 0.3 }, vignette: 0.4 + 0.15 * num(s, 'cage_ring') }),
  ceiling: { color: '#fff8ec', height: 4, glow: true },
  lighting: { ambient: 0.15, ambientColor: '#fffaf0' },
  fog: (s) => ({ color: '#fff8ec', distance: 10 - 2 * num(s, 'cage_ring') }),
  map: [
    '#####################',
    '#.........H.........#',
    ...Array<string>(8).fill('#...................#'),
    '#.........P.........#',
    ...Array<string>(8).fill('#...................#'),
    '#........D@L........#',
    '#####################',
  ],
  enter: [line('prince', "oh. it's beautiful."), line('prince', "fitting for you, isn't it?")],
  legend: {
    H: her(7, [{ ...line('song', '♪ gold, round and level, a tune coming back to its first note ♪'), image: card('her, hand-drawn (real register)') }]),
    P: { id: 'e_perch', color: LIGHT, glow: true, height: 1, model: emptyPerch, lines: [line('prince', "this perch is where you'll sit, pretty and prim.")] },
    D: { id: 'e_cage_door', color: LIGHT, height: 1.4, model: openCageDoor, lines: [line('prince', "an open cage, i already know what it's for")] },
    L: { id: 'e_lock_and_key', color: '#c09020', height: 0.6, model: cageLockAndKey, lines: [line('prince', "i'm yours as much as you are mine.")], after: dreamAction('lock') },
  },
  things: bars,
  triggers: closing,
})
