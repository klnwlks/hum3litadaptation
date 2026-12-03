import { forms } from '../game/forms'
import { dreamActions } from '../game/state'
import { card, endRoom, grayBox, ph, prop } from './room'

const frozen = forms[6]

// What each dream action really was.
const DONE: Record<string, string> = {
  cage: 'the cage, readied on the shore',
  feather: 'the feather taken in the garden',
  net: 'the net set at the garden gate',
  rope: 'the rope handled in the gallery',
  lock: 'the lock turned in the cage',
}

// Leaving song 7: the flicker finally stays. She is already bound and caged by what he did across the rooms.
export const capture = grayBox({
  id: 'r_capture',
  view: 'top',
  map: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#########'],
  spawn: { x: 4, y: 5 },
  effects: { desaturate: 1 },
  things: [prop('e_bird_capture', { x: 4, y: 2 }, '#c0c0c0', [ph('prince', 'bound and caged')])],
  enter: (s) => [
    { ...ph('prince', 'the flicker stays: the real tree at night'), image: card('the real tree at night') },
    ...dreamActions(s).map((a) => ph('prince', DONE[a])),
    { ...ph('song', 'silence; she stops changing color'), image: card(`${frozen.id} frozen frame`), full: true },
    { ...ph('song', 'her eyes open, looking back'), image: card('her eyes, open'), full: true },
  ],
  arrive: ({ wait }) =>
    wait(0, (ctx) => {
      ctx.set('capture_complete', true)
      ctx.set('ending', 'canon')
      ctx.goto('r_legend')
    }),
})

export const legend = endRoom('r_legend', 's09_legend', [
  ph('legend', "moral card: the poem's moral; prince shown as heroic painting"),
  ph('legend', 'her note or telltale line'),
], card('the end: the heroic painting'))

// The only place song_subtitled appears.
export const stone = endRoom('r_stone', 's99_stone', [ph('prince', 'he turns to stone'), ph('song_subtitled', 'her song, understood')], card('the end: stone'))
