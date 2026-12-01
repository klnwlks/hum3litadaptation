import type { Thing, Trigger } from '../engine/types'
import { dreamAction, num } from '../game/state'
import { findKnife, her, songRoom } from './dream'
import { card, ph, tex } from './room'

const C = 10
const LIGHT = '#f0d080'
// Walking toward the center shrinks the room: reaching `within` tiles of it closes bars at `bars`, two tiles out
// so they never land on him.
const RINGS = [
  { within: 6, bars: 8 },
  { within: 3, bars: 5 },
  { within: 1, bars: 3 },
]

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
    shown: (s) => num(s, 'cage_ring') > i,
    lines: [ph('prince', 'bars of light')],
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
      ctx.say([{ ...ph('prince', 'nothing anywhere; then his hand: he has been holding the knife all along'), image: card('his hand, holding the knife') }])
    },
  }),
)

// Song 7, gold: the cycle closing, "a century of peace". Knife: accept it. No flicker: the cut proves nothing.
export const cage = songRoom({
  n: 7,
  view: '3d',
  tiles: {
    '.': { color: '#3a3220', image: tex('<rect width="16" height="16" fill="#2a2418"/><rect width="16" height="1" fill="#a08840"/><rect width="1" height="16" fill="#a08840"/>') },
    '#': { color: '#c0a050', solid: true, glow: true, image: tex('<rect width="16" height="16" fill="#2a2418"/><rect x="1" width="2" height="16" fill="#f0d080"/><rect x="7" width="2" height="16" fill="#f0d080"/><rect x="13" width="2" height="16" fill="#f0d080"/>') },
  },
  // The most beautiful room: a cathedral of white light, closing in at the edges as he walks inward.
  effects: (s) => ({ bloom: 1, dither: 0.3, tint: { color: '#fff0d0', amount: 0.3 }, vignette: 0.4 + 0.15 * num(s, 'cage_ring') }),
  ceiling: { color: '#fff8ec', height: 4, glow: true },
  lighting: { ambient: 0.4, ambientColor: '#fffaf0' },
  fog: (s) => ({ color: '#fff8ec', distance: 10 - 2 * num(s, 'cage_ring') }),
  missing: [ph('prince', 'he searches for the knife; it is nowhere')],
  map: [
    '#####################',
    '#.........H.........#',
    ...Array<string>(8).fill('#...................#'),
    '#.........P.........#',
    ...Array<string>(8).fill('#...................#'),
    '#........D@L........#',
    '#####################',
  ],
  legend: {
    H: her(7, [{ ...ph('song', 'gold: the cycle closing, "a century of peace"'), image: card('her, hand-drawn (real register)') }]),
    P: { id: 'e_perch', color: LIGHT, glow: true, height: 1, lines: [ph('prince', 'an empty perch at the center: where she will be')] },
    D: { id: 'e_cage_door', color: LIGHT, height: 1.4, lines: [ph('prince', 'the cage door, open, inviting')] },
    L: { id: 'e_lock_and_key', color: '#c09020', height: 0.6, lines: [ph('prince', 'a key in the lock; he turns it')], after: dreamAction('lock') },
  },
  things: bars,
  triggers: closing,
})
