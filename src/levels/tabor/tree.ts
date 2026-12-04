import type { Level, Line, Thing } from '../../engine/types'
import { addLethargy, SAVE_LETHARGY } from '../../game/state'
import { goldenCanopy, goldenTreeModel } from '../props/golden-tree'
import { eldestStatue, secondStatue, suitorStatues, tendedStatues } from '../props/petrified'
import { card, grayBox, line, type Piece } from '../room'
import { exposedRoots, oldCage } from '../props/scenery'
import { woodland } from './woodland'

const NIGHT = '#0a0d1a'
// Outdoors: open night sky, taller rock walls, fog fading into the sky.
const OUTDOORS: Partial<Level> = { sky: NIGHT, ceiling: { color: NIGHT, height: 3 }, fog: { color: NIGHT, distance: 14 } }
const PERCH = { x: 13, y: 13 }

const statue = (lines: Line[], id?: string): Piece => ({
  id,
  color: '#7a7a80',
  height: 1.1,
  lines,
  wrap: (t: Thing) => {
    const { x, y } = t.at
    const model = Math.hypot(x - PERCH.x, y - PERCH.y) <= 4.25 ? tendedStatues[x < PERCH.x ? 0 : 1]
      : id === 'e_brother_eldest' ? eldestStatue : id === 'e_brother_second' ? secondStatue
        : id === 'e_statue_telltale' ? suitorStatues[0] : suitorStatues[(x * 7 + y * 5) % suitorStatues.length]
    // Models face +Z; aim each one at the center tile of the tree's 3×3 footprint.
    const yaw = Math.atan2(13 - x, 11 - y)
    return {
      ...t,
      model: model.map((part) => ({ ...part, rotation: [0, yaw, 0] })),
      after: ({ set }) => set(`statues_listened:${t.id}`, true),
    }
  },
})

// The clearing: statues ring the tree as her audience; the tree glows through the fog like a lighthouse.
export const tree = woodland(grayBox({
  id: 'r_tree',
  name: 'The Tree',
  view: '3d',
  ambience: { src: '/sounds/tree.ogg', volume: 0.6 },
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
      color: '#c9d2e0',
      model: goldenTreeModel,
      light: { color: '#dff0ff', radius: 10, intensity: 1.45 },
      lines: [line('prince', 'The silver tree. It is just as the king described.'), line('prince', 'I am very near now.')],
    },
    B: {
      id: 'e_bird',
      color: '#c0c0c0',
      image: card('e_bird'),
      elevation: 0.8,
      height: 0.6,
      lines: [line('song', '♪ a low figure, turning over itself, slow as a tide drawing out over stones ♪')],
      after: ({ goto }) => goto('r_song_01'),
    },
    S: statue([line('statue_real', '…she was… still singing… when…')]),
    E: statue([line('prince', 'My eldest brother, in stone. His hand is raised, as if to greet me.'), line('prince', 'I will see him home soon.')], 'e_brother_eldest'),
    D: statue([line('prince', 'My second brother. His face is turned to the tree.'), line('prince', 'He looks well. He looks like he is resting.')], 'e_brother_second'),
    T: statue([line('statue_real', '…never… to hurt… only… so we would not… be alone…')], 'e_statue_telltale'),
    K: { id: 'e_old_cage', color: '#5a4a2a', height: 0.7, model: oldCage, lines: [line('prince', 'Cages, rusted shut, and old nets in rags. Earlier hunters brought them.'), line('prince', 'Their cages were too small. Mine is not.')] },
    // The only save point in Piedras Platas. Saving is sleeping.
    z: {
      id: 'e_save_point',
      color: '#3a5a3a',
      height: 0.05,
      model: exposedRoots,
      lines: [
        {
          ...line('system', 'The foot of the silver tree.'),
          choices: [
            { text: 'Sleep here (save)', lines: [line('system', 'Saved. You feel heavier.')], after: (ctx) => addLethargy(ctx, SAVE_LETHARGY) },
            { text: 'Stay awake' },
          ],
        },
      ],
    },
  },
  things: [
    ...goldenCanopy,
    // Grazing light picks out the flutes and buttress roots instead of flattening the bark with glow.
    { id: 'e_tree_bark_light', at: { x: 15.3, y: 13.7 }, color: '#000000', model: [], solid: false, lines: [],
      light: { color: '#cfe6ff', radius: 7, intensity: 1.65 } },
    { id: 'e_tree_crown_fill', at: { x: 10.8, y: 8.8 }, color: '#000000', model: [], solid: false, lines: [],
      light: { color: '#e4f1ff', radius: 7.5, intensity: 1.45 } },
  ],
  enter: [line('prince', 'There she is, in the silver light. The statues stand around her, all turned toward her.'), line('prince', 'She is singing. It is a kindness, to sing to men like that.')],
}))
