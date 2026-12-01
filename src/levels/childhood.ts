import type { State, Thing } from '../engine/types'
import { inc, num, REDACTION } from '../game/state'
import { findKnife, her, knifeFound, pair, rest, songRoom, type Real } from './dream'
import { card, ph } from './room'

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
  tiles: { '0': { color: '#fff0c0', solid: true, glow: true }, '.': { color: '#8a6a48' }, '#': { color: '#b09070', solid: true } },
  ceiling: { color: '#e0d0b0', height: 1.5 },
  lighting: { ambient: 0.45, ambientColor: '#ffe8b0' },
  fog: { color: '#e0d0b0', distance: 14 },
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
