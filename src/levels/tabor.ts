import { pickup } from '../engine/helpers'
import { EQUIPMENT } from '../items'
import { cardRoom, grayBox, ph } from './room'
import { camp, firepit } from './tabor-camps'
import { emptyMemorialPlinth, staffMemorial, sunMemorial } from './tabor-memorials'
import { birdwing, bones, butterfly, colasisi, deer, hornbill, log, mountainWhiteEye, mushrooms, pig, rock, trailMarker, wildflowers, witheredWreath } from './tabor-props'
import { treeFern, withFauna } from './tabor-wildlife'
import { bark, woodland } from './woodland'

const SKY = '#0a0d1a'

export const title = cardRoom('r_title', 's01_title', [ph('legend', 'the order: the king is sick'), ph('system', 'equipment given')], (ctx) => {
  for (const item of EQUIPMENT) ctx.give(item)
  ctx.goto('r_foot')
})

const puzzle = { color: '#4a4a4a', lines: [ph('system', 'optional tool puzzle')] }

// An avenue of the legend: monuments face the path in pairs; above them, an empty plinth where the next pair would stand.
export const foot = withFauna(woodland(grayBox({
  id: 'r_foot',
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
    C: { id: 'e_camp_foothills', ...camp('an earlier party’s', true) },
    o: { id: 'e_firepit_foothills', ...firepit },
    M: {
      id: 'e_monument', color: '#a6a297', height: 1.4,
      lines: [ph('legend', 'a monument: the proud legend of a past prince')],
      wrap: (thing) => {
        const { x, y } = thing.at
        const model = (x + y) % 2 ? staffMemorial : sunMemorial
        const yaw = x < 13 ? Math.PI / 2 : -Math.PI / 2
        return { ...thing, model: model.map((part) => ({ ...part, rotation: [0, yaw, 0] })) }
      },
    },
    Q: {
      id: 'e_plinth_empty', color: '#696960', height: 0.42, lines: [ph('legend', 'an empty plinth')],
      model: emptyMemorialPlinth.map((part) => ({ ...part, rotation: [0, Math.PI / 2, 0] })),
    },
    k: { id: 'e_wreath', color: '#4a5a2a', height: 0.1, model: witheredWreath, lines: [ph('prince', 'a withered wreath')] },
    g: { id: 'e_marker', color: '#6a5a40', height: 0.6, model: trailMarker, lines: [ph('legend', 'Mount Tabor')] },
    c: colasisi,
    v: treeFern,
  },
  enter: [ph('system', 'first inventory check')],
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
    C: { id: 'e_camp_eldest', ...camp("the eldest's", false) },
    o: { id: 'e_firepit_eldest', ...firepit },
    R: { id: 'e_camp_switchback', ...camp('an earlier party’s', true) },
    i: { id: 'e_firepit_switchback', ...firepit },
    d: { id: 'e_dropped_eldest', color: '#7a6a4a', height: 0.15, lines: [ph('prince', 'something the eldest dropped')] },
    f: {
      id: 'e_trace_flowers', color: '#9a5a8a', height: 0.3,
      model: wildflowers.model?.map((part, i) => ({
        ...part, color: ['#596847', '#c568a9', '#d8add5', '#a56fba'][i], rotation: [0, 0.55, 0],
      })),
      lines: [ph('prince', 'flowers out of season')],
    },
    s: { id: 'e_trace_stream', color: '#24405a', height: 0.02, tile: '~', lines: [ph('prince', 'a stream that changes color')] },
    P: { id: 'e_puzzle_a', ...puzzle },
    L: { id: 'e_lookout', color: '#3a3a34', height: 0.4, lines: [ph('prince', 'the view back down the mountain')] },
    b: birdwing,
    v: treeFern,
  },
  enter: [ph('prince', 'the climb is eerily easy')],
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
    C: { id: 'e_camp_second', ...camp("the second son's", true) },
    o: { id: 'e_firepit_second', ...firepit },
    i: { id: 'e_firepit_ridge', ...firepit },
    B: mountainWhiteEye,
    W: { id: 'e_carved_tree', ...bark, height: 2.8, lines: [ph('prince', 'a mark carved into a tree')] },
    f: {
      color: '#a0a0a0',
      height: 0.1,
      lines: [ph('prince', 'a feather')],
      wrap: (t) => pickup({ ...t, id: 'e_trace_feather', item: 'i_feather' }),
    },
    P: { id: 'e_puzzle_b', ...puzzle },
    v: treeFern,
  },
  exit: ({ goto }) => goto('r_tree'),
})), [
  { piece: mountainWhiteEye, weight: 1 },
  { piece: bones, weight: 2, size: [0.9, 0.9] },
  { piece: log, weight: 2, size: [1.6, 0.7] },
  { piece: rock, weight: 3, size: [1, 1] },
], 0.03)
