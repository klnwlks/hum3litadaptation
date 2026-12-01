import type { Tile } from '../engine/types'
import { inc } from '../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { ph, tex } from './room'

const WALL = '#e4dccb'
// A framed color field, hung on one side of a wall tile; tall walls hang them salon-style, one above another.
const painting = (side: 'n' | 'e' | 's' | 'w', field: string): Tile => ({
  color: WALL,
  solid: true,
  faces: { [side]: { color: field, image: tex(`<rect width="16" height="16" fill="${WALL}"/><rect x="2" y="3" width="12" height="10" fill="#b08a30"/><rect x="3" y="4" width="10" height="8" fill="${field}"/>`) } },
})

// Song 3, sheer splendor: her own song, expression for its own sake. Knife: an art tool seen as a weapon.
// Gallery rooms in a ring around a closed core: south hall, east wing, north hall, then the west wing, a run of
// identical rooms. Each doorway he passes there shifts him back one room, so the way only grows longer and the
// start never comes back.
export const gallery = songRoom({
  n: 3,
  view: '3d',
  tiles: {
    '#': { color: WALL, solid: true },
    _: { color: '#6a4a30', image: tex('<rect width="16" height="16" fill="#6a4a30"/><rect width="8" height="4" fill="#7a5638"/><rect x="8" y="4" width="8" height="4" fill="#7a5638"/><rect y="8" width="8" height="4" fill="#7a5638"/><rect x="8" y="12" width="8" height="4" fill="#7a5638"/>') },
    1: painting('s', '#d03040'),
    2: painting('n', '#2848c8'),
    3: painting('e', '#e0a020'),
    4: painting('w', '#20a070'),
  },
  ceiling: { color: '#d8d0c0', height: 2 },
  lighting: { ambient: 0.35, ambientColor: '#fff4e0' },
  fog: { distance: 7 },
  // The one room in full color: oversaturated, little grain, almost no dither.
  effects: { desaturate: -0.5, grain: 0.08, scanlines: 0.05, dither: 0.25, bloom: 0.5 },
  map: [
    '##1##1##1##1##1####',
    '#______Ek_H_______#',
    '3_________________4',
    '#_________________#',
    '#_________________#',
    '###_####2#2####_###',
    '#_____#######_____#',
    '3_____4#####3____P#',
    '#_____#######_____4',
    '###_#########_____#',
    '#_____#########_###',
    '3_____4######_____#',
    '#_____#######____R4',
    '###_########3_____#',
    '#_____#######_____#',
    '3_____4########_###',
    '#_____#___________#',
    '###_###___________#',
    '#_____#____B______4',
    '3_____4___________#',
    '#_____#_________@_4',
    '#######___________#',
    '#########2##2##2###',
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
  triggers: [{ at: { x: 3, y: 13 }, enter: (ctx) => (ctx.shift({ x: 0, y: -4 }), inc(ctx, 'gallery_laps')) }],
})
