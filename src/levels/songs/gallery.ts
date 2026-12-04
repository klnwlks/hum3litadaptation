import type { ModelPart } from '../../engine/types'
import { inc } from '../../game/state'
import { findKnife, flickering, her, knifeFound, rest, songRoom, twin } from './dream'
import { galleryCeiling, galleryLights } from '../props/gallery-lighting'
import { galleryPaintings } from '../props/gallery-paintings'
import { portraitFragment, stoneOwl, veiledFigure } from '../props/gallery-statues'
import { looseRope, standingMirror, velvetBarrier } from '../props/room-accents'
import { FLASHLIGHT, line, photo, footsteps, type Piece } from '../room'
import { clearedGround, emptyFrame, exposedRoots, galleryBench, namelessPlaque, paletteKnife, steelKnife, yawed } from '../props/scenery'

const WALL = '#e4dccb'

const exhibit = (id: string, model: readonly ModelPart[], via: NonNullable<Piece['creep']>['via']): Piece => ({
  id,
  tile: '_',
  color: '#b3aaa0',
  model,
  height: 1.55,
  creep: { toward: 'e_her_03', via },
  lines: [line('prince', 'these statues seem drawn to her singing')],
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
  things: [
    ...galleryPaintings.map((painting) => ({ ...painting, lines: [line('prince', "i can't tell what these paintings are supposed to be")] })),
    ...galleryLights,
  ],
  enter: ["it's now a gallery", 'did you make this?', 'for what?', "nobody's looking"].map((text) => line('prince', text)),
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
    '#_____#######____M#',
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
    H: her(3, [
      line('prince', 'all this and for who?'),
      line('prince', "nobody's here, you know"),
      line('song', '♪ bright and unhurried, a color for its own sake, spilling over the frame ♪'),
      line('prince', 'fine'),
    ], {
      tile: '_',
      elevation: 0.3,
      height: 1.2,
    }),
    E: twin(
      {
        id: 'e_empty_frame', tile: '_', color: '#2a2420', elevation: 0.3, height: 1.2, model: emptyFrame,
        lines: [line('prince', 'an empty frame'), line('prince', 'a plaque to the side titles it "the songstress"'), line('prince', 'fitting')],
      },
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
        lines: ['a palette knife', 'you never took up painting', "it's dull, but you think you can make it work", 'this time, you try not to feel it'].map((text) => line('prince', text)),
        after: findKnife(3),
      },
      { color: '#b0b0c0', model: steelKnife, lines: [line('prince', 'The knife. Steel, no paint on it.')] },
    ),
    P: twin(
      { id: 'e_nameless_plaque', tile: '_', color: '#8a7a5a', height: 0.6, model: namelessPlaque, lines: [] },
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
        lines: [
          line('prince', 'you sit down on the bench for a while'),
          line('prince', "trying to make sense of what's in front of you"),
          { ...line('prince', "you don't get it, and you only get drowsier"), choices: [rest('Sit and look at the colors a while')] },
        ],
      },
      { color: '#5a3a20', model: exposedRoots, lines: [line('prince', 'Lying at the roots of the tree. The bark is cold against my back.')] },
    ),
    // A cracked mirror on the east wing's end wall, facing back into the room.
    M: { id: 'e_gallery_mirror', tile: '_', color: '#8a9aa0', height: 1.2, model: yawed(standingMirror, -Math.PI / 2), lines: [line('prince', "a mirror, it's too cracked to see myself")] },
  },
  triggers: [{ at: { x: 3, y: 13 }, enter: (ctx) => (ctx.shift({ x: 0, y: -4 }), inc(ctx, 'gallery_laps')) }],
})
