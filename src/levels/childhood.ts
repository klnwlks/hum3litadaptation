import type { State, Thing } from '../engine/types'
import { inc, num, REDACTION } from '../game/state'
import { findKnife, flickering, her, knifeFound, pair, rest, songRoom, type Real } from './dream'
import { card, ph, tex } from './room'

const WIDTH = 13
// Each crossing of the middle row flips the room in a blink; the brothers' beds step toward the window.
const flips = (s: State) => num(s, 'mirror_flips')
const mirrored = (s: State) => flips(s) % 2 === 1
const BED_ROWS = [8, 3, 2, 1]

// Furniture in both layouts, each with its real twin.
function furniture(t: Thing, real: Real): Thing[] {
  const shown = t.shown ?? (() => true)
  const flipped = { x: WIDTH - 1 - t.at.x - ((t.size?.x ?? 1) - 1), y: t.at.y }
  return [
    ...pair({ ...t, shown: (s) => !mirrored(s) && shown(s) }, real),
    ...pair({ ...t, id: `${t.id}_m`, at: flipped, shown: (s) => mirrored(s) && shown(s) }, real),
  ]
}

const beds = BED_ROWS.flatMap((y, step) =>
  [4, 8].flatMap((x) =>
    pair(
      {
        id: `e_brother_bed_${step}_${x}`,
        at: { x, y },
        color: '#8a7a9a',
        height: 0.4,
        shown: (s) => Math.min(flips(s), BED_ROWS.length - 1) === step,
        lines: [ph('prince', "a small unmade bed, his brother's")],
      },
      { color: '#7a7a80', height: 1.1, lines: [ph('prince', 'his brother, a statue: she is singing to them')] },
    ),
  ),
)

const things: Thing[] = [
  ...beds,
  ...furniture(
    {
      id: 'e_violin_case',
      at: { x: 2, y: 8 },
      color: '#6a3a1a',
      height: 0.3,
      lines: [ph('prince', "a child's violin"), { ...ph('prince', "he plays a note that doesn't resolve"), sound: 'sounds/violin.ogg' }],
    },
    {
      color: '#000000',
      image: card('REDACTED', '#000000'),
      lines: [{ speaker: 'redaction', text: REDACTION }],
      after: (ctx) => inc(ctx, 'redactions_seen'),
    },
  ),
  ...furniture(
    { id: 'e_fathers_letter', at: { x: 9, y: 2 }, color: '#d8d0b0', height: 0.7, lines: [ph('prince', 'a letter from his father on the desk')] },
    { color: '#d8d0b0', lines: [ph('prince', "the king's order: duty as excuse")] },
  ),
  ...furniture(
    {
      id: 'e_toy_sword',
      at: { x: 3, y: 3 },
      color: '#a08050',
      height: 0.1,
      solid: false,
      shown: (s) => !knifeFound(4)(s),
      lines: [
        {
          ...ph('prince', 'a wooden sword on the floor'),
          choices: [
            { text: "PLACEHOLDER: leave it, it's a toy", lines: [ph('prince', 'only a toy')] },
            { text: 'PLACEHOLDER: take it up as a weapon', lines: [ph('prince', 'steel in his hand')], after: findKnife(4) },
          ],
        },
      ],
    },
    { color: '#b0b0c0', lines: [ph('prince', 'the knife, steel')] },
  ),
  ...furniture(
    { id: 'e_his_bed', at: { x: 9, y: 8 }, size: { x: 1, y: 2 }, color: '#8a6a5a', height: 0.4, lines: [{ ...ph('prince', 'his own bed'), choices: [rest('PLACEHOLDER: lie down')] }] },
    { color: '#5a3a20', lines: [ph('prince', "lying at the tree's roots")] },
  ),
]

// Song 4, summer: a lullaby to the newest stones, his brothers. Knife: choose the toy. The turning point.
export const childhood = songRoom({
  n: 4,
  view: '3d',
  tiles: {
    '0': { color: '#fff0c0', solid: true, glow: true, image: tex('<rect width="16" height="16" fill="#fff0c0"/><rect x="7" width="2" height="16" fill="#c0a070"/><rect y="7" width="16" height="2" fill="#c0a070"/>') },
    '.': { color: '#8a6a48', image: tex('<rect width="16" height="16" fill="#8a6a48"/><rect y="3" width="16" height="1" fill="#6a4a30"/><rect y="11" width="16" height="1" fill="#6a4a30"/><rect x="6" y="4" width="1" height="7" fill="#6a4a30"/>') },
    '#': { color: '#b09070', solid: true, image: tex('<rect width="16" height="16" fill="#c8a888"/><rect x="2" width="3" height="16" fill="#d8bc9c"/><rect x="10" width="3" height="16" fill="#d8bc9c"/><rect x="7" y="5" width="1" height="1" fill="#a07858"/><rect x="15" y="12" width="1" height="1" fill="#a07858"/>') },
  },
  // A sunlit memory, overexposed; once the room has flipped, the picture splits a little.
  effects: (s) => ({
    bloom: 0.5,
    grain: 0.15,
    vignette: 0.45,
    tint: { color: '#ffe8d8', amount: 0.3 },
    aberration: (mirrored(s) ? 0.4 : 0) + (flickering(s) ? 0.6 : 0),
  }),
  ceiling: { color: '#f0e8e0', height: 1.5 },
  lighting: { ambient: 0.45, ambientColor: '#fff4ec' },
  fog: { color: '#f0e8e4', distance: 14 },
  map: [
    '#####000#####',
    '#.....H.....#',
    ...Array<string>(8).fill('#...........#'),
    '#.....@.....#',
    '#############',
  ],
  legend: {
    H: her(4, [
      { ...ph('song', 'a lullaby to the newest stones, his brothers'), image: card('her eyes on him (real register)') },
      ph('song', 'she looks at him and keeps singing'),
    ]),
  },
  things,
  triggers: [{ at: { x: 1, y: 5 }, size: { x: 11, y: 1 }, enter: (ctx) => (ctx.flash('#000000'), inc(ctx, 'mirror_flips')) }],
})
