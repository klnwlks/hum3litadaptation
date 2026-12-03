import { pickup } from '../../engine/helpers'
import { EQUIPMENT } from '../../items'
import { cardRoom, grayBox, line } from '../room'
import { camp, firepit } from '../props/tabor-camps'
import { emptyMemorialPlinth, staffMemorial, sunMemorial } from '../props/tabor-memorials'
import { birdwing, bones, butterfly, colasisi, deer, droppedSatchel, feather, hornbill, log, lookoutLedge, mountainWhiteEye, mushrooms, pig, rock, traceFlowers, trailMarker, trailRockfall, trailSnag, wildflowers, witheredWreath } from '../props/scenery'
import { treeFern, withFauna } from './wildlife'
import { bark, woodland } from './woodland'

const SKY = '#0a0d1a'
// The climb's music carries on unbroken through all three rooms (scripts/music/compose.py).
const MUSIC = { src: '/music/tabor.ogg', volume: 0.4 } // TUNE: volume

export const title = { ...cardRoom('r_title', 's01_title', [
  { image: '/opening/opening-1.png', full: true },
  { image: '/opening/opening-2.png', full: true },
  { image: '/opening/opening-3.png', full: true },
], (ctx) => {
  for (const item of EQUIPMENT) ctx.give(item)
  ctx.goto('r_foot')
}), music: MUSIC }

