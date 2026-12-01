import type { Ctx, Line } from '../engine/types'
import { forms, type Form } from '../game/forms'
import { addLethargy, cut, cutLines, inc, num, saturation, SAVE_LETHARGY, SONG_TICK_SECONDS, vulnerable } from '../game/state'
import { card, grayBox, ph, prop } from './room'

const statue = (id: string, x: number, y: number, lines: Line[]) =>
  prop(id, { x, y }, '#7a7a80', lines, { after: ({ set }) => set(`statues_listened:${id}`, true) })

export const tree = grayBox({
  id: 'r_tree',
  view: '3d',
  // Outdoors: open night sky, taller rock walls, fog fading into the sky.
  sky: '#0a0d1a',
  ceiling: { color: '#0a0d1a', height: 3 },
  fog: { color: '#0a0d1a', distance: 7 },
  map: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#########'],
  spawn: { x: 4, y: 6 },
  enter: [ph('prince', 'first sight: she sings to the statues, not to him')],
  things: [
    prop('e_tree', { x: 4, y: 1 }, '#b08a20', [ph('prince', 'the golden tree')], { height: 1.4, light: { color: '#ffd060', radius: 4, intensity: 2.5 } }),
    prop('e_bird', { x: 4, y: 2 }, '#c0c0c0', [ph('song', 'she sings to the statues')], {
      image: card('e_bird'),
      elevation: 0.6,
      height: 0.6,
      after: ({ goto }) => goto('r_song_01'),
    }),
    statue('e_brother_eldest', 1, 4, [ph('prince', 'the eldest, turned to stone')]),
    statue('e_brother_second', 7, 4, [ph('prince', 'the second son, turned to stone')]),
    statue('e_statue_real_01', 1, 1, [ph('statue_real', 'a petrified man, fragment')]),
    statue('e_statue_real_02', 7, 1, [ph('statue_real', 'a petrified man, fragment')]),
    statue('e_statue_telltale', 2, 3, [ph('statue_real', 'the telltale statue')]),
    // The only save point in Piedras Platas. Saving is sleeping.
    prop('e_save_point', { x: 5, y: 2 }, '#3a5a3a', [
      {
        ...ph('system', 'the foot of the golden tree'),
        choices: [
          { text: 'PLACEHOLDER: sleep (save)', lines: [ph('system', 'saved')], after: (ctx) => addLethargy(ctx, SAVE_LETHARGY) },
          { text: 'PLACEHOLDER: stay awake' },
        ],
      },
    ], { height: 0.2, solid: false }),
  ],
})

// Specific beats from the scaffold table; the rest is the same room.
const BEATS: Record<number, Line[]> = {
  2: [ph('prince', 'bride flicker slot')],
  4: [ph('prince', 'violin moment'), ph('song', 'she looks back and keeps singing')],
  5: [ph('prince', 'a warm and gentle room')],
  6: [ph('prince', 'a warm and gentle room')],
  7: [ph('prince', 'a warm and gentle room; the cut proves nothing')],
}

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
  return grayBox({
    id,
    view: '3d',
    // Exit is past her: leaving means walking by.
    map: ['##xxx##', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######'],
    spawn: { x: 3, y: 5 },
    effects: (s) => ({ desaturate: 1 - saturation(s), grain: 0.25 + num(s, 'numbness') / 200 }),
    enter: [ph('song', `${form.id} motif`)],
    things: [
      prop(`e_anchor_0${n}`, { x: 1, y: 2 }, '#5a2a2a', [ph('prince', `the ${form.anchor}`)]),
      prop(`e_form_0${n}`, { x: 3, y: 3 }, '#3a3a3a', [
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
      ], { image: card(form.id), after: (ctx) => n === 2 && inc(ctx, 'bride_flickers') }),
    ],
    arrive: (ctx) => {
      ctx.set('song_index', n)
      ctx.wait(SONG_TICK_SECONDS, tick)
    },
    exitWhen: (s) => !!s.flags[done],
    exit: ({ goto }) => goto(n < 7 ? `r_song_0${n + 1}` : 'r_capture'),
  })
}

export const songRooms = forms.map(songRoom)
