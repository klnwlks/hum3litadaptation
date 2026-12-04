import type { ModelPart, Thing, Trigger } from '../../engine/types'
import { addLethargy } from '../../game/state'
import { findKnife, flickering, her, knifeFound, pair, songRoom, twin, type Real } from './dream'
import { FLASHLIGHT, photo, line, footsteps, type Piece } from '../room'
import { secondStatue, suitorStatues } from '../props/petrified'
import { calamansiPile, clearedGround, harvestBasket, harvestHook, steelKnife, yawed } from '../props/scenery'
import { bark, foliage, woodland } from '../tabor/woodland'

const NIGHT = '#000000'
const REACH_LETHARGY = 25 // TUNE
const CENTER_LANE = 7

// Every row leads to the same tree: near the top, each side lane blinks him over into the middle one.
const lanes = [1, 4, 10, 13, 16].map(
  (x): Trigger => ({
    at: { x, y: 5 },
    size: { x: 2, y: 1 },
    enter: (ctx) => (ctx.flash('#000000'), ctx.shift({ x: CENTER_LANE - x, y: 0 })),
  }),
)

const STATUE = { color: '#7a7a80', image: undefined, shape: undefined, height: 1.1 }

function fruitTree(dream: Omit<Piece, 'color' | 'wrap'>, real: Real): Piece {
  return {
    ...bark, height: 2.6, ...dream,
    wrap: (t) => [
      ...pair(t, real.model ? real : {
        ...real,
        model: yawed(suitorStatues[(t.at.x * 7 + t.at.y * 5) % suitorStatues.length], Math.atan2(7 - t.at.x, 1 - t.at.y)),
      }),
      { ...foliage(`${t.id}:crown`, t.at.x + 0.5, t.at.y + 0.5, 2.7, 1.25, 1.8, 'orchard-crown'), shown: (s) => !flickering(s) },
    ],
  }
}

const tree = fruitTree(
  { lines: [line('prince', "it's all fruits"), line('prince', 'fruits and fruits and fruits'), line('prince', "it's not important right now")] },
  { ...STATUE },
)

const HOOK_OUT = 0.3 // TUNE: from the trunk's axis out to the bark

// The hook is nailed to the bark on the side he walks up from, not floating over bare ground.
const hookOnBark = (t: Thing): Thing => ({
  ...t,
  id: 'e_harvest_hook',
  shape: undefined,
  image: undefined,
  color: '#b0b0c0',
  elevation: 1.2,
  height: 0.3,
  model: harvestHook.map((p): ModelPart => ({ ...p, position: [p.position[0], p.position[1], p.position[2] + HOOK_OUT] })),
  shown: (s) => !knifeFound(6)(s),
  lines: [
    "there's a hook up that tree, you know what you have to do.",
    "it's all for you, of course.",
    "i've been listening the whole way up here, you know, every single song, and i don't think you've noticed i'm even here",
    "you could stop now, you could rest, i'd keep listening for as long as you wanted",
  ].map((text) => line('prince', text)),
  after: (ctx) => (findKnife(6)(ctx), addLethargy(ctx, REACH_LETHARGY)),
})

const trunk = fruitTree({ lines: [] }, { ...STATUE })
const hookTree: Piece = {
  ...trunk,
  wrap: (t) => [
    ...[trunk.wrap!(t)].flat(),
    ...pair(hookOnBark(t), { color: '#b0b0c0', elevation: 0, model: steelKnife }),
  ],
}

// Song 6, yellow: ripening, harvest. Knife: risk it.
export const orchard = woodland(songRoom({
  n: 6,
  name: 'The Orchard',
  view: '3d',
  ambience: { src: '/sounds/orchard.ogg', volume: 0.5 },
  sky: NIGHT,
  ceiling: { color: NIGHT, height: 4 },
  fog: { color: NIGHT, distance: 10 },
  tiles: {
    '.': { color: '#5a4a2a', image: photo('leaf-litter'), step: footsteps('leaves') },
    '#': { color: NIGHT, solid: true },
  },
  // Night among the trunks: his light finds bark, leaves and yellow fruit; everything else is black.
  effects: { bloom: 0.4, grain: 0.3 },
  lighting: { ambient: 0.07, player: { ...FLASHLIGHT, color: '#fff0d0', intensity: 1.15, radius: 6 } },
  map: [
    '###################',
    '#.H.....F.........#',
    '#....k....B...N...#',
    '#.................#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T@.T..T..T..T..#',
    '###################',
  ],
  enter: [
    'now what, a lime orchard?',
    'you watch me stumble while you sing your songs',
    'mocking me for how much it hurts not to give in to your song',
    'creatures like you only want to sing.',
  ].map((text) => line('prince', text)),
  legend: {
    T: tree,
    H: her(6, [
      'you again,',
      "that stupid song of yours won't do anything",
      "why won't you stop?",
      "i'm here, you know, notice me, i can tell you're getting tired. you've been doing this for no one, yet you sing. i'm here, i can listen",
      "for as long as you want. i'll be the only one",
    ].map((text) => line('prince', text)), { elevation: 1.2 }),
    F: fruitTree(
      { id: 'e_face_tree', image: photo('trunk-face'), lines: [line('prince', "it's a tree with a face."), line('prince', "you've been tired for so long you start to wonder how nice it'd be just to be a tree.")] },
      { ...STATUE, model: secondStatue },
    ),
    N: twin(
      { id: 'e_bare_tree', ...bark, height: 2.2, lines: [] },
      { ...STATUE, color: '#2a2a2a', model: clearedGround },
    ),
    B: twin(
      { id: 'e_basket', color: '#8a6a3a', height: 0.4, model: harvestBasket, lines: [line('prince', 'i already had enough lime')] },
      { color: '#6a9a2a', model: calamansiPile },
    ),
    k: hookTree,
  },
  triggers: lanes,
}), '#')
