import type { Level, Line, Thing } from '../engine/types'
import { addLethargy, SAVE_LETHARGY } from '../game/state'
import { card, grayBox, ph, photo, type Piece } from './room'
import { bark, foliage, woodland } from './woodland'

const NIGHT = '#0a0d1a'
// Outdoors: open night sky, taller rock walls, fog fading into the sky.
const OUTDOORS: Partial<Level> = { sky: NIGHT, ceiling: { color: NIGHT, height: 3 }, fog: { color: NIGHT, distance: 14 } }

const statue = (lines: Line[], id?: string): Piece => ({
  id,
  color: '#7a7a80',
  height: 1.1,
  lines,
  wrap: (t: Thing) => ({ ...t, after: ({ set }) => set(`statues_listened:${t.id}`, true) }),
})

const gold = { ...bark, image: photo('gold-bark'), glow: true }
const bough = (id: string, x: number, y: number, elevation: number, dx: number, dy: number, height: number): Thing => ({
  ...gold, id, at: { x: x - 0.4, y: y - 0.4 }, size: { x: 0.8, y: 0.8 },
  elevation, height, lean: { x: dx, y: dy }, solid: false, lines: [],
})

// The clearing: statues ring the tree as her audience; the tree glows through the fog like a lighthouse.
export const tree = woodland(grayBox({
  id: 'r_tree',
  view: '3d',
  ...OUTDOORS,
  map: [
    '###########################',
    '#^^^^^^^^^^.^....^^^^^^^^^#',
    '#^^^^^^^^.........^^^^^^^^#',
    '#^^^^^^^....S.S......^^^^^#',
    '#^^^^.^..S.......S....^^^^#',
    '#^^^^K...............K^^^^#',
    '#^^^...S.....S.....S..^^^^#',
    '#^........S.....S.......^^#',
    '#^...S...S.......S...S.^^^#',
    '#^^......................^#',
    '#^..........YYY..........^#',
    '#....S..S...YYY...S..S...^#',
    '#^..........YYY...........#',
    '#............B............#',
    '#^...S...S...z...S...S...^#',
    '#^^.K.................K..^#',
    '#^.^...S...........S...^^^#',
    '#^^........E...D.........^#',
    '#^^^^....S.......S.....^^^#',
    '#^^.^.................^^^^#',
    '#^^^^.................^^^^#',
    '#^^^^^^............^^^^^^^#',
    '#^^^^^^^^......T...^^^^^^^#',
    '#^^^^^^^^^.....^^.^^^^^^^^#',
    '#^^^^^^^^^^^.@.^^^^^^^^^^^#',
    '#^^^^^^^^^^^...^^^^^^^^^^^#',
    '###########################',
  ],
  legend: {
    Y: {
      id: 'e_tree',
      ...gold,
      height: 4.7,
      light: { color: '#ffe0a4', radius: 10, intensity: 1.45 },
      lines: [ph('prince', 'the golden tree')],
    },
    B: {
      id: 'e_bird',
      color: '#c0c0c0',
      image: card('e_bird'),
      elevation: 0.8,
      height: 0.6,
      lines: [ph('song', 'she sings to the statues')],
      after: ({ goto }) => goto('r_song_01'),
    },
    S: statue([ph('statue_real', 'a petrified man, fragment')]),
    E: statue([ph('prince', 'the eldest, turned to stone')], 'e_brother_eldest'),
    D: statue([ph('prince', 'the second son, turned to stone')], 'e_brother_second'),
    T: statue([ph('statue_real', 'the telltale statue')], 'e_statue_telltale'),
    K: { id: 'e_old_cage', color: '#5a4a2a', height: 0.7, lines: [ph('prince', 'rusted cages and nets of earlier hunters')] },
    // The only save point in Piedras Platas. Saving is sleeping.
    z: {
      id: 'e_save_point',
      color: '#3a5a3a',
      height: 0.05,
      lines: [
        {
          ...ph('system', 'the foot of the golden tree'),
          choices: [
            { text: 'PLACEHOLDER: sleep (save)', lines: [ph('system', 'saved')], after: (ctx) => addLethargy(ctx, SAVE_LETHARGY) },
            { text: 'PLACEHOLDER: stay awake' },
          ],
        },
      ],
    },
  },
  things: [
    bough('e_tree_bough_left', 13.3, 11.6, 2.15, -2, -0.3, 1.65),
    bough('e_tree_bough_right', 13.6, 11.3, 2.5, 1.8, -1.15, 1.3),
    bough('e_tree_bough_front', 13.45, 11.7, 2.85, -0.15, 1.1, 1.65),
    foliage('e_tree_crown_left', 11.4, 11.4, 5.6, 2.4, 3, 'gold-crown'),
    foliage('e_tree_crown_right', 15.1, 10, 5.3, 2.65, 2.9, 'gold-crown'),
    foliage('e_tree_crown_high', 13.4, 12.4, 6, 3.1, 3.3, 'gold-crown'),
  ],
  enter: [ph('prince', 'first sight: she sings to the statues, not to him')],
}))