const puzzle = { color: '#4a4a4a', lines: [line('system', 'Something here needs a tool you do not have.')] }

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
    '#^........M..::..M.........#',
    '#^^^.........::...........^#',
    '#^^..........::...........^#',
    '#^^^.......k.::..........^^#',
    '#^^^...v.....::......^..^^^#',
    '#^^^^^....M..::..M..^^^.^^^#',
    '#^^^^........::......^..^^^#',
    '#^^^^^...v...::...v...^^^^^#',
    '#^^^^^^^^....::.gc....^^^^^#',
    '#^^^^^^^^....:@......^^^^^^#',
    '############################',
  ],
  legend: {
    C: { id: 'e_camp_foothills', ...camp(true), lines: [line('prince', 'An earlier party camped here. Their tent is still pitched.'), line('prince', 'They left in a hurry, I think. Good manners would have packed it.')] },
    o: { id: 'e_firepit_foothills', ...firepit, lines: [line('prince', 'Cold ash and a cooking pot, left behind.'), line('prince', 'I take the pot as a sign that others passed this way.')] },
    M: {
      id: 'e_monument', color: '#a6a297', height: 1.4,
      lines: [line('legend', 'A PRINCE OF THE EASTERN COURT. HE CLIMBED. HE RETURNED WITH THE SONG.'), line('legend', 'The people of the realm remember him.')],
      wrap: (thing) => {
        const { x, y } = thing.at
        const model = (x + y) % 2 ? staffMemorial : sunMemorial
        const yaw = x < 13 ? Math.PI / 2 : -Math.PI / 2
        return { ...thing, model: model.map((part) => ({ ...part, rotation: [0, yaw, 0] })) }
      },
    },
    Q: {
      id: 'e_plinth_empty', color: '#696960', height: 0.42, lines: [line('legend', 'A PLINTH. RESERVED.')],
      model: emptyMemorialPlinth.map((part) => ({ ...part, rotation: [0, Math.PI / 2, 0] })),
    },
    k: { id: 'e_wreath', color: '#4a5a2a', height: 0.1, model: witheredWreath, lines: [line('prince', 'A wreath, long dry. Someone left it for the men who went up.'), line('prince', 'It is a kind thought.')] },
    g: { id: 'e_marker', color: '#6a5a40', height: 0.6, model: trailMarker, lines: [line('legend', 'MOUNT TABOR. THE ROAD ENDS AT THE TREE.')] },
    c: colasisi,
    v: treeFern,
  },
  enter: [line('system', 'Press Esc or M to open the menu and check your equipment.')],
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
    '#^LRR:::::...........^^^^#',
    '#^.RR:..........^^^^^^.^^#',
    '#^^i.:...^^^^^^^^^^^^...^#',
    '#^...:...^^^^^^^^^^^..f..#',
    '#^...:.....^^^^^^^^^....^#',
    '#^...:..........^^^^...^^#',
    '#^...:::::............^^^#',
    '#^^...::::::::d.......^^^#',
    '#^^........::::::::....^^#',
    '#^^^^...........:::::..^^#',
    '#^^^^.CC.........v..:..^^#',
    '#^^^^.CCo...^^^^....:..^^#',
    '#^^^^.......^^^^^...:.b.^#',
    '#^^^^^.....^^^^^^...@...^#',
    '#^^^^^^^^.^^^^^^^^..:..^^#',
    '##########################',
  ],
  legend: {
    C: { id: 'e_camp_eldest', ...camp(false), lines: [line('prince', "My eldest brother's camp. His bedroll is rolled, his boots set side by side."), line('prince', 'He was always tidy. He went on ahead.')] },
    o: { id: 'e_firepit_eldest', ...firepit, lines: [line('prince', 'His fire, long out. The pot is still hung over it.'), line('prince', 'He would not have left a pot. He must have been called away.')] },
    R: { id: 'e_camp_switchback', ...camp(true), lines: [line('prince', 'Another camp at the bend. Three bedrolls, none slept in.'), line('prince', 'Hunters rest where the path turns. I do not need to.')] },
    i: { id: 'e_firepit_switchback', ...firepit, lines: [line('prince', 'A ring of black stones and a dented pot.'), line('prince', 'The ash is cold and level. Nobody stirred it.')] },
    d: { id: 'e_dropped_eldest', color: '#7a6a4a', height: 0.15, model: droppedSatchel, lines: [line('prince', "My eldest brother's satchel, dropped in the path. His seal is on the strap."), line('prince', 'I leave it. He will want it when I bring him home.')] },
    f: { id: 'e_trace_flowers', color: '#9a5a8a', height: 0.3, model: traceFlowers, lines: [line('prince', 'Asters, in the wrong month.'), line('prince', 'The mountain is generous this year. The hermit said it would be.')] },
    s: { id: 'e_trace_stream', color: '#24405a', model: [], tile: '~', lines: [line('prince', 'The stream runs blue here, and a little further down, green.'), line('prince', 'Minerals. I drink none of it.')] },
    P: { id: 'e_puzzle_a', ...puzzle, height: 0.4, model: trailSnag },
    L: { id: 'e_lookout', color: '#3a3a34', height: 0.4, model: lookoutLedge, lines: [line('prince', 'From here I can see the whole road back, down to the monuments.'), line('prince', 'No one is following me. I am glad to be the only one.')] },
    b: birdwing,
    v: treeFern,
  },
  enter: [line('prince', 'The climb is easy. Easier than it should be.'), line('prince', 'It is the hermit’s blessing, carrying me.')],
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
    '#^^^^^^^^^.::....CC..#',
    '#^^^^^^^^..::.^..CC..#',
    '#^^^^^^^^.::....o....#',
    '#^^^^^^^..::.^^.....^#',
    '#^^^^^^^.::..^^^^^^^^#',
    '#^^^^^^..::.^^^^^^^^^#',
    '#^^^.^^..:...^^^^^^^^#',
    '#^.......::..^^^^^^^^#',
    '#..^...^..f:..^^^^^^^#',
    '#.......B.::..^^^^^^^#',
    '#^.........::..^^^^^^#',
    '#^...^.^^v.::...^^^^^#',
    '#^^^.^^^^^..::..^^^^^#',
    '#^^^^^^^^...::..^^^^^#',
    '#^^^^^^^....::..^^^^^#',
    '#^^^^^^^...::...^^^^^#',
    '#^^^^^W...::...^^^^^^#',
    '#^^^^^...::....^^^^^^#',
    '#^^^^..i::....^^^^^^^#',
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
    C: { id: 'e_camp_second', ...camp(true), lines: [line('prince', "My second brother's camp. He climbed higher than the eldest."), line('prince', 'The tent flap is open. I do not look in long.')] },
    o: { id: 'e_firepit_second', ...firepit, lines: [line('prince', 'His firepit. The wood is stacked beside it, unburned.'), line('prince', 'He meant to cook later.')] },
    i: { id: 'e_firepit_ridge', ...firepit, lines: [line('prince', 'A small fire, out on the ridge. Someone sat here and then did not.'), line('prince', 'The cold is only the altitude.')] },
    B: { ...mountainWhiteEye, id: 'e_trace_birds', lines: [line('prince', 'A mountain white-eye watches me from the branch. It makes no sound.'), line('prince', 'The birds here are shy, that is all.')] },
    W: { id: 'e_carved_tree', ...bark, height: 2.8, lines: [line('prince', 'A mark is cut into the bark, a curved line with a dot.'), line('prince', 'A trail sign from some earlier party. I do not know what it means.')] },
    f: {
      color: '#a0a0a0',
      height: 0.1,
      model: feather,
      lines: [line('prince', 'A feather, grey in the dark. It is soft.'), line('prince', 'I keep it. It is a good omen.')],
      wrap: (t) => pickup({ ...t, id: 'e_trace_feather', item: 'i_feather' }),
    },
    P: { id: 'e_puzzle_b', ...puzzle, height: 0.6, model: trailRockfall },
    v: treeFern,
  },
  exit: ({ goto }) => goto('r_tree'),
})), [
  { piece: mountainWhiteEye, weight: 1 },
  { piece: bones, weight: 2, size: [0.9, 0.9] },
  { piece: log, weight: 2, size: [1.6, 0.7] },
  { piece: rock, weight: 3, size: [1, 1] },
], 0.03)
