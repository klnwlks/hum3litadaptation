import type { Ctx, Level, Line, Thing } from '../engine/types'
import { forms, type Form } from '../game/forms'
import { addLethargy, cut, cutLines, inc, num, saturation, SAVE_LETHARGY, SONG_TICK_SECONDS, vulnerable } from '../game/state'
import { card, grayBox, ph, type Piece } from './room'

const NIGHT = '#0a0d1a'
// Outdoors: open night sky, taller rock walls, fog fading into the sky.
const OUTDOORS: Partial<Level> = { sky: NIGHT, ceiling: { color: NIGHT, height: 3 }, fog: { color: NIGHT, distance: 7 } }

const statue = (lines: Line[], id?: string): Piece => ({
  id,
  color: '#7a7a80',
  height: 1.1,
  lines,
  wrap: (t: Thing) => ({ ...t, after: ({ set }) => set(`statues_listened:${t.id}`, true) }),
})

// The clearing: statues ring the tree as her audience; the tree glows through the fog like a lighthouse.
export const tree = grayBox({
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
      color: '#d0a030',
      height: 4,
      glow: true,
      light: { color: '#ffd060', radius: 9, intensity: 2 },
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
  // Canopy over the middle of the clearing; you walk under it.
  things: [{ id: 'e_tree_canopy', at: { x: 8, y: 6 }, size: { x: 11, y: 11 }, elevation: 3, height: 1.6, solid: false, glow: true, color: '#b08a20', lines: [] }],
  enter: [ph('prince', 'first sight: she sings to the statues, not to him')],
})

// Specific beats from the scaffold table; the rest is the same per shape.
const BEATS: Record<number, Line[]> = {
  2: [ph('prince', 'bride flicker slot')],
  4: [ph('prince', 'violin moment'), ph('song', 'she looks back and keeps singing')],
  5: [ph('prince', 'a warm and gentle room')],
  6: [ph('prince', 'a warm and gentle room')],
  7: [ph('prince', 'a warm and gentle room; the cut proves nothing')],
}

// Songs 1-3 echo the clearing with fewer statues each time; 4 is a corridor toward her; 5-7 are a home.
const CLEARING = [
  '#################',
  '#^^^^^.^x^^^^^^^#',
  '#^^^^........^^^#',
  '#^^...........^^#',
  '#^^...........^^#',
  '#^.............^#',
  '#^..S...A...S..^#',
  '#.......B.......#',
  '#^..............#',
  '#^..............#',
  '#^...m.........^#',
  '#^.............^#',
  '#^^...........^^#',
  '#^^^.........^^^#',
  '#^^^^^..@....^^^#',
  '#^^^^^^^^^^^^^^^#',
  '#################',
]
const CORRIDOR = [
  '#########',
  '####x####',
  '####.####',
  '##.....##',
  '##..B..##',
  '##.....##',
  '##.....##',
  ...Array<string>(8).fill('####.####'),
  '###..####',
  ...Array<string>(8).fill('####.####'),
  '##...####',
  '#V...A###',
  '##...####',
  ...Array<string>(5).fill('####.####'),
  '####@####',
  '#########',
]
const HOME = [
  '#######################',
  '###########x###########',
  '#GG..######.###########',
  '#....######.###########',
  '#....######.###########',
  '#......H.........######',
  '#....#...........######',
  '#....#...........######',
  '#....#.....B.....#....#',
  '######...C...C...#....#',
  '######................#',
  '######.....m.....#....#',
  '######..........A#.D..#',
  '###########.######....#',
  '###########.######....#',
  '###########@###########',
  '#######################',
]

function songRoom(form: Form) {
  const n = form.songIndex
  const id = `r_song_0${n}`
  const done = `song_complete:${n}`
  // Lethargy rises while she sings, paused during dialogue, until the song is done.
  const tick = (ctx: Ctx) => {
    if (ctx.state.flags.room !== id || ctx.state.flags[done]) return
    addLethargy(ctx, form.lethargyPerTick)
    ctx.wait(SONG_TICK_SECONDS, tick)
  }
  const shape = n <= 3 ? 'clearing' : n === 4 ? 'corridor' : 'home'
  // One fewer statue per song in the clearing.
  const clearing = CLEARING.map((row) => (n === 1 ? row : n === 2 ? row.replace(/S(?=[^S]*$)/, '.') : row.replaceAll('S', '.')))
  return grayBox({
    id,
    view: '3d',
    ...(shape === 'clearing' && OUTDOORS),
    map: shape === 'clearing' ? clearing : shape === 'corridor' ? CORRIDOR : HOME,
    effects: (s) => ({ desaturate: 1 - saturation(s), grain: 0.25 + num(s, 'numbness') / 200 }),
    enter: [ph('song', `${form.id} motif`)],
    legend: {
      // The anchor: tree, wound or cage.
      A: { id: `e_anchor_0${n}`, color: '#5a2a2a', height: shape === 'clearing' ? 2 : 0.8, lines: [ph('prince', `the ${form.anchor}`)] },
      B: {
        id: `e_form_0${n}`,
        color: '#3a3a3a',
        image: card(form.id),
        lines: [
          ...(BEATS[n] ?? []),
          {
            ...ph('song', `${form.id} song`),
            choices: [
              vulnerable({ text: 'PLACEHOLDER: rest', lines: [ph('prince', 'he rests')], after: (ctx) => addLethargy(ctx, SAVE_LETHARGY) }),
              {
                text: 'PLACEHOLDER: cut and pour calamansi',
                lines: cutLines,
                after: (ctx) => {
                  cut(ctx)
                  inc(ctx, 'calamansi', -1)
                  ctx.set(done, true)
                },
              },
            ],
          },
        ],
        after: (ctx) => n === 2 && inc(ctx, 'bride_flickers'),
      },
      S: { color: '#7a7a80', height: 1.1, lines: [ph('statue_real', 'a petrified man, fragment')] },
      m: { id: `e_memory_0${n}`, color: '#6a5a7a', height: 0.2, lines: [ph('prince', 'a memory object')] },
      V: { id: 'e_violin', color: '#6a3a1a', height: 0.6, lines: [ph('prince', 'violin moment')] },
      H: { id: `e_hearth_0${n}`, color: '#8a4a2a', light: { color: '#ff9040', radius: 6, flicker: 0.4 }, lines: [ph('prince', 'the hearth')] },
      G: { id: `e_bed_0${n}`, color: '#5a4a5a', height: 0.5, lines: [ph('prince', 'a bed')] },
      C: { color: '#5a4030', height: 0.6, lines: [ph('prince', 'a chair')] },
      D: { id: `e_table_0${n}`, color: '#5a4030', height: 0.7, lines: [ph('prince', 'a table')] },
    },
    arrive: (ctx) => {
      ctx.set('song_index', n)
      ctx.wait(SONG_TICK_SECONDS, tick)
    },
    exitWhen: (s) => !!s.flags[done],
    exit: ({ goto }) => goto(n < 7 ? `r_song_0${n + 1}` : 'r_capture'),
  })
}

// Songs not yet reworked into their own rooms.
export const songRooms = forms.slice(1).map(songRoom)
