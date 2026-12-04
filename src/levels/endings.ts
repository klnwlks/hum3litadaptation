import { forms } from '../game/forms'
import { dreamActions } from '../game/state'
import { card, endRoom, grayBox, line, prop } from './room'

const frozen = forms[6]

// What each dream action really was.
const DONE: Record<string, string> = {
  feather: 'In the garden I took a feather from her branch.',
  net: 'At the garden gate I set the net.',
  rope: 'In the gallery I unhooked the rope and handled it until it was in my hands.',
  lock: 'In the cage I turned the key in the lock.',
}

// Leaving song 7: the flicker finally stays. She is already bound and caged by what he did across the rooms.
export const capture = grayBox({
  id: 'r_capture',
  view: 'top',
  map: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#########'],
  spawn: { x: 4, y: 5 },
  effects: { desaturate: 1 },
  things: [prop('e_bird_capture', { x: 4, y: 2 }, '#c0c0c0', [line('prince', 'She is bound with the cord and caged in gold. She does not move. This is what safe looks like.')])],
  enter: (s) => [
    { ...line('prince', 'The tree at night, as it is. No songs. No garden. Only the clearing, and the stones around it.'), image: card('the real tree at night') },
    ...dreamActions(s).map((a) => line('prince', DONE[a])),
    { ...line('song', '♪ The last note does not end. It stops. Her colors stop with it. ♪'), image: card(`${frozen.id} frozen frame`), full: true },
    { ...line('song', '♪ No sound. Her eyes open, and she looks back at him. ♪'), image: card('her eyes, open'), full: true },
    ...[
      'why have you stopped singing? have i told you to?',
      'have you yet to notice me? my own artwork named for you?',
      "you don't do what i say, and that makes me sad.",
      'i hate you.',
      'i love you.',
    ].map((text) => line('prince', text)),
  ],
  arrive: ({ wait }) =>
    wait(0, (ctx) => {
      ctx.set('capture_complete', true)
      ctx.set('ending', 'canon')
      ctx.goto('r_legend')
    }),
})

// The letter stays behind the legend; the last two lines are on black, and black is what stays.
const LETTER = '/ending/letter.png'
const BLACK = card('', '#000000')
export const legend = endRoom('r_legend', 's09_legend', [
  ...[
    'of the three princes, the youngest was successful in capturing the beast',
    'the king was healed, and the kingdom knew a century of peace',
    'for the bravest of men, in the name of love, will bleed and turn to stone',
    'of course, you will always sing for me alone.',
  ].map((text) => ({ text, image: LETTER, full: true })),
  ...['im happy, are you?', "that doesn't matter really"].map((text) => ({ text, image: BLACK, full: true })),
], BLACK)

// The only place song_subtitled appears.
export const stone = endRoom('r_stone', 's99_stone', [
  line('prince', 'I sit down at last. Just for a moment. My hands are very heavy, and then they are not mine.'),
  line('song_subtitled', 'Rest now, all of you. I was never singing you to sleep. I was only keeping you company.'),
], card('the end: stone'))
