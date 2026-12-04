import type { ModelPart } from '../../engine/types'
import { inc } from '../../game/state'
import { findKnife, flickering, her, knifeFound, rest, songRoom, twin } from './dream'
import { galleryCeiling, galleryLights } from '../props/gallery-lighting'
import { galleryPaintings } from '../props/gallery-paintings'
import { portraitFragment, stoneOwl, veiledFigure } from '../props/gallery-statues'
import { looseRope, velvetBarrier } from '../props/room-accents'
import { FLASHLIGHT, line, photo, footsteps, type Piece } from '../room'
import { clearedGround, emptyFrame, exposedRoots, galleryBench, namelessPlaque, paletteKnife, steelKnife } from '../props/scenery'

const WALL = '#e4dccb'

const exhibit = (id: string, model: readonly ModelPart[], via: NonNullable<Piece['creep']>['via']): Piece => ({
  id,
  tile: '_',
  color: '#b3aaa0',
  model,
  height: 1.55,
  creep: { toward: 'e_her_03', via },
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
  ambience: { src: '/sounds/gallery.ogg', volume: 0.6 },
  tiles: {
    '#': { color: WALL, solid: true, image: photo('plaster') },
    _: { color: '#6a4a30', image: photo('parquet'), step: footsteps('wood') },
  },
  things: [...galleryPaintings, ...galleryLights],
  ceiling: galleryCeiling,
  lighting: { ambient: 0.1, player: FLASHLIGHT },
  fog: { distance: 7 },
  // The one room in full color: oversaturated, little grain, almost no dither.
  effects: { desaturate: -0.5, grain: 0.08, scanlines: 0.05, dither: 0.25, bloom: 0.16 },
  map: [
    '###################',
    '#______Ek_H_______#',
    '#_________________#',
    '#_______F_________#',
    '#_________________#',
    '###_###########_###',
    '#_____#######_____#',
    '#_____#######____P#',
    '#_____#######_____#',
    '###_#########_____#',
    '#_____#########_###',
    '#_____#######___O_#',
    '#_____#######____R#',
    '###_#########_____#',
    '#_____#######_____#',
    '#_____#########_###',
    '#_____#___________#',
    '###_###___________#',
    '#_____#____B____V_#',
    '#_____#___________#',
    '#_____#_________@_#',
    '#######___________#',
    '###################',
  ],
  legend: {
    // The two eastern exhibits follow the same doorways, then peel off into separate spots near her.
    V: exhibit('e_veiled_figure', veiledFigure, [{ x: 15, y: 18 }, { x: 15, y: 4 }, { x: 13, y: 4 }, { x: 13, y: 3 }]),
    O: exhibit('e_stone_owl', stoneOwl, [{ x: 15, y: 11 }, { x: 15, y: 2 }, { x: 12, y: 2 }]),
    F: exhibit('e_portrait_fragment', portraitFragment, [{ x: 9, y: 2 }]),
    H: her(3, [line('song', '♪ bright and unhurried, a color for its own sake, spilling over the frame ♪'), line('song', '♪ every painting holds her; none holds the one who walks past ♪')], {
      tile: '_',
      elevation: 0.3,
      height: 1.2,
    }),
    E: twin(
      { id: 'e_empty_frame', tile: '_', color: '#2a2420', elevation: 0.3, height: 1.2, model: emptyFrame, lines: [line('prince', 'A frame with nothing in it yet. Someone is saving the wall.')] },
      { color: '#1a1410', elevation: 0, model: clearedGround, lines: [line('prince', 'Bare ground by the tree. The place is cleared. It is where she will be put.')] },
    ),
    k: twin(
      {
        id: 'e_palette_knife',
        tile: '_',
        color: '#b0a890',
        height: 0.1,
        model: paletteKnife,
        shown: (s) => !knifeFound(3)(s),
        lines: [
          {
            ...line('prince', 'A palette knife lies beside the empty frame.'),
            choices: [
              { text: 'Leave it where the painter left it', lines: [line('prince', 'Only a tool for paint. I set it down again.')] },
              { text: 'Try the edge against a thumb', lines: [line('prince', 'Sharp enough. A painter would not mind. I will carry it.')], after: findKnife(3) },
            ],
          },
        ],
      },
      { color: '#b0b0c0', model: steelKnife, lines: [line('prince', 'The knife. Steel, no paint on it.')] },
    ),
    P: twin(
      { id: 'e_nameless_plaque', tile: '_', color: '#8a7a5a', height: 0.6, model: namelessPlaque, lines: [line('prince', 'A plaque with no name. The artist was modest.')] },
      { color: '#9a9a9a', model: namelessPlaque.map((part, i) => ({ ...part, color: ['#58554f', '#706d65', '#9a9790', '#78756e'][i] })), lines: [line('legend', 'A PRINCE OF THE EASTERN COURT. HE CLIMBED THE MOUNTAIN.'), line('legend', 'HE RETURNED WITH THE BIRD. THE KINGDOM WAS MADE WELL.')] },
    ),
    R: twin(
      { id: 'e_velvet_rope', tile: '_', color: '#7a1a2a', height: 0.5, model: velvetBarrier, lines: [line('prince', 'A velvet rope before a painting. I unhook it to see closer.')] },
      { color: '#8a6a3a', model: looseRope, lines: [line('prince', 'Rope, coarse, not velvet. It is already in my hands. I have been coiling it.')] },
      'rope',
    ),
    B: twin(
      {
        id: 'e_bench', tile: '_', color: '#5a4a3a', height: 0.4, model: galleryBench,
        lines: [{ ...line('prince', 'A bench, facing the paintings. A good place to sit and look.'), choices: [rest('Sit and look at the colors a while')] }],
      },
      { color: '#5a3a20', model: exposedRoots, lines: [line('prince', 'Lying at the roots of the tree. The bark is cold against my back.')] },
    ),
  },
  triggers: [{ at: { x: 3, y: 13 }, enter: (ctx) => (ctx.shift({ x: 0, y: -4 }), inc(ctx, 'gallery_laps')) }],
})
