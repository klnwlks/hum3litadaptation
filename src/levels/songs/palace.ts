import type { Trigger } from '../../engine/types'
import { collapse } from '../../game/state'
import { findKnife, her, knifeFound, songRoom, twin } from './dream'
import { falseWindow, morningSkybox } from '../props/false-windows'
import { figure } from '../props/figures'
import { bareBranch } from '../props/room-accents'
import { cageOnDisplay, feastTable, goldenCage } from '../props/royal-props'
import { chandelier, litFixture } from '../props/room-fixtures'
import { carvingKnife, steelKnife } from '../props/scenery'
import { FLASHLIGHT, photo, line, footsteps, tex } from '../room'

const HALL = { x: 9, y: 11 }
const CEILING_HEIGHT = 2.85
const chandeliers = [
  { x: 5.45, y: 6.65 }, { x: 9.35, y: 6.65 }, { x: 13.25, y: 6.65 },
  { x: 9.25, y: 10.15 },
].map((at, i) => litFixture(`palace_chandelier_${i + 1}`, at, CEILING_HEIGHT,
  { color: '#ffd2a1', intensity: 1.1, radius: 6, flicker: 0.12 }, chandelier))
const WALL = { color: '#6a5a4a', solid: true, image: photo('hall-wall') }
const windows = [3, 6].flatMap((y, i) => falseWindow({
  id: `palace_false_window_${i + 1}`, tile: { x: 0, y }, tiles: 2, face: 'e',
  sill: 0.55, head: 2.25, ceiling: CEILING_HEIGHT, wall: WALL, trim: '#a5886e', glow: '#e9f3d2',
}))
// Every door leads back into the banquet hall.
const door = (at: Trigger['at'], size?: Trigger['size']): Trigger => ({ at, size, enter: ({ goto }) => goto('r_song_05', HALL) })

const KING = { robe: '#7c2430', trim: '#d9a645', skin: '#c99878', hair: '#d7d0c4' }
const BROTHER = { robe: '#5d4a78', trim: '#c8a464', skin: '#c49271', hair: '#3a281f' }
const COURTIER = { robe: '#3d4e72', trim: '#b6a27b', skin: '#bd8c6c', hair: '#2c2422' }
const STONE = { robe: '#7a7a80', trim: '#8d8c90', skin: '#86858a', hair: '#6d6c72' }

// At the table, facing north across it.
const brother = (id: string) =>
  twin(
    { id, color: BROTHER.robe, height: 0.8, model: figure(BROTHER, 'toasting', 'none', Math.PI), lines: [] },
    { color: STONE.robe, model: figure(STONE, 'toasting', 'none', Math.PI), lines: [line('statue_real', '…cup… raised… she was… still…')] },
  )

