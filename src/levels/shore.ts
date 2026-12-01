import type { Thing } from '../engine/types'
import { inc, num } from '../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { ph, tex } from './room'

const SKY = '#b08a8c'
const DEEP = '#24405e'
const MID = '#34607e'
const SHALLOW = '#5a8c98'
const WET = '#6e604c'
// Where the glints point: the middle of the sun sprite.
const SUN = { at: { x: 20.5, y: 0.5 }, height: 1.4, color: '#ffe0c0' }

// Four frames of crests drifting and a glint wandering over `base`.
const water = (base: string, crest: string, glint: string) =>
  [0, 1, 2, 3].map((i) =>
    tex(
      `<rect width="16" height="16" fill="${base}"/><rect x="${(i * 4) % 16}" y="3" width="5" height="1" fill="${crest}"/><rect x="${(i * 4 + 9) % 16}" y="10" width="4" height="1" fill="${crest}"/><rect x="${(13 + i * 5) % 16}" y="${(6 + i * 3) % 16}" width="1" height="1" fill="${glint}"/>`,
    ),
  )
const SHALLOWS = water(SHALLOW, '#8ab8c0', '#ffe0c8')
// The surf line: water runs up the wet sand and back, edged with foam.
const SURF = [0, 1, 2, 3, 2, 1].map((i) =>
  tex(`<rect width="16" height="16" fill="${WET}"/><rect width="16" height="${3 + i * 3}" fill="${SHALLOW}"/><rect y="${3 + i * 3}" width="16" height="2" fill="#f0eee4"/>`),
)
// A stick-figure silhouette standing with its back to the camera.
const FIGURE = tex('<rect x="6" y="1" width="4" height="4" fill="#2a2028"/><rect x="5" y="5" width="6" height="9" fill="#2a2028"/><rect x="5" y="14" width="2" height="10" fill="#2a2028"/><rect x="9" y="14" width="2" height="10" fill="#2a2028"/>', 16, 24)

// The tide rises one row up the beach each time the horizon sends him back.
const tide = [1, 2, 3, 4].map(
  (k): Thing => ({
    id: `e_tide_${k}`,
    at: { x: 0, y: 10 + k },
    size: { x: 41, y: 1 },
    height: 0.03,
    solid: false,
    color: SHALLOW,
    image: SHALLOWS,
    fps: 3,
    shown: (s) => num(s, 'shore_tide') >= k,
    lines: [],
  }),
)

// Low on the horizon, behind her; glows through the haze.
const sun: Thing = {
  id: 'e_sun',
  at: { x: 19, y: 0 },
  size: { x: 3, y: 1 },
  elevation: 0.2,
  height: 2.4,
  solid: false,
  glow: true,
  color: '#ffc8a0',
  image: tex('<rect x="10" y="2" width="12" height="28" fill="#ffb890"/><rect x="5" y="6" width="22" height="20" fill="#ffb890"/><rect x="2" y="11" width="28" height="10" fill="#ffb890"/><rect x="11" y="8" width="10" height="16" fill="#ffe0c0"/><rect x="8" y="11" width="16" height="10" fill="#ffe0c0"/>', 32),
  lines: [],
}

