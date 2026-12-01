import { forms } from '../game/forms'
import { collapse } from '../game/state'
import { card, cardRoom, grayBox, ph, prop } from './room'

const frozen = forms[6]

export const capture = grayBox({
  id: 'r_capture',
  view: 'top',
  map: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#########'],
  spawn: { x: 4, y: 5 },
  effects: { desaturate: 1 },
  things: [
    prop('e_bird_capture', { x: 4, y: 2 }, '#c0c0c0', [
      ph('prince', 'the net falls like a veil'),
      {
        ...ph('prince', 'the rope, tied like a wedding cord'),
        choices: collapse(
          ['PLACEHOLDER: vow 1', 'PLACEHOLDER: vow 2', 'PLACEHOLDER: vow 3'],
          [
            ph('prince', 'the vows'),
            ph('prince', 'the cage'),
            { ...ph('song', 'silence; she stops changing color'), image: card(`${frozen.id} frozen frame`), full: true },
          ],
          (ctx) => {
            ctx.set('capture_complete', true)
            ctx.set('ending', 'canon')
            ctx.goto('r_legend')
          },
        ),
      },
    ]),
  ],
})

export const legend = cardRoom('r_legend', 's09_legend', [
  ph('legend', "moral card: the poem's moral; prince shown as heroic painting"),
  ph('legend', 'her note or telltale line'),
])

// The only place song_subtitled appears.
export const stone = cardRoom('r_stone', 's99_stone', [ph('prince', 'he turns to stone'), ph('song_subtitled', 'her song, understood')])
