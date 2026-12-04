import type { Line, ModelPart, State, Thing, Trigger, Vec } from '../../engine/types'
import { inc, num, REDACTION } from '../../game/state'
import { findKnife, flickering, her, knifeFound, pair, rest, songRoom, type Real } from './dream'
import { card, line, photo, footsteps, tex } from '../room'
import { falseWindow, morningSkybox } from '../props/false-windows'
import { eldestStatue, secondStatue } from '../props/petrified'
import { fathersDesk, kingsOrder } from '../props/room-accents'
import { bedsideLamp, litFixture } from '../props/room-fixtures'
import { bookshelf, chair, curtains, dresser, landscape, mothersPortrait, rockingHorse, rug, shirt, toyChest, wardrobe } from '../props/bedroom'
import { brotherBeds, exposedRoots, princeBed, steelKnife, toySword, violinCase } from '../props/scenery'

const WIDTH = 13
const CEILING = 1.9
// Each crossing of the middle row flips the room in a blink. It starts as a plain bedroom, everything square to
// the walls; with each crossing the furniture comes further loose and the brothers' beds step toward the window.
const flips = (s: State) => num(s, 'mirror_flips')
const mirrored = (s: State) => flips(s) % 2 === 1
const stage = (s: State) => Math.min(flips(s), 3)
const BED_ROWS = [9, 7, 2, 1]

// Turned about its own center, then backed off `push` tiles (toward a wall), or hung upside down from the ceiling.
type Pose = { at: Vec; size?: Vec; yaw?: number; roll?: number; push?: number; elevation?: number; hung?: true }
function posed(model: readonly ModelPart[], { yaw = 0, roll = 0, push = 0, hung }: Omit<Pose, 'at'>): ModelPart[] {
  return model.map((part) => ({ ...part, rotation: [hung ? Math.PI : 0, yaw, roll], position: [-Math.sin(yaw) * push, 0, -Math.cos(yaw) * push] }))
}
const flip = (p: Pose): Pose => ({ ...p, at: { x: WIDTH - p.at.x - (p.size?.x ?? 1), y: p.at.y }, yaw: -(p.yaw ?? 0), roll: -(p.roll ?? 0) })

// Scenery only, one pose per stage, mirrored with the room. Gone while the cut shows what is really here.
// `solid` as a number is a square box that wide around the model, for small things he should not walk through.
// Solid poses past the first keep off rows 4-6, where the player stands when they appear.
function decor(id: string, model: readonly ModelPart[], solid: boolean | number, poses: [Pose, Pose, Pose, Pose], lines: Line[] = []): Thing[] {
  return poses.flatMap((pose, k) => (k < 3 ? [k % 2 === 1] : [false, true]).map((m): Thing => {
    const p = m ? flip(pose) : pose
    const tight = typeof solid === 'number'
    const { yaw = 0, push = 0 } = p
    return {
      id: `bedroom_${id}_${k}${m ? '_m' : ''}`, lines, color: model[0].color, solid: solid !== false,
      at: tight
        ? { x: p.at.x + (p.size?.x ?? 1) / 2 - Math.sin(yaw) * push - solid / 2, y: p.at.y + (p.size?.y ?? 1) / 2 - Math.cos(yaw) * push - solid / 2 }
        : p.at,
      size: tight ? { x: solid, y: solid } : p.size,
      elevation: p.hung ? CEILING : p.elevation, model: posed(model, tight ? { ...p, push: 0 } : p),
      shown: (s) => !flickering(s) && stage(s) === k && mirrored(s) === m,
    }
  }))
}

