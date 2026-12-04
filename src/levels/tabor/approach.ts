import { pickup } from '../../engine/helpers'
import { EQUIPMENT } from '../../items'
import { cardRoom, grayBox } from '../room'
import { camp, firepit } from '../props/tabor-camps'
import { emptyMemorialPlinth, staffMemorial, sunMemorial } from '../props/tabor-memorials'
import { birdwing, bones, butterfly, colasisi, deer, droppedSatchel, feather, hornbill, log, lookoutLedge, mountainWhiteEye, mushrooms, pig, rock, traceFlowers, trailMarker, trailRockfall, trailSnag, wildflowers, witheredWreath } from '../props/scenery'
import { treeFern, withFauna } from './wildlife'
import { bark, woodland } from './woodland'

const SKY = '#0a0d1a'
// The climb's music carries on unbroken through all three rooms (scripts/music/compose.py).
const MUSIC = { src: '/music/tabor.ogg', volume: 0.4 } // TUNE: volume

export const title = {
  ...cardRoom('r_title', 's01_title', [
    { image: '/opening/opening-1.png', full: true },
    { image: '/opening/opening-2.png', full: true },
    { image: '/opening/opening-3.png', full: true },
  ], (ctx) => {
    for (const item of EQUIPMENT) ctx.give(item)
    ctx.goto('r_foot')
  }), music: MUSIC
}

const puzzle = { color: '#4a4a4a', lines: [] }

// A monument facing the path; model alternates by tile parity, yaw faces the avenue's centre.
const statue = (id: string, lines: string[]) => ({
  id, color: '#a6a297', height: 1.4,
  lines,
  wrap: <T extends { at: { x: number; y: number } }>(thing: T) => {
    const { x, y } = thing.at
    const model = (x + y) % 2 ? staffMemorial : sunMemorial
    const yaw = x < 13 ? Math.PI / 2 : -Math.PI / 2
    return { ...thing, model: model.map((part) => ({ ...part, rotation: [0, yaw, 0] })) }
  },
})

// An avenue of the legend: monuments face the path in pairs; above them, an empty plinth where the next pair would stand.
export const foot = withFauna(woodland(grayBox({
  id: 'r_foot',
  music: MUSIC,
  ambience: { src: '/sounds/tabor-foot.ogg', volume: 0.5 },
  name: 'Foot of Mount Tabor',
  view: 'top',
  sky: SKY,
  map: [
    '############################',
    '#^^^^^^^^^^^^xx^.^^^^^^^^^^#',
    '#^^^^^^^^^^..::...^^^^^^^^^#',
    '#^^^^^^^^^...::....^^^^^^^^#',
    '#^^^^^^^^....::....^^^^^^^^#',
    '#^^^^^^^^....::.....^^^^^^^#',
    '#^^^^^^^.....::......^^^^^^#',
    '#^^^^^^^.....::......^^^^^^#',
    '#^^^^^^^.....::.....^^^^^^^#',
    '#^^^^^^..CC..::......^^^^^^#',
    '#^^^^^...CC..::.......^^^^^#',
    '#^^^^^.....o.::.......^^^^^#',
    '#^^..........::.......^^^^^#',
    '#^^..........::..........^^#',
    '#^^^^^....Q..::..........^^#',
    '#^^.^^^......::...........^#',
    '#^..^^^......::...........^#',
    '#^...........::.k..........#',
    '#^...........::............#',
    '#^........M..::..N.........#',
    '#^^^.........::...........^#',
    '#^^..........::...........^#',
    '#^^^.........::..........^^#',
    '#^^^...v.....::......^..^^^#',
    '#^^^^^.......::.....^^^.^^^#',
    '#^^^^........::......^..^^^#',
    '#^^^^^...v...::...v...^^^^^#',
    '#^^^^^^^^....::.gc....^^^^^#',
    '#^^^^^^^^....:@......^^^^^^#',
    '############################',
  ],
  legend: {
    C: { id: 'e_camp_foothills', ...camp(true), lines: ['this camp seems... recently set up.', 'the bedding is still warm, someone just left before you got here', 'you wonder if you can catch up to them'] },
    o: {
      id: 'e_firepit_foothills', ...firepit,
      lines: [
        'a rotten stench hits your nose as you approach the campfire',
        'by the side of it, the defiled corpse of what you think is a bird lies flat, infested with maggots',
        'how crass, poachers just come and go here taking whatever they think is theirs',
        'you leave before the smell makes you sick',
      ],
    },
    M: statue('e_statue_1', ['those seem to be princes from another region']),
    N: statue('e_statue_2', ['you recognize the name written on the plaque below', "you think of a stupid remark, why'd they make a stone statue of a man turned to stone, but you keep it to yourself"]),
    Q: {
      id: 'e_plinth_empty', color: '#696960', height: 0.42,
      lines: ['an empty plinth', "you wonder if it's for some poor soul, one of your brothers, or you", 'you decide not to dwell on it further'],
      model: emptyMemorialPlinth.map((part) => ({ ...part, rotation: [0, Math.PI / 2, 0] })),
    },
    k: { id: 'e_wreath', color: '#4a5a2a', height: 0.1, model: witheredWreath, lines: ['this wreath has been dried out for a long time', 'you suppose they made the foot of this mountain into a memorial, funny.'] },
    g: { id: 'e_marker', color: '#6a5a40', height: 0.6, model: trailMarker, lines: ['"MOUNT TABOR"', 'how nice of them to make it look like a nature park'] },
    c: colasisi,
    v: treeFern,
  },
  enter: ["it's been months of walking", "now i'm at the foot of mount tabor", "there's so much wildlife at the foot, but it feels so artificial"],
  exit: ({ goto }) => goto('r_ascent_a'),
})), [
  { piece: deer, weight: 2, size: [1.2, 1.2], group: 2 },
  { piece: pig, weight: 2, size: [1, 1], group: 3 },
  { piece: hornbill, weight: 2 },
  { piece: butterfly, weight: 3, size: [0.45, 0.45], group: 5 },
  { piece: birdwing, weight: 2 },
  { piece: colasisi, weight: 2 },
  { piece: mountainWhiteEye, weight: 2 },
  { piece: mushrooms, weight: 2, size: [0.5, 0.5], group: 4 },
  { piece: wildflowers, weight: 3, size: [0.7, 0.7], group: 4 },
  { piece: log, weight: 2, size: [1.6, 0.7] },
  { piece: rock, weight: 2, size: [0.9, 0.9] },
], 0.06)

