import type { Trigger } from '../../engine/types'
import { collapse } from '../../game/state'
import { findKnife, her, knifeFound, rest, songRoom, twin } from './dream'
import { FLASHLIGHT, photo, ph } from '../room'

const HALL = { x: 9, y: 11 }
// Every door leads back into the banquet hall.
const door = (at: Trigger['at'], size?: Trigger['size']): Trigger => ({ at, size, enter: ({ goto }) => goto('r_song_05', HALL) })

const brother = (id: string) =>
  twin({ id, color: '#7a5a8a', height: 0.8, lines: [ph('prince', 'his brother, alive, toasting him')] }, { color: '#7a7a80', lines: [ph('prince', 'a statue')] })

// Song 5, spring: return and renewal. A false awakening: he wakes at home and the legend has come true.
// The lure is glory, not sleep. Knife: take it from the feast.
export const palace = songRoom({
  n: 5,
  name: 'The Palace Hall',
  view: 'top',
  tiles: {
    '0': { color: '#d0d8e0', solid: true, glow: true },
    '.': { color: '#5a3a3a', image: photo('marble-checker') },
    '#': { color: '#6a5a4a', solid: true, image: photo('hall-wall') },
  },
  // Glory by candlelight, already coming apart: heavy dither, split color, scanlines.
  effects: { dither: 0.75, aberration: 0.25, scanlines: 0.3, bloom: 0.8, tint: { color: '#ff5070', amount: 0.25 } },
  lighting: { ambient: 0.1, ambientColor: '#ffd0b0', player: { ...FLASHLIGHT, intensity: 0.9, radius: 5 } },
  map: [
    '#####################',
    '########...##########',
    '########...##########',
    '#.................#.#',
    '#........G........0.#',
    '#..F..............0H#',
    '#...TTTTTTTTTT....0.#',
    '#...TTTTTTTTTTk...#.#',
    '#....Y..P..Z..P...###',
    '..................###',
    '#.................###',
    '#.................###',
    '########...##########',
    '########.@.##########',
    '#####################',
  ],
  legend: {
    T: {
      id: 'e_feast_table',
      color: '#7a5a30',
      image: photo('table'),
      height: 0.6,
      // The candles down the table: the hall's only light.
      light: { color: '#ffb070', intensity: 1.6, radius: 7, flicker: 0.3 },
      lines: [ph('prince', 'a feast in his honor')],
    },
    F: twin(
      { id: 'e_father', color: '#c0a060', height: 0.9, lines: [ph('prince', 'his father, healed, offers his hand in thanks')] },
      { color: '#5a3a20', lines: [ph('prince', 'a branch of the tree')] },
    ),
    Y: brother('e_brother_feast_1'),
    Z: brother('e_brother_feast_2'),
    P: twin(
      {
        id: 'e_courtier',
        color: '#5a6a8a',
        height: 0.8,
        lines: [
          {
            ...ph('prince', 'courtiers praise him'),
            choices: collapse(['PLACEHOLDER: thank them', 'PLACEHOLDER: raise a glass', 'PLACEHOLDER: say nothing'], [ph('prince', 'the toast goes on')]),
          },
        ],
      },
      { color: '#9a9a9a', lines: [ph('legend', "the legend card's moral, spoken aloud")] },
    ),
    G: twin(
      { id: 'e_cage_on_display', color: '#c09020', glow: true, height: 0.9, lines: [ph('prince', 'a trophy stand: the golden cage, empty; no one notices')] },
      { color: '#8a6a20', lines: [ph('prince', 'the real cage at the tree, waiting')] },
    ),
    k: twin(
      {
        id: 'e_carving_knife',
        color: '#b0b0c0',
        height: 0.1,
        shown: (s) => !knifeFound(5)(s),
        lines: [
          {
            ...ph('prince', 'a carving knife at the feast'),
            choices: [
              rest('PLACEHOLDER: stay for the toast'),
              { text: 'PLACEHOLDER: take the knife', lines: [ph('prince', 'taking it means leaving the glory')], after: findKnife(5) },
            ],
          },
        ],
      },
      { color: '#b0b0c0', lines: [ph('prince', 'the knife')] },
    ),
    H: her(5, [ph('song', 'faint, from outside the windows: return and renewal; the only sound in the hall not about him')]),
  },
  triggers: [door({ x: 8, y: 1 }, { x: 3, y: 1 }), door({ x: 0, y: 9 })],
})