// Models face +z at yaw 0.
const FACES_EAST = Math.PI / 2, FACES_WEST = -Math.PI / 2, FACES_NORTH = Math.PI
const scenery: Thing[] = [
  ...decor('wardrobe', wardrobe, true, [
    { at: { x: 1, y: 5 }, size: { x: 1, y: 2 }, yaw: FACES_EAST, push: 0.18 },
    { at: { x: 1, y: 7 }, size: { x: 1, y: 2 }, yaw: FACES_EAST, push: 0.18 },
    { at: { x: 4, y: 7 }, size: { x: 1, y: 2 }, yaw: FACES_EAST + 0.2 },
    { at: { x: 5, y: 8 }, size: { x: 2, y: 1 }, yaw: 0.08 },
  ]),
  ...decor('dresser', dresser, true, [
    { at: { x: 11, y: 3 }, yaw: FACES_WEST, push: 0.23 },
    { at: { x: 11, y: 3 }, yaw: FACES_WEST + 0.12, push: 0.18 },
    { at: { x: 10, y: 7 }, yaw: FACES_WEST + 0.6 },
    { at: { x: 9, y: 7 }, yaw: 0.4, hung: true },
  ]),
  ...decor('bookshelf', bookshelf, true, [
    { at: { x: 2, y: 1 }, push: 0.32 },
    { at: { x: 2, y: 1 }, push: 0.32, yaw: 0.05 },
    { at: { x: 1, y: 2 }, yaw: FACES_EAST, push: 0.3 },
    { at: { x: 3, y: 7 }, yaw: 0.8 },
  ]),
  ...decor('chair', chair, 0.5, [
    { at: { x: 9, y: 2 }, yaw: FACES_NORTH, push: -0.1 },
    { at: { x: 9, y: 2 }, yaw: FACES_NORTH + 0.5, push: -0.25 },
    { at: { x: 6, y: 3 }, yaw: 2 },
    { at: { x: 6, y: 3 }, yaw: FACES_NORTH },
  ]),
  ...decor('toy_chest', toyChest, true, [
    { at: { x: 2, y: 10 }, yaw: FACES_NORTH, push: 0.22 },
    { at: { x: 1, y: 10 }, yaw: FACES_NORTH + 0.1, push: 0.2 },
    { at: { x: 2, y: 10 }, yaw: FACES_NORTH + 0.4 },
    { at: { x: 10, y: 3 }, yaw: 0.5 },
  ]),
  ...decor('rug', rug, false, [
    { at: { x: 5, y: 6 }, size: { x: 3, y: 3 } },
    { at: { x: 5, y: 6 }, size: { x: 3, y: 3 }, yaw: 0.12 },
    { at: { x: 5, y: 6 }, size: { x: 3, y: 3 }, yaw: 0.35 },
    { at: { x: 5, y: 4 }, size: { x: 3, y: 3 }, yaw: 1.2 },
  ]),
  ...decor('rocking_horse', rockingHorse, 0.7, [
    { at: { x: 10, y: 7 }, yaw: FACES_WEST },
    { at: { x: 10, y: 7 }, yaw: FACES_WEST - 0.5 },
    // On the rug.
    { at: { x: 6, y: 7 }, elevation: 0.024 },
    { at: { x: 7, y: 3 } },
  ], ['my first pony', "we used to pretend we'd conquer the world and have our own treasures", "i'll have mine, very very soon"].map((text) => line('prince', text))),
  ...decor('landscape', landscape, false, [
    { at: { x: 11, y: 3 }, yaw: FACES_WEST, push: 0.47, elevation: 1.3 },
    { at: { x: 11, y: 3 }, yaw: FACES_WEST, push: 0.47, elevation: 1.3 },
    { at: { x: 11, y: 3 }, yaw: FACES_WEST, push: 0.47, elevation: 1.15, roll: 0.35 },
    { at: { x: 11, y: 3 }, yaw: FACES_WEST, push: 0.47, elevation: 1.3, roll: Math.PI },
  ]),
  ...decor('portrait', mothersPortrait, false, [
    { at: { x: 1, y: 9 }, yaw: FACES_EAST, push: 0.47, elevation: 1.1 },
    { at: { x: 1, y: 9 }, yaw: FACES_EAST, push: 0.47, elevation: 1.1 },
    { at: { x: 1, y: 9 }, yaw: FACES_EAST, push: 0.47, elevation: 0.75, roll: -0.25 },
    { at: { x: 1, y: 9 }, yaw: FACES_EAST, push: 0.47, elevation: 1.1, roll: Math.PI / 2 },
  ]),
  ...decor('shirt', shirt, false, [
    { at: { x: 5, y: 9 }, yaw: 0.4 },
    { at: { x: 5, y: 9 }, yaw: 0.4 },
    { at: { x: 6, y: 4 }, yaw: 1.3 },
    { at: { x: 4, y: 3 }, yaw: 2.2 },
  ]),
  { id: 'bedroom_curtains', at: { x: 5, y: 1 }, size: { x: 3, y: 1 }, solid: false, lines: [], color: curtains[1].color,
    model: posed(curtains, { push: 0.46 }), shown: (s) => !flickering(s) },
]

// Furniture in both layouts, each with its real twin.
function furniture(t: Thing, real: Real): Thing[] {
  const shown = t.shown ?? (() => true)
  const flipped = { x: WIDTH - 1 - t.at.x - ((t.size?.x ?? 1) - 1), y: t.at.y }
  return [
    ...pair({ ...t, shown: (s) => !mirrored(s) && shown(s) }, real),
    ...pair({ ...t, id: `${t.id}_m`, at: flipped, shown: (s) => mirrored(s) && shown(s) }, real),
  ]
}

// The toy sword won't be reached: each time he comes near it blinks somewhere else, three times, then stays.
const SWORD_SPOTS: Vec[] = [{ x: 3, y: 3 }, { x: 11, y: 8 }, { x: 7, y: 10 }, { x: 1, y: 3 }]
const swordDodges = SWORD_SPOTS.slice(0, -1).flatMap((at, i) => [false, true].map((m): Trigger => {
  const x = m ? WIDTH - 1 - at.x : at.x
  return {
    at: { x: x - 1, y: at.y - 1 },
    size: { x: 3, y: 3 },
    when: (s) => num(s, 'sword_jumps') === i && mirrored(s) === m && !knifeFound(4)(s) && !flickering(s),
    enter: (ctx) => (ctx.flash('#000000'), inc(ctx, 'sword_jumps')),
  }
}))

