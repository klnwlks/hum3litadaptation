import type { Trigger } from '../engine/types'
import { addLethargy, cut, num } from '../game/state'
import { findKnife, her, knifeFound, songRoom, twin } from './dream'
import { ph, tex } from './room'

const GOLD = '#a07830'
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

// Tree sprites: a canopy hung with fruit over a trunk; `face` puts a man in the bark.
const treeImage = (fruit: boolean, face: string) =>
  tex(
    `${fruit ? '<rect x="2" y="1" width="16" height="14" fill="#4a5a20"/><rect x="5" y="4" width="2" height="2" fill="#f0c820"/><rect x="12" y="3" width="2" height="2" fill="#f0c820"/><rect x="9" y="9" width="2" height="2" fill="#f0c820"/><rect x="4" y="11" width="2" height="2" fill="#f0c820"/><rect x="14" y="10" width="2" height="2" fill="#f0c820"/>' : '<rect x="9" y="4" width="2" height="12" fill="#4a3a2a"/><rect x="4" y="6" width="5" height="1" fill="#4a3a2a"/><rect x="11" y="8" width="5" height="1" fill="#4a3a2a"/>'}<rect x="7" y="15" width="6" height="17" fill="#5a4a2a"/><rect x="8" y="19" width="1" height="1" fill="${face}"/><rect x="11" y="19" width="1" height="1" fill="${face}"/><rect x="9" y="23" width="2" height="1" fill="${face}"/>`,
    20,
    32,
  )
const STATUE = { color: '#7a7a80', image: undefined }

// Look closely and the trunks are men: he harvests his pain from the princes before him.
const tree = twin(
  { color: '#6a5a3a', image: treeImage(true, '#54442a'), height: 1.6, lines: [ph('prince', 'a calamansi tree, every fruit ripe; the trunk looks like a man')] },
  { ...STATUE, height: 1.1, lines: [ph('statue_real', 'a statue')] },
)

// Song 6, yellow: ripening, harvest. Knife: risk it.
export const orchard = songRoom({
  n: 6,
  view: '3d',
  sky: GOLD,
  ceiling: { color: GOLD, height: 3 },
  fog: { color: GOLD, distance: 7 },
  tiles: {
    '.': { color: '#5a4a2a', image: tex('<rect width="16" height="16" fill="#5a4a2a"/><rect x="3" y="4" width="2" height="1" fill="#c0a030"/><rect x="11" y="10" width="2" height="1" fill="#8a6a20"/><rect x="7" y="13" width="1" height="1" fill="#3a2a18"/>') },
    '#': { color: '#3a4a18', solid: true, image: tex('<rect width="16" height="16" fill="#3a4a18"/><rect x="2" y="3" width="4" height="3" fill="#4a5a20"/><rect x="9" y="9" width="5" height="4" fill="#4a5a20"/><rect x="12" y="2" width="2" height="2" fill="#f0c820"/>') },
  },
  // Golden hour in a heat haze: everything left of color goes yellow.
  effects: { wobble: 0.2, bloom: 0.7, tint: { color: '#ffc040', amount: 0.25 } },
  map: [
    '###################',
    '#.H.....F.........#',
    '#....k....B...N...#',
    '#.................#',
    '#..U..U..U..U..U..#',
    '#..T..T..T..T..T..#',
    '#..U..U..U..U..U..#',
    '#..T..T..T..T..T..#',
    '#..U..U..U..U..U..#',
    '#..T..T..T..T.fT..#',
    '#..U..U..U..U..U..#',
    '#..T..T..T..T..T..#',
    '#..U..U.fU..U..U..#',
    '#..T..T..T..T..T..#',
    '#..U..U..U..U..U..#',
    '#.fT..T..T..T..T..#',
    '#..U..U..U..U..U..#',
    '#..T..T..T..T..T..#',
    '#..U..U..U..U..U..#',
    '#..T..T..T..T..T..#',
    '#..U..U..U..U..U..#',
    '#..T@.T..T..T..T..#',
    '###################',
  ],
  legend: {
    // Two letters so trees in a column stay separate.
    T: tree,
    U: tree,
    H: her(6, [ph('song', 'ripeness, harvest: the yellow is her color before it is his tool')], { elevation: 1.2 }),
    F: twin(
      { id: 'e_face_tree', color: '#6a5a3a', image: treeImage(true, '#1a1008'), height: 1.8, lines: [ph('prince', 'a face in the bark')] },
      { ...STATUE, lines: [ph('prince', 'his brother')] },
    ),
    N: twin(
      { id: 'e_bare_tree', color: '#4a3a2a', image: treeImage(false, '#5a4a2a'), height: 1.6, lines: [ph('prince', 'a bare tree: no fruit, no face')] },
      { color: '#2a2a2a', image: undefined, lines: [ph('prince', "the place where he'll stand")] },
    ),
    B: twin(
      { id: 'e_basket', color: '#8a6a3a', height: 0.4, lines: [ph('prince', 'a harvest basket')] },
      { color: '#6a9a2a', lines: (s) => [ph('prince', `the calamansi: ${num(s, 'calamansi')} left`)] },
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
})
