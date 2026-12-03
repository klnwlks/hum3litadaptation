import type { Trigger } from '../../engine/types'
import { addLethargy, cut, num } from '../../game/state'
import { findKnife, flickering, her, knifeFound, pair, songRoom, twin, type Real } from './dream'
import { FLASHLIGHT, photo, ph, tex, type Piece } from '../room'
import { harvestBasket } from '../props/scenery'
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
      ...pair(t, real),
      { ...foliage(`${t.id}:crown`, t.at.x + 0.5, t.at.y + 0.5, 2.7, 1.25, 1.8, 'orchard-crown'), shown: (s) => !flickering(s) },
    ],
  }
}

const tree = fruitTree(
  { lines: [ph('prince', 'a calamansi tree, every fruit ripe; the trunk looks like a man')] },
  { ...STATUE, lines: [ph('statue_real', 'a statue')] },
)

// Song 6, yellow: ripening, harvest. Knife: risk it.
export const orchard = woodland(songRoom({
  n: 6,
  name: 'The Orchard',
  view: '3d',
  sky: NIGHT,
  ceiling: { color: NIGHT, height: 4 },
  fog: { color: NIGHT, distance: 10 },
  tiles: {
    '.': { color: '#5a4a2a', image: photo('leaf-litter') },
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
    '#..T..T..T..T.fT..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.......f.........#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#.fT..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T..T..T..T..T..#',
    '#.................#',
    '#..T@.T..T..T..T..#',
    '###################',
  ],
  legend: {
    T: tree,
    H: her(6, [ph('song', 'ripeness, harvest: the yellow is her color before it is his tool')], { elevation: 1.2 }),
    F: fruitTree(
      { id: 'e_face_tree', image: photo('trunk-face'), lines: [ph('prince', 'a face in the bark')] },
      { ...STATUE, lines: [ph('prince', 'his brother')] },
    ),
    N: twin(
      { id: 'e_bare_tree', ...bark, height: 2.2, lines: [ph('prince', 'a bare tree: no fruit, no face')] },
      { ...STATUE, color: '#2a2a2a', lines: [ph('prince', "the place where he'll stand")] },
    ),
    B: twin(
      { id: 'e_basket', color: '#8a6a3a', height: 0.4, model: harvestBasket, lines: [ph('prince', 'a harvest basket')] },
      { color: '#6a9a2a', model: undefined, lines: (s) => [ph('prince', `the calamansi: ${num(s, 'calamansi')} left`)] },
    ),
    f: twin(
      {
        id: 'e_fruit',
        color: '#e0c020',
        image: tex('<rect x="3" y="2" width="1" height="4" fill="#4a5a20"/><rect x="2" y="6" width="3" height="3" fill="#e8c020"/><rect x="11" y="1" width="1" height="5" fill="#4a5a20"/><rect x="10" y="6" width="3" height="3" fill="#d0b818"/><rect x="7" y="4" width="1" height="6" fill="#4a5a20"/><rect x="6" y="10" width="3" height="3" fill="#f0d030"/>'),
        height: 0.5,
        elevation: 0.6,
        lines: [ph('prince', 'ripe calamansi; he picks one')],
        after: cut,
      },
      { color: '#8a1a1a', image: undefined, lines: [ph('prince', 'a cut waiting to happen')] },
    ),
    k: twin(
      {
        id: 'e_harvest_hook',
        color: '#b0b0c0',
        elevation: 1.4,
        height: 0.3,
        shown: (s) => !knifeFound(6)(s),
        lines: [
          {
            ...ph('prince', 'a harvesting hook on a high branch'),
            choices: [
              {
                text: 'PLACEHOLDER: stand under the branch and reach',
                lines: [ph('prince', 'he stands still under the trees a long time')],
                after: (ctx) => (findKnife(6)(ctx), addLethargy(ctx, REACH_LETHARGY)),
              },
              { text: 'PLACEHOLDER: leave it' },
            ],
          },
        ],
      },
      { color: '#b0b0c0', lines: [ph('prince', 'the knife')] },
    ),
  },
  triggers: lanes,
}), '#')
