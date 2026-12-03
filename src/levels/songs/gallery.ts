import type { ModelPart, Tile } from '../../engine/types'
import { inc } from '../../game/state'
import { findKnife, flickering, her, knifeFound, rest, songRoom, twin } from './dream'
import { portraitFragment, stoneOwl, veiledFigure } from '../props/gallery-statues'
import { FLASHLIGHT, photo, ph, type Piece } from '../room'
import { emptyFrame, galleryBench, namelessPlaque } from '../props/scenery'

const WALL = '#e4dccb'
// A framed painting baked into one side of a wall tile; tall walls stack them salon-style.
const painting = (side: 'n' | 'e' | 's' | 'w', name: string, field: string): Tile => ({
  color: WALL,
  solid: true,
  image: photo('plaster'),
  faces: { [side]: { color: field, image: photo(`painting-${name}`) } },
})

const exhibit = (id: string, model: readonly ModelPart[]): Piece => ({
  id,
  tile: '_',
  color: '#b3aaa0',
  model,
  lines: [],
  shown: (state) => !flickering(state),
})

// Song 3, sheer splendor: her own song, expression for its own sake. Knife: an art tool seen as a weapon.
// Gallery rooms in a ring around a closed core: south hall, east wing, north hall, then the west wing, a run of
// identical rooms. Each doorway he passes there shifts him back one room, so the way only grows longer and the
// start never comes back.
export const gallery = songRoom({
  n: 3,
  name: 'The Gallery',
  view: '3d',
  tiles: {
    '#': { color: WALL, solid: true, image: photo('plaster') },
    _: { color: '#6a4a30', image: photo('parquet') },
    1: painting('s', 'red', '#d03040'),
    2: painting('n', 'blue', '#2848c8'),
    3: painting('e', 'ochre', '#e0a020'),
    4: painting('w', 'green', '#20a070'),
    5: painting('s', 'violet', '#914389'),
    6: painting('n', 'ash', '#827a85'),
    7: painting('e', 'rust', '#ac4334'),
    8: painting('w', 'cyan', '#248197'),
  },
  ceiling: { color: '#2a2824', height: 2 },
  // A closed museum at night: his light along the walls, her canvas the only thing that glows.
  lighting: { ambient: 0.06, player: FLASHLIGHT },
  fog: { distance: 7 },
  // The one room in full color: oversaturated, little grain, almost no dither.
  effects: { desaturate: -0.5, grain: 0.08, scanlines: 0.05, dither: 0.25, bloom: 0.16 },
  map: [
    '##1#51##1#51##1#5##',
    '#______Ek_H_______#',
    '3_________________4',
    '#_______F_________#',
    '#_________________#',
    '###_####262####_###',
    '7_____#######_____8',
    '3_____4#####3____P#',
    '#_____#######_____4',
    '###_#########_____8',
    '#_____#########_###',
    '3_____4######___O_#',
    '#_____#######____R4',
    '###_########3_____#',
    '#_____#######_____#',
    '3_____4########_###',
    '#_____#___________#',
    '###_###___________#',
    '#_____7____B____V_4',
    '3_____4___________#',
    '#_____#_________@_4',
    '#######___________#',
    '########62##26#26##',
  ],
  legend: {
    V: exhibit('e_veiled_figure', veiledFigure),
    O: exhibit('e_stone_owl', stoneOwl),
    F: exhibit('e_portrait_fragment', portraitFragment),
    H: her(3, [ph('song', 'her own song, for its own sake: the frames show her colors; none of them show him')], {
      tile: '_',
      elevation: 0.3,
      height: 1.2,
    }),
    E: twin(
      { id: 'e_empty_frame', tile: '_', color: '#2a2420', elevation: 0.3, height: 1.2, model: emptyFrame, lines: [ph('prince', 'a blank frame on the wall')] },
      { color: '#1a1410', model: undefined, lines: [ph('prince', "the space by the tree where she'll be put")] },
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
      { id: 'e_nameless_plaque', tile: '_', color: '#8a7a5a', height: 0.6, model: namelessPlaque, lines: [ph('prince', 'a plaque with no name')] },
      { color: '#9a9a9a', model: namelessPlaque.map((part, i) => ({ ...part, color: ['#58554f', '#706d65', '#9a9790', '#78756e'][i] })), lines: [ph('legend', 'a monument plaque from the foot of Tabor')] },
    ),
    R: twin(
      { id: 'e_velvet_rope', tile: '_', color: '#7a1a2a', height: 0.5, lines: [ph('prince', 'a velvet rope in front of a painting; he unhooks it')] },
      { color: '#8a6a3a', lines: [ph('prince', "the rope; he's handling it already")] },
      'rope',
    ),
    B: twin(
      {
        id: 'e_bench', tile: '_', color: '#5a4a3a', height: 0.4, model: galleryBench,
        lines: [{ ...ph('prince', 'a place to sit and look'), choices: [rest('PLACEHOLDER: sit')] }],
      },
      { color: '#5a3a20', model: undefined, lines: [ph('prince', "lying at the tree's roots")] },
    ),
  },
  triggers: [{ at: { x: 3, y: 13 }, enter: (ctx) => (ctx.shift({ x: 0, y: -4 }), inc(ctx, 'gallery_laps')) }],
})
