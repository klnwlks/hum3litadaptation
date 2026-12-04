import type { Ctx, Level, Line, Thing } from '../../engine/types'
import { addLethargy, SAVE_LETHARGY } from '../../game/state'
import { goldenCanopy, goldenTreeModel } from '../props/golden-tree'
import { eldestStatue, secondStatue, suitorStatues, tendedStatues } from '../props/petrified'
import { grayBox, line, type Piece } from '../room'
import { exposedRoots } from '../props/scenery'
import { woodland } from './woodland'
import { morph } from '../songs/dream'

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
      // Only statues that say something count as heard.
      ...(lines.length ? { after: ({ set }: Ctx) => set(`statues_listened:${t.id}`, true) } : {}),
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
    '#^^^^.................^^^^#',
    '#^^^...S.....S.....S..^^^^#',
    '#^........S.....S.......^^#',
    '#^...S...S.......S...S.^^^#',
    '#^^......................^#',
    '#^..........YYY..........^#',
    '#....S..S...YYY...S..S...^#',
    '#^..........YYY...........#',
    '#............B............#',
    '#^...S...S...z...S...S...^#',
    '#^^......................^#',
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
      lines: [
        "that tree might be the first source of light i've seen in a while",
        'the silver gleam radiates a shine that no polish can match',
        'all you can think of are the gems in the treasury back at home',
        "once you do your task, you're definitely cutting off a branch",
      ].map((text) => line('prince', text)),
    },
    B: {
      id: 'e_bird',
      color: '#c0c0c0',
      // First sight of her: the same melting plates as the song rooms (src/levels/songs/dream.ts).
      image: morph(0),
      fps: 16,
      glow: true,
      elevation: 0.8,
      height: 1,
      lines: [
        'there it is',
        "i can't quite make out what it looks like",
        "but you know for certain that it's beautiful",
        "as the son of a king you've lived a life of luxury and color",
        "yet you can't take your eyes off the beast",
        'its feathers shine off the golden tree in a multitude of hues, you can never make out the exact sheen',
        "you're certain a thing like that has to be yours",
        "it opens its mouth and starts to sing in a language you've never heard",
      ].map((text) => line('prince', text)),
      after: ({ goto }) => goto('r_song_01'),
    },
    S: statue([]),
    E: statue([line('prince', 'my brother turned to stone'), line('prince', 'i never really liked him'), line('prince', "i guess it's mutual")], 'e_brother_eldest'),
    D: statue([line('prince', "there's my other brother"), line('prince', "i don't really know what to say"), line('prince', 'oh well')], 'e_brother_second'),
    T: statue([], 'e_statue_telltale'),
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
    {
      id: 'e_tree_bark_light', at: { x: 15.3, y: 13.7 }, color: '#000000', model: [], solid: false, lines: [],
      light: { color: '#cfe6ff', radius: 7, intensity: 1.65 }
    },
    {
      id: 'e_tree_crown_fill', at: { x: 10.8, y: 8.8 }, color: '#000000', model: [], solid: false, lines: [],
      light: { color: '#e4f1ff', radius: 7.5, intensity: 1.45 }
    },
  ],
  enter: [
    line('prince', 'you open your eyes to the piedras platas'),
    line('prince', 'its silver allure captivates your eyes as it stands among the starry sky'),
    line('prince', "there's a crowd of statues around it, by the center lies your goal"),
  ],
}))