// Easy switchbacks; her traces wait off the path for whoever wanders.
export const ascentA = withFauna(woodland(grayBox({
  id: 'r_ascent_a',
  music: MUSIC,
  ambience: { src: '/sounds/tabor-ascent-a.ogg', volume: 0.5 },
  name: 'Mount Tabor, Lower Slope',
  view: 'top',
  sky: SKY,
  map: [
    '##########################',
    '#^^^^^^^....xx.^^^^^^^^^^#',
    '#^^^^......:::.^^^^^^^^^^#',
    '#^^^.....::::..^^^^^^^^^^#',
    '#^^....::::....^^^^^^^^^^#',
    '#^^...:::....^^^^^^^^^^^^#',
    '#^^...:.....^^^^^^^^^...^#',
    '#^^^..:..^^^^^^^^^^^.....#',
    '#^^^..:....^^^^^^^^^...P.#',
    '#^^^..:......^^^^^^^.....#',
    '#^^^..::::........^^^...^#',
    '#^^^...::::::..........^^#',
    '#^^^^.....:::::::......^^#',
    '#^^^^^........::::::...^^#',
    '#^^^^^^^^^.......::....^^#',
    '#^^^^^^^^^^^^..........^^#',
    '#^^^^^^^^^^^^^^^.b..:...^#',
    '#^^^^^^^^^^^^^^^^~~~s~~~^#',
    '#^^^^^^^^^^^^^^^^...:...^#',
    '#^^^^^^^^^^^^^^.....:..^^#',
    '#^^^^^^^^^..........:..^^#',
    '#^^^^...........:::::..^^#',
    '#^^........:::::::::...^^#',
    '#^....:::::::::........^^#',
    '#^L..:::::...........^^^^#',
    '#^...:..........^^^^^^.^^#',
    '#^^..:...^^^^^^^^^^^^...^#',
    '#^...:...^^^^^^^^^^^..f..#',
    '#^...:.....^^^^^^^^^....^#',
    '#^...:..........^^^^...^^#',
    '#^...:::::............^^^#',
    '#^^...::::::::d.......^^^#',
    '#^^........::::::::....^^#',
    '#^^^^...........:::::..^^#',
    '#^^^^.CC.........v..:..^^#',
    '#^^^^.CC....^^^^....:..^^#',
    '#^^^^.......^^^^^...:.b.^#',
    '#^^^^^.....^^^^^^...@...^#',
    '#^^^^^^^^.^^^^^^^^..:..^^#',
    '##########################',
  ],
  legend: {
    C: { id: 'e_camp_eldest', ...camp(false), lines: ["there's another tent set up", 'you ponder for a bit if you want to rest up first', 'sleep should be the last thing on your mind right now'] },
    d: {
      id: 'e_dropped_eldest', color: '#7a6a4a', height: 0.15, model: droppedSatchel,
      lines: [
        "your eldest brother's satchel",
        "guess that settles it, he's gone",
        'you pry it open only to find moldy rations',
        "you'd bring it with you, but you don't have a use for it",
        'i hate being wasteful',
      ],
    },
    f: { id: 'e_trace_flowers', color: '#9a5a8a', height: 0.3, model: traceFlowers, lines: [] },
    s: { id: 'e_trace_stream', color: '#24405a', model: [], tile: '~', lines: [] },
    P: { id: 'e_puzzle_a', ...puzzle, height: 0.4, model: trailSnag },
    L: { id: 'e_lookout', color: '#3a3a34', height: 0.4, model: lookoutLedge, lines: [] },
    b: birdwing,
    v: treeFern,
  },
  enter: ['this is easy, too easy', 'you pass by the mountain without a hitch', "it doesn't make sense for you to get so high up in such a short time", 'you wonder if your mind is playing tricks on you already'],
  exit: ({ goto }) => goto('r_ascent_b'),
})), [
  { piece: butterfly, weight: 2, size: [0.45, 0.45], group: 3 },
  { piece: birdwing, weight: 1 },
  { piece: mountainWhiteEye, weight: 1 },
  { piece: mushrooms, weight: 2, size: [0.5, 0.5], group: 3 },
  { piece: log, weight: 2, size: [1.6, 0.7] },
  { piece: rock, weight: 2, size: [0.9, 0.9] },
], 0.04)

