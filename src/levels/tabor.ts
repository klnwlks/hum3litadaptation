import { pickup } from '../engine/helpers'
import { EQUIPMENT } from '../items'
import { cardRoom, grayBox, ph, prop } from './room'

export const title = cardRoom('r_title', 's01_title', [ph('legend', 'the order: the king is sick'), ph('system', 'equipment given')], (ctx) => {
  for (const item of EQUIPMENT) ctx.give(item)
  ctx.goto('r_foot')
})

const monument = (n: number, x: number, y: number) =>
  prop(`e_monument_0${n}`, { x, y }, '#6a6a60', [ph('legend', `monument ${n}: the proud legend of a past prince`)], { height: 1.4 })

export const foot = grayBox({
  id: 'r_foot',
  view: 'top',
  map: [
    '######xx######',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '##############',
  ],
  spawn: { x: 6, y: 6 },
  enter: [ph('system', 'first inventory check')],
  things: [monument(1, 3, 2), monument(2, 10, 2), monument(3, 3, 4), monument(4, 10, 4)],
  exit: ({ goto }) => goto('r_ascent_a'),
})

export const ascentA = grayBox({
  id: 'r_ascent_a',
  view: 'top',
  map: [
    '#####xx#####',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '############',
  ],
  spawn: { x: 5, y: 7 },
  enter: [ph('prince', 'the climb is eerily easy')],
  things: [
    prop('e_camp_eldest', { x: 2, y: 2 }, '#5a3a2a', [ph('prince', "the eldest's abandoned camp")], { size: { x: 2, y: 2 } }),
    prop('e_trace_flowers', { x: 8, y: 3 }, '#9a5a8a', [ph('prince', 'flowers out of season')], { solid: false }),
    prop('e_trace_stream', { x: 1, y: 5 }, '#2a5a7a', [ph('prince', 'a stream that changes color')], { size: { x: 10, y: 1 }, solid: false }),
    prop('e_puzzle_a', { x: 9, y: 6 }, '#4a4a4a', [ph('system', 'optional tool puzzle')]),
  ],
  exit: ({ goto }) => goto('r_ascent_b'),
})

export const ascentB = grayBox({
  id: 'r_ascent_b',
  view: 'top',
  map: [
    '#####xx#####',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '############',
  ],
  spawn: { x: 5, y: 6 },
  things: [
    prop('e_camp_second', { x: 8, y: 2 }, '#5a3a2a', [ph('prince', "the second son's abandoned camp")], { size: { x: 2, y: 2 } }),
    prop('e_trace_birds', { x: 2, y: 2 }, '#3a3a5a', [ph('prince', 'birds that have gone silent')]),
    pickup({ id: 'e_trace_feather', item: 'i_feather', at: { x: 3, y: 4 }, color: '#a0a0a0', solid: false, lines: [ph('prince', 'a feather')] }),
    prop('e_puzzle_b', { x: 9, y: 5 }, '#4a4a4a', [ph('system', 'optional tool puzzle')]),
  ],
  exit: ({ goto }) => goto('r_tree'),
})