// Song 5, spring: return and renewal. A false awakening: he wakes at home and the legend has come true.
// The lure is glory, not sleep. Knife: take it from the feast.
export const palace = songRoom({
  n: 5,
  name: 'The Palace Hall',
  view: 'top',
  ambience: { src: '/sounds/palace.ogg', volume: 0.6 },
  tiles: {
    '.': { color: '#5a3a3a', image: photo('marble-checker'), step: footsteps('marble', 4) },
    '#': WALL,
    w: { ...WALL, wall: false },
  },
  // Glory by candlelight, already coming apart: heavy dither, split color, scanlines.
  effects: { dither: 0.75, aberration: 0.25, scanlines: 0.3, bloom: 0.42, tint: { color: '#ff5070', amount: 0.25 } },
  ceiling: {
    height: CEILING_HEIGHT,
    color: '#87745e',
    image: tex('<rect width="16" height="16" fill="#4e3e34"/><rect x="1" y="1" width="14" height="14" fill="#9e8056"/><rect x="3" y="3" width="10" height="10" fill="#675247"/><rect x="4" y="4" width="8" height="8" fill="#827268"/><path d="M8 6l2 2-2 2-2-2z" fill="#a18d6b"/>'),
  },
  // The marble and wall photos are dark and the fifth song dims the screen, so the hall needs strong fill to read from above.
  lighting: { ambient: 1.9, ambientColor: '#ffd8bc', player: { ...FLASHLIGHT, intensity: 1.1, radius: 7 } },
  fog: { distance: 15 },
  skybox: morningSkybox,
  things: [...chandeliers, ...windows],
  map: [
    '#####################',
    '########...##########',
    '########...##########',
    'w.................#.#',
    'w........G........#.#',
    '#..F..............#H#',
    'w...TTTTTTTTTT....#.#',
    'w...TTTTTTTTTT....#.#',
    '#....Y..P..Z..P...###',
    '.............k....###',
    '#.................###',
    '#.................###',
    '########...##########',
    '########.@.##########',
    '#####################',
  ],
  enter: [
    'did i do it?',
    "i'm at a feast",
    "i don't see her anywhere",
    'my father seems to be well',
    "my head spins and i'm feeling frail, my arm is sticky and i feel warmth from my last symphony.",
  ].map((text) => line('prince', text)),
  legend: {
    T: {
      id: 'e_feast_table',
      color: '#7a5a30',
      wrap: (thing) => ({ ...thing, model: feastTable(thing.size!) }),
      height: 0.6,
      // Candlelight on the tabletop complements the chandeliers above it.
      light: { color: '#ffba80', intensity: 0.65, radius: 5, flicker: 0.24 },
      lines: [],
    },
    F: twin(
      { id: 'e_father', color: KING.robe, height: 0.9, model: figure(KING, 'offering', 'crown', Math.PI / 2), lines: [] },
      { color: '#5a3a20', model: bareBranch, lines: [line('prince', 'A branch. Of the tree. Bare.')] },
    ),
    Y: brother('e_brother_feast_1'),
    Z: brother('e_brother_feast_2'),
    P: twin(
      {
        id: 'e_courtier',
        color: COURTIER.robe,
        height: 0.8,
        model: figure(COURTIER, 'praising', 'cap', Math.PI),
        lines: [
          line('prince', "they're proud of me, they're all smiling"),
          line('prince', "nobody's smile moves. not when they talk, not when they drink"),
          {
            ...line('prince', "but i don't see it anywhere, huh."),
            choices: collapse(['Thank them', 'Raise a glass', 'Say nothing'], [
              line('prince', "they ask me to propose a toast, i raise my glass and raise my cheers for... something, i must've forgotten. i must look very stupid."),
            ]),
          },
        ],
      },
      { color: STONE.robe, model: figure(STONE, 'praising', 'cap', Math.PI), lines: [line('legend', 'Whoever keeps watch and pays for it will be rewarded.')] },
    ),
    G: twin(
      { id: 'e_cage_on_display', color: '#c09020', glow: true, height: 0.9, model: cageOnDisplay, lines: [] },
      { color: '#8a6a20', model: goldenCage, lines: [line('prince', 'The cage. At the tree. Waiting for her.')] },
    ),
    k: twin(
      {
        id: 'e_carving_knife',
        color: '#b0b0c0',
        solid: true,
        height: 0.67,
        model: carvingKnife,
        shown: (s) => !knifeFound(5)(s),
        lines: [
          "i am handed the knife to cut and start the feast, i'm drawn to it.",
          'my eyes affix to the blade and its edge as i tremble in anticipation',
          "i'll show you i can be art too.",
          'i hate you and the song you sing.',
        ].map((text) => line('prince', text)),
        after: findKnife(5),
      },
      { color: '#b0b0c0', solid: false, height: 0.1, model: steelKnife, lines: [line('prince', 'The knife.')] },
    ),
    H: her(5, []),
  },
  triggers: [door({ x: 8, y: 1 }, { x: 3, y: 1 }), door({ x: 0, y: 9 })],
})