// The path narrows toward the top; the second son got further than the eldest.
export const ascentB = withFauna(woodland(grayBox({
  id: 'r_ascent_b',
  music: MUSIC,
  ambience: { src: '/sounds/tabor-ascent-b.ogg', volume: 0.5 },
  name: 'Mount Tabor, Upper Slope',
  view: 'top',
  sky: SKY,
  map: [
    '######################',
    '#^^^^^^^^^^x^^^^^^^^^#',
    '#^^^^^^^^^.:.^^^^^^^^#',
    '#^^^^^^^^^.:.^^^^^^^^#',
    '#^^^^^^^^^.::.^^^^^^^#',
    '#^^^^^^^^^.::.^^^^^^^#',
    '#^^^^^^^^^^::.^^^^^^^#',
    '#^^^^^^^^^^.:.^^^^^^^#',
    '#^^^^^^^^^..:......^^#',
    '#^^^^^^^^^.::........#',
    '#^^^^^^^^..::.^......#',
    '#^^^^^^^^.::.........#',
    '#^^^^^^^..::.^^.....^#',
    '#^^^^^^^.::..^^^^^^^^#',
    '#^^^^^^..::.^^^^^^^^^#',
    '#^^^.^^..:...^^^^^^^^#',
    '#^.......::..^^^^^^^^#',
    '#..^...^..f:..^^^^^^^#',
    '#.........::..^^^^^^^#',
    '#^.........::..^^^^^^#',
    '#^...^.^^v.::...^^^^^#',
    '#^^^.^^^^^..::..^^^^^#',
    '#^^^^^^^^...::..^^^^^#',
    '#^^^^^^^....::..^^^^^#',
    '#^^^^^^^...::...^^^^^#',
    '#^^^^^W...::...^^^^^^#',
    '#^^^^^...::....^^^^^^#',
    '#^^^^...::....^^^^^^^#',
    '#^^^....::...^^^^^^^^#',
    '#^^.....:....^^^^^^^^#',
    '#^.P..........^^^^^^^#',
    '#^^.......:...^^^^^^^#',
    '#^^^.^..v.:....^^^^^^#',
    '#^^^^^^...::...^^^^^^#',
    '#^^^^^^....@...^^^^^^#',
    '######################',
  ],
  legend: {
    W: { id: 'e_carved_tree', ...bark, height: 2.8, lines: [] },
    f: {
      color: '#a0a0a0',
      height: 0.1,
      model: feather,
      lines: ["there's a feather", 'was the thing running away from something?', 'so the thing can be scared, huh', 'killed, even', 'you bring it along with you'],
      wrap: (t) => pickup({ ...t, id: 'e_trace_feather', item: 'i_feather' }),
    },
    P: { id: 'e_puzzle_b', ...puzzle, height: 0.6, model: trailRockfall },
    v: treeFern,
  },
  enter: ["it's quiet up here", 'there are no more animals', 'you press on, onwards to bring pride to your kingdom', 'you are a good son, right?'],
  exit: ({ goto }) => goto('r_tree'),
})), [
  { piece: bones, weight: 2, size: [0.9, 0.9] },
  { piece: log, weight: 2, size: [1.6, 0.7] },
  { piece: rock, weight: 3, size: [1, 1] },
], 0.03)