const BED_YAW = [FACES_NORTH, FACES_NORTH, FACES_NORTH, 0]
const beds = BED_ROWS.flatMap((y, step) =>
  [4, 8].flatMap((x, brother) => {
    const [bed, statue] = pair(
      {
        id: `e_brother_bed_${step}_${x}`,
        at: { x, y },
        size: { x: 1, y: 2 },
        color: '#8a7a9a',
        height: 0.4,
        model: posed(brotherBeds[brother], { yaw: BED_YAW[step] + (step === 2 ? (brother ? -0.12 : 0.12) : 0) }),
        shown: (s) => stage(s) === step,
        lines: [line('prince', "A small bed, not made. My brother's. He never made it.")],
      },
      { color: '#7a7a80', height: 1.1, model: brother ? secondStatue : eldestStatue, lines: [line('statue_real', '…the bed… still warm… she sang… by the bed…')] },
    )
    return [bed, { ...statue, size: undefined }]
  }),
)

const things: Thing[] = [
  ...beds,
  ...scenery,
  ...furniture(
    {
      id: 'e_violin_case',
      at: { x: 2, y: 8 },
      color: '#6a3a1a',
      height: 0.3,
      model: violinCase,
      lines: [line('prince', "A child's violin. Small. Mine."), { ...line('prince', 'I play one note. It waits. It does not come down.'), sound: 'sounds/violin.ogg' }],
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
    {
      id: 'e_fathers_letter', at: { x: 9, y: 1 }, color: '#d8d0b0', height: 0.7, model: posed(fathersDesk, { push: 0.18 }),
      lines: [line('prince', "dad's letter, i never really read it"), line('prince', "i don't think i want to.")],
    },
    { color: '#d8d0b0', model: kingsOrder, lines: [line('prince', 'The king has ordered it. So it is not mine. I only go.')] },
  ),
  ...SWORD_SPOTS.flatMap((at, i) => furniture(
    {
      id: `e_toy_sword_${i}`,
      at,
      color: '#a08050',
      height: 0.1,
      model: toySword,
      solid: false,
      shown: (s) => num(s, 'sword_jumps') === i && !knifeFound(4)(s),
      lines: [
        'i used to play with this wooden sword a lot, i kept hitting everything with it, until one day it snapped as i was using it.',
        "it's extra heavy, i wonder if...?",
        'it hurts',
        'it really burns',
        'my own choir has come to life',
        'as i squeeze lime onto my arm i awaken my senses yet again',
        "i can't fail yet",
        'you will be mine',
      ].map((text) => line('prince', text)),
      after: findKnife(4),
    },
    { color: '#b0b0c0', model: steelKnife, lines: [line('prince', 'The knife. Steel. In my hand.')] },
  )),
  ...furniture(
    {
      id: 'e_his_bed', at: { x: 10, y: 9 }, size: { x: 1, y: 2 }, color: '#8a6a5a', height: 0.4, model: posed(princeBed, { yaw: FACES_NORTH }),
      lines: [{ ...line('prince', 'My own bed. The sheet is cool.'), choices: [rest('Lie down, only for a little')] }],
    },
    { color: '#5a3a20', model: exposedRoots, lines: [line('prince', 'Roots. I am lying on roots. The ground is hard.')] },
  ),
]

// A nightstand lamp between each pair of beds, against the wall; it stays put so the light stays balanced.
const lamps = [3.5, 9.5].map((x, i) => litFixture(`bedroom_lamp_${i + 1}`, { x, y: 10.7 }, 0,
  { color: '#ffcb91', intensity: 0.68, radius: 3.4 }, bedsideLamp))

const WALL = { color: '#b09070', solid: true, image: photo('bedroom-wall') }
const window = falseWindow({
  id: 'bedroom_false_window', tile: { x: 5, y: 0 }, tiles: 3, face: 's',
  sill: 0.48, head: 1.56, ceiling: 1.9, wall: WALL, trim: '#a28b73', glow: '#e9f3d2',
})

// Song 4, summer: a lullaby to the newest stones, his brothers. Knife: choose the toy. The turning point.
export const childhood = songRoom({
  n: 4,
  name: 'The Bedroom',
  view: '3d',
  ambience: { src: '/sounds/childhood.ogg', volume: 0.6 },
  tiles: {
    '.': { color: '#8a6a48', image: photo('bedroom-floor'), step: footsteps('wood') },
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
  skybox: morningSkybox,
  enter: [line('prince', "our room wasn't this big")],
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
        line('prince', 'why are you showing this to me..? what could be in my room that interests you?'),
        { ...line('song', 'you-'), image: card('her eyes on him (real register)') },
        { speaker: 'redaction', text: REDACTION },
      ],
      // The sun comes in behind her.
      { light: { color: '#fff0d8', intensity: 2.2, radius: 10 }, after: (ctx) => inc(ctx, 'redactions_seen') },
    ),
  },
  things: [...things, ...lamps, ...window],
  triggers: [{ at: { x: 1, y: 5 }, size: { x: 11, y: 1 }, enter: (ctx) => (ctx.flash('#000000'), inc(ctx, 'mirror_flips')) }, ...swordDodges],
})
