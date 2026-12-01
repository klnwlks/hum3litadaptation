import type { Thing } from '../engine/types'
import { inc, num } from '../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { ph, tex } from './room'

const DUSK = '#5a3a50'
const WATER = '#3a5a78'

// The tide rises one row up the beach each time the horizon sends him back.
const tide = [1, 2, 3, 4].map(
  (k): Thing => ({
    id: `e_tide_${k}`,
    at: { x: 1, y: 9 + k },
    size: { x: 15, y: 1 },
    height: 0.04,
    solid: false,
    color: WATER,
    shown: (s) => num(s, 'shore_tide') >= k,
    lines: [],
  }),
)

// Song 1, shallow seas: a lullaby to the statues, rest like a tide. Knife: pick it up.
export const shore = songRoom({
  n: 1,
  view: '3d',
  sky: DUSK,
  ceiling: { color: DUSK, height: 3 },
  fog: { color: DUSK, distance: 7 },
  // Violet dusk, water shimmering; no torch, the light is the sky's.
  effects: { wobble: 0.35, bloom: 0.9, vignette: 0.6, tint: { color: '#b8a0ff', amount: 0.35 } },
  lighting: { ambient: 0.3, ambientColor: '#b8a8d8' },
  tiles: {
    ',': { color: '#a08a68', image: tex('<rect width="16" height="16" fill="#a08a68"/><rect x="1" y="4" width="6" height="1" fill="#b49c78"/><rect x="9" y="11" width="5" height="1" fill="#b49c78"/><rect x="4" y="13" width="1" height="1" fill="#8a7456"/>') },
    '~': { color: WATER, image: tex(`<rect width="16" height="16" fill="${WATER}"/><rect x="2" y="5" width="4" height="1" fill="#6a8aa8"/><rect x="10" y="12" width="4" height="1" fill="#6a8aa8"/><rect x="8" y="2" width="2" height="1" fill="#e0a080"/>`) },
    // The horizon: glows so it reads as sky, not wall.
    ';': { color: DUSK, solid: true, glow: true },
  },
  map: [
    ';;;;;;;;;;;;;;;;;',
    ';~~~~~~~H~~~~~~~;',
    ';~~~~~~~~~~~~~~~;',
    ';~~~~~~~~~~~~~~~;',
    ';~~~~~~~~~~~~~~~;',
    ';~~~~~~~~~~~~~~~;',
    ';~~~~~~~~~~~~~~~;',
    ';~~~~~~~~~k~~~~~;',
    ';~~~~~~~~~~~~~~~;',
    ';,W,,W,,V,,W,,W,;',
    ';,,,,,,,,,,,,,,,;',
    ';,,f,,,,,,,,,B,,;',
    ';,,,,,,s,,,,,,,,;',
    ';,,,,,,,,,,,,,,,;',
    ';,,,,,,,@,,,,,,,;',
    '#################',
  ],
  legend: {
    H: her(1, [ph('song', 'a lullaby to the watchers: rest like a tide')], { tile: '~' }),
    k: twin(
      {
        id: 'e_knife_01',
        tile: '~',
        color: '#e0e0f0',
        glow: true,
        height: 0.1,
        shown: (s) => !knifeFound(1)(s),
        lines: [ph('prince', 'a knife glinting in the shallows; he picks it up'), { speaker: 'system', text: 'C: cut' }],
        after: findKnife(1),
      },
      { color: '#b0b0c0', lines: [ph('prince', 'the knife in his hand')] },
    ),
    W: twin(
      {
        id: 'e_watcher',
        tile: ',',
        color: '#4a3a40',
        height: 1.1,
        lines: [{ ...ph('prince', 'a figure facing the sea, like someone watching a sunset'), choices: [rest('PLACEHOLDER: watch with them')] }],
      },
      { color: '#7a7a80', lines: [ph('statue_real', 'a statue')] },
    ),
    V: twin(
      { id: 'e_watcher_brother', tile: ',', color: '#4a3a40', height: 1.1, lines: [ph('prince', 'a figure facing the sea')] },
      { color: '#7a7a80', lines: [ph('prince', 'a statue: his brother')] },
    ),
    f: twin(
      { id: 'e_footprints', tile: ',', color: '#8a7454', height: 0.02, lines: [ph('prince', 'prints in the sand, not his, leading to the watchers')] },
      { color: '#5a3a20', lines: [ph('prince', "earlier princes' tracks at the tree's roots")] },
    ),
    B: twin(
      { id: 'e_boat', tile: ',', color: '#6a4a2a', height: 0.5, lines: [ph('prince', 'a boat pulled up on the sand')] },
      { color: '#c09020', glow: true, lines: [ph('prince', 'the cage, waiting')] },
      'cage',
    ),
    s: twin(
      { id: 'e_shell', tile: ',', color: '#e0d0c0', height: 0.1, lines: [ph('song', 'held to the ear: the sea, and a song under it')] },
      { color: '#e0d0c0', glow: true, lines: [ph('song', 'her song, briefly clear')] },
    ),
  },
  things: tide,
  // Walking toward the horizon returns him to the beach, facing the other way.
  triggers: [
    {
      at: { x: 1, y: 1 },
      size: { x: 15, y: 4 },
      enter: (ctx) => {
        ctx.flash('#000000')
        ctx.shift({ x: 0, y: 9 }, Math.PI)
        inc(ctx, 'shore_tide', 1, 4)
      },
    },
  ],
})
