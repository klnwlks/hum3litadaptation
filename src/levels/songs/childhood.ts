import type { State, Thing } from '../../engine/types'
import { inc, num, REDACTION } from '../../game/state'
import { findKnife, flickering, her, knifeFound, pair, rest, songRoom, type Real } from './dream'
import { card, ph, photo, tex } from '../room'
import { falseWindow, skybox } from '../props/false-windows'
import { fathersDesk, kingsOrder } from '../props/room-accents'
import { bedsideLamp, litFixture } from '../props/room-fixtures'
import { brotherBeds, princeBed, violinCase } from '../props/scenery'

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
  [4, 8].flatMap((x, brother) => {
    const [bed, statue] = pair(
      {
        id: `e_brother_bed_${step}_${x}`,
        at: { x, y },
        size: { x: 1, y: 2 },
        color: '#8a7a9a',
        height: 0.4,
        model: brotherBeds[brother],
        shown: (s) => Math.min(flips(s), BED_ROWS.length - 1) === step,
        lines: [ph('prince', "a small unmade bed, his brother's")],
      },
      { color: '#7a7a80', height: 1.1, model: undefined, lines: [ph('prince', 'his brother, a statue: she is singing to them')] },
    )
    return [bed, { ...statue, size: undefined }]
  }),
)

const things: Thing[] = [
  ...beds,
  ...furniture(
    {
      id: 'e_violin_case',
      at: { x: 2, y: 8 },
      color: '#6a3a1a',
      height: 0.3,
      model: violinCase,
      lines: [ph('prince', "a child's violin"), { ...ph('prince', "he plays a note that doesn't resolve"), sound: 'sounds/violin.ogg' }],
    },
    {
      color: '#000000',
      model: undefined,
      image: card('REDACTED', '#000000'),
      lines: [{ speaker: 'redaction', text: REDACTION }],
      after: (ctx) => inc(ctx, 'redactions_seen'),
    },
  ),
  ...furniture(
    { id: 'e_fathers_letter', at: { x: 9, y: 2 }, color: '#d8d0b0', height: 0.7, model: fathersDesk, lines: [ph('prince', 'a letter from his father on the desk')] },
    { color: '#d8d0b0', model: kingsOrder, lines: [ph('prince', "the king's order: duty as excuse")] },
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
    {
      id: 'e_his_bed', at: { x: 9, y: 8 }, size: { x: 1, y: 2 }, color: '#8a6a5a', height: 0.4, model: princeBed,
      lines: [{ ...ph('prince', 'his own bed'), choices: [rest('PLACEHOLDER: lie down')] }],
    },
    { color: '#5a3a20', model: undefined, lines: [ph('prince', "lying at the tree's roots")] },
  ),
]

// One lamp on either side keeps the light balanced when the furniture mirrors.
const lamps = [2.73, 10.27].map((x, i) => litFixture(`bedroom_lamp_${i + 1}`, { x, y: 9.48 }, 0,
  { color: '#ffcb91', intensity: 0.68, radius: 3.4 }, bedsideLamp))

const WALL = { color: '#b09070', solid: true, image: photo('bedroom-wall') }
const window = falseWindow({
  id: 'bedroom_false_window', tile: { x: 5, y: 0 }, tiles: 3, face: 's',
  sill: 0.48, head: 1.56, ceiling: 1.9, wall: WALL, trim: '#a28b73', glow: '#ffcfa6',
})

// Song 4, summer: a lullaby to the newest stones, his brothers. Knife: choose the toy. The turning point.
export const childhood = songRoom({
  n: 4,
  name: 'The Bedroom',
  view: '3d',
  tiles: {
    '.': { color: '#8a6a48', image: photo('bedroom-floor') },
    '#': WALL,
    w: { ...WALL, wall: false },
  },
  // Weak bedside light leaves the bar of sun from the window dominant.
  effects: (s) => ({
    bloom: 0.8,
    grain: 0.15,
    vignette: 0.45,
    tint: { color: '#ffe8d8', amount: 0.3 },
    aberration: (mirrored(s) ? 0.4 : 0) + (flickering(s) ? 0.6 : 0),
  }),
  ceiling: {
    color: '#85776a',
    height: 1.9,
    image: tex('<rect width="16" height="16" fill="#85776a"/><path d="M0 3h16v1H0zM0 9h16v1H0zM0 14h16v1H0z" fill="#73645b"/><path d="M0 0h16v2H0z" fill="#4f382c"/><path d="M0 2h16v1H0z" fill="#a4876b"/>'),
  },
  lighting: { ambient: 0.07, ambientColor: '#ffe8d0' },
  fog: { distance: 12 },
  skybox: skybox({
    zenith: '#6c4862', sky: '#b06f72', horizon: '#eeae86', far: '#7b5a66', near: '#3e2f3f', ground: '#2b2230',
    sun: { color: '#ffe0a0', faces: [3] },
  }),
  map: [
    '#####www#####',
    '#.....H.....#',
    ...Array<string>(8).fill('#...........#'),
    '#.....@.....#',
    '#############',
  ],
  legend: {
    H: her(
      4,
      [
        { ...ph('song', 'a lullaby to the newest stones, his brothers'), image: card('her eyes on him (real register)') },
        ph('song', 'she looks at him and keeps singing'),
      ],
      // The sun comes in behind her.
      { light: { color: '#fff0d8', intensity: 2.2, radius: 10 } },
    ),
  },
  things: [...things, ...lamps, ...window],
  triggers: [{ at: { x: 1, y: 5 }, size: { x: 11, y: 1 }, enter: (ctx) => (ctx.flash('#000000'), inc(ctx, 'mirror_flips')) }],
})
