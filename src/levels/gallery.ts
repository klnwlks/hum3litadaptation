import { inc } from '../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { ph } from './room'

// Song 3, sheer splendor: her own song, expression for its own sake. Knife: an art tool seen as a weapon.
// A ring of corridor, frames every third tile. The west side repeats every 6 rows: halfway down it he is
// shifted back 6, so walking on only makes it longer and the start never comes back.
export const gallery = songRoom({
  n: 3,
  view: '3d',
  tiles: {
    '#': { color: '#cfc8b8', solid: true },
    _: { color: '#3a3438' },
    1: { color: '#c04040', solid: true },
    2: { color: '#3050c0', solid: true },
  },
  ceiling: { color: '#e8e0d0', height: 2 },
  map: [
    '1##2##1##2##1',
    '#_____Ek_H__#',
    '#___________#',
    '2__1##2##1__2',
    '#__#######__#',
    '#__#######__#',
    '1__2#####2_P1',
    '#__#######__#',
    '#__#######__#',
    '2__1#####1__2',
    '#__#######__#',
    '#__#######__#',
    '1__2#####2_R1',
    '#__#######__#',
    '#__#######__#',
    '2__1#####1__2',
    '#__#######__#',
    '#__#######__#',
    '1__2#####2__1',
    '#__##1##2#__#',
    '#2#_@_______#',
    '###B________2',
    '##1##2##1##2#',
  ],
  legend: {
    H: her(3, [ph('song', 'her own song, for its own sake: the frames show her colors; none of them show him')], {
      tile: '_',
      elevation: 0.3,
      height: 1.2,
    }),
    E: twin(
      { id: 'e_empty_frame', tile: '_', color: '#2a2420', elevation: 0.3, height: 1.2, lines: [ph('prince', 'a blank frame on the wall')] },
      { color: '#1a1410', lines: [ph('prince', "the space by the tree where she'll be put")] },
    ),
    k: twin(
      {
        id: 'e_palette_knife',
        tile: '_',
        color: '#b0a890',
        height: 0.1,
        shown: (s) => !knifeFound(3)(s),
        lines: [
          {
            ...ph('prince', 'a palette knife beside the empty frame'),
            choices: [
              { text: 'PLACEHOLDER: put it back', lines: [ph('prince', 'only a tool for paint')] },
              { text: 'PLACEHOLDER: test the edge', lines: [ph('prince', 'sharp enough')], after: findKnife(3) },
            ],
          },
        ],
      },
      { color: '#b0b0c0', lines: [ph('prince', 'the knife')] },
    ),
    P: twin(
      { id: 'e_nameless_plaque', tile: '_', color: '#8a7a5a', height: 0.6, lines: [ph('prince', 'a plaque with no name')] },
      { color: '#9a9a9a', lines: [ph('legend', 'a monument plaque from the foot of Tabor')] },
    ),
    R: twin(
      { id: 'e_velvet_rope', tile: '_', color: '#7a1a2a', height: 0.5, lines: [ph('prince', 'a velvet rope in front of a painting; he unhooks it')] },
      { color: '#8a6a3a', lines: [ph('prince', "the rope; he's handling it already")] },
      'rope',
    ),
    B: twin(
      { id: 'e_bench', tile: '_', color: '#5a4a3a', height: 0.4, lines: [{ ...ph('prince', 'a place to sit and look'), choices: [rest('PLACEHOLDER: sit')] }] },
      { color: '#5a3a20', lines: [ph('prince', "lying at the tree's roots")] },
    ),
  },
  triggers: [{ at: { x: 1, y: 13 }, size: { x: 2, y: 1 }, enter: (ctx) => (ctx.shift({ x: 0, y: -6 }), inc(ctx, 'gallery_laps')) }],
})