// Song 1, shallow seas: a lullaby to the statues, rest like a tide. Knife: pick it up.
// No walls: the sea runs to the edge of the map and fades into the sky.
export const shore = songRoom({
  n: 1,
  view: '3d',
  sky: SKY,
  ceiling: { color: SKY, height: 3 },
  fog: { color: SKY, distance: 18 },
  // Rose dusk; the light is the sky's, no torch.
  effects: { wobble: 0.08, bloom: 0.9, vignette: 0.5, tint: { color: '#ffd0c8', amount: 0.1 } },
  lighting: { ambient: 0.45, ambientColor: '#ffd8d0' },
  tiles: {
    ',': { color: '#a89070', image: tex('<rect width="16" height="16" fill="#a89070"/><rect x="1" y="4" width="6" height="1" fill="#bca282"/><rect x="9" y="11" width="5" height="1" fill="#bca282"/><rect x="4" y="13" width="1" height="1" fill="#8a7456"/>') },
    ';': { color: WET, image: tex(`<rect width="16" height="16" fill="${WET}"/><rect x="3" y="6" width="5" height="1" fill="#8a7a62"/><rect x="10" y="12" width="3" height="1" fill="#8a7a62"/>`) },
    '*': { color: SHALLOW, image: SURF, fps: 4 },
    // Open water, deepening away from the beach; it mirrors the sky and glitters toward the sun.
    '-': { color: SHALLOW, water: { color: SHALLOW, sky: SKY, sun: SUN, waves: 0.6 } },
    '~': { color: MID, water: { color: MID, sky: SKY, sun: SUN } },
    '"': { color: DEEP, water: { color: DEEP, sky: SKY, sun: SUN, waves: 1.3 } },
    // The bluff behind the beach: sand with dune grass.
    '^': { color: '#9a8262', solid: true, image: tex('<rect width="16" height="16" fill="#9a8262"/><rect x="2" y="2" width="1" height="4" fill="#6a7a4a"/><rect x="4" y="3" width="1" height="3" fill="#6a7a4a"/><rect x="10" y="9" width="1" height="4" fill="#6a7a4a"/><rect x="12" y="10" width="1" height="3" fill="#6a7a4a"/><rect x="6" y="13" width="4" height="1" fill="#8a7252"/>') },
  },
  // Wide enough that the sides fade into the haze before the map ends.
  map: [
    '"""""""""""""""""""""""""""""""""""""""""',
    '""""""""""""""""""""H""""""""""""""""""""',
    '"""""""""""""""""""""""""""""""""""""""""',
    '"""""""""""""""""""""""""""""""""""""""""',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '------------------------k----------------',
    '-----------------------------------------',
    '*****************************************',
    ';;;;;;;;;;;W;;;W;;;V;;;W;;;W;;W;;;;;;;;;;',
    ',,,,,,,,,,,,,f,,,,,,,,,,,,,BB,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,s,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,@,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
  ],
  legend: {
    H: her(1, [ph('song', 'a lullaby to the watchers: rest like a tide')], { tile: '"' }),
    k: twin(
      {
        id: 'e_knife_01',
        tile: '-',
        color: '#e0e0f0',
        // A blade standing in the shallows, catching the sun.
        image: tex('<rect x="7" y="1" width="2" height="9" fill="#f0f0ff"/><rect x="8" y="1" width="1" height="9" fill="#a8a8c0"/><rect x="5" y="10" width="6" height="1" fill="#6a5a40"/><rect x="7" y="11" width="2" height="4" fill="#5a4030"/>'),
        glow: true,
        height: 0.35,
        shown: (s) => !knifeFound(1)(s),
        lines: [ph('prince', 'a knife glinting in the shallows; he picks it up'), { speaker: 'system', text: 'C: cut' }],
        after: findKnife(1),
      },
      { color: '#b0b0c0', image: undefined, lines: [ph('prince', 'the knife in his hand')] },
    ),
    W: twin(
      {
        id: 'e_watcher',
        tile: ';',
        color: '#2a2028',
        image: FIGURE,
        height: 1.1,
        lines: [{ ...ph('prince', 'a figure facing the sea, like someone watching a sunset'), choices: [rest('PLACEHOLDER: watch with them')] }],
      },
      { color: '#7a7a80', image: undefined, lines: [ph('statue_real', 'a statue')] },
    ),
    V: twin(
      { id: 'e_watcher_brother', tile: ';', color: '#2a2028', image: FIGURE, height: 1.1, lines: [ph('prince', 'a figure facing the sea')] },
      { color: '#7a7a80', image: undefined, lines: [ph('prince', 'a statue: his brother')] },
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
  things: [sun, ...tide],
  // Walking toward the horizon returns him to the beach, facing the other way.
  triggers: [
    {
      at: { x: 0, y: 0 },
      size: { x: 41, y: 5 },
      enter: (ctx) => {
        ctx.flash('#000000')
        ctx.shift({ x: 0, y: 9 }, Math.PI)
        inc(ctx, 'shore_tide', 1, 4)
      },
    },
  ],
})
