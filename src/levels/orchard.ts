import type { Trigger } from '../engine/types'
import { addLethargy, cut, num } from '../game/state'
import { findKnife, her, knifeFound, songRoom, twin } from './dream'
import { ph } from './room'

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

// Look closely and the trunks are men: he harvests his pain from the princes before him.
const tree = twin(
  { color: '#6a5a3a', height: 1.6, lines: [ph('prince', 'a calamansi tree, every fruit ripe; the trunk looks like a man')] },
  { color: '#7a7a80', height: 1.1, lines: [ph('statue_real', 'a statue')] },
)

// Song 6, yellow: ripening, harvest. Knife: risk it.
export const orchard = songRoom({
  n: 6,
  view: '3d',
  sky: GOLD,
  ceiling: { color: GOLD, height: 3 },
  fog: { color: GOLD, distance: 7 },
  tiles: { '.': { color: '#5a4a2a' } },
  map: [
    '###################',
    '#.H....FF.........#',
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
      { id: 'e_face_tree', color: '#6a5a3a', height: 1.8, lines: [ph('prince', 'a face in the bark')] },
      { color: '#7a7a80', lines: [ph('prince', 'his brother')] },
    ),
    N: twin(
      { id: 'e_bare_tree', color: '#4a3a2a', height: 1.6, lines: [ph('prince', 'a bare tree: no fruit, no face')] },
      { color: '#2a2a2a', lines: [ph('prince', "the place where he'll stand")] },
    ),
    B: twin(
      { id: 'e_basket', color: '#8a6a3a', height: 0.4, lines: [ph('prince', 'a harvest basket')] },
      { color: '#6a9a2a', lines: (s) => [ph('prince', `the calamansi: ${num(s, 'calamansi')} left`)] },
    ),
    f: twin(
      { id: 'e_fruit', color: '#e0c020', height: 0.2, elevation: 0.8, lines: [ph('prince', 'ripe calamansi; he picks one')], after: cut },
      { color: '#8a1a1a', lines: [ph('prince', 'a cut waiting to happen')] },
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
