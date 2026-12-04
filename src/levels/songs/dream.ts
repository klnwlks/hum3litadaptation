import { resolve } from '../../engine/level'
import type { Ctx, Level, Line, State, Thing } from '../../engine/types'
import { forms } from '../../game/forms'
import { addLethargy, cut, dreamAction, inc, num, saturation, SONG_TICK_SECONDS, vulnerable } from '../../game/state'
import { card, grayBox, line, type Piece, type Room } from '../room'

// TUNE: seconds the real state shows after the cut, by song. It shrinks as numbness grows; song 7 shows nothing.
const FLICKER_SECONDS = [0, 1.6, 1.6, 1.6, 1, 0.1, 0.1, 0]
// TUNE: the least time the cut is seen before the next room, so the slash lands.
const CUT_BEAT_SECONDS = 0.8
const REST_LETHARGY = 20 // TUNE

// TUNE: numbness per stage of wear on her song (0-3; 12 numbness a cut, so a stage every two cuts) and its volume.
const WEAR_NUMBNESS = 24
const MUSIC_VOLUME = 0.5

// Her song in room n, worn by his numbness: clean, an old record, a stuck one, a wash (scripts/music/compose.py).
const songMusic = (n: number) => (s: State) => {
  const wear = Math.min(3, Math.floor(num(s, 'numbness') / WEAR_NUMBNESS))
  return { src: `/music/song_${n}${wear ? `_wear${wear}` : ''}.ogg`, volume: MUSIC_VOLUME }
}

// EDIT: what he says on taking up the knife, by song (index 1-7). Plays after the pickup lines, then the cut follows at once.
const KNIFE_LINES: Line[][] = [
  [],
  [line('prince', 'One cut, one lime. A small price for a long night. The song is lovely, and I will not let it have me.')],
  [line('prince', 'The edge is cold against my wrist. The lime bites. I am awake, and I am grateful for it.')],
  [line('prince', 'I test the edge with my thumb. Sharp enough. Everything here is beautiful, and beauty is how it takes you.')],
  [line('prince', 'Steel. My hand already knows the weight. I do it quickly, so the rest of it can wait.')],
  [line('prince', 'The glory can wait. The blade cannot. I cut, and the room goes bright for a moment.')],
  [line('prince', 'The knife. Yes. One more, and then the last.')],
  [{ ...line('prince', 'Nothing anywhere. Then my hand: I have been holding the knife all along.'), image: card('his hand, holding the knife') }],
]
// TUNE: his violin's volume by song: louder each song until it passes hers, gone in the cage.
const VIOLIN_VOLUME = [0, 0.15, 0.22, 0.3, 0.4, 0.52, 0.68, 0]

// His cut forearm, bowed against her song from his first cut on (scripts/music/compose.py).
const violinMusic = (n: number) => (s: State) =>
  VIOLIN_VOLUME[n] > 0 && num(s, 'cuts') > 0 ? { src: `/music/violin_${n}.ogg`, volume: VIOLIN_VOLUME[n] } : undefined

export const flickering = (s: State) => s.flags.flicker === true
export const knifeFound = (n: number) => (s: State) => s.flags[`knife:${n}`] === true

// Taking up the knife: he speaks, then cuts at once.
export const findKnife = (n: number) => (ctx: Ctx) => {
  ctx.set(`knife:${n}`, true)
  ctx.say(KNIFE_LINES[n])
  ctx.wait(0, cutSong(n))
}

function cutSong(n: number) {
  return (ctx: Ctx) => {
    const done = `song_complete:${n}`
    if (ctx.state.flags[done]) return
    cut(ctx)
    inc(ctx, 'calamansi', -1)
    ctx.set(done, true)
    const seconds = FLICKER_SECONDS[n]
    // Songs 1-3: the cut wakes him at the tree, seen from above.
    if (n <= 3) ctx.view('top')
    // Song 6 sometimes gives only the aftermath, without a glimpse of reality.
    if (seconds > 0 && !(n === 6 && num(ctx.state, 'cuts') % 2 === 0)) ctx.set('flicker', true)
    if (seconds === 0) ctx.say([line('prince', 'The cut does nothing. I press, and I cannot tell what is real. I go on.')])
    ctx.wait(Math.max(seconds, CUT_BEAT_SECONDS), (c) => {
      c.set('flicker', false)
      c.goto(n < 7 ? `r_song_0${n + 1}` : 'r_capture')
    })
  }
}

export type Real = Partial<Omit<Thing, 'id' | 'at' | 'size' | 'shown'>> & Pick<Thing, 'lines'>

// The thing as he sees it, and what is really at Piedras Platas: the real one shows only while the cut flickers.
// `action` marks touching the dream one as a step of the hunt.
export function pair(t: Thing, real: Real, action?: string): Thing[] {
  const shown = t.shown ?? (() => true)
  const act = action ? dreamAction(action) : undefined
  return [
    {
      ...t,
      shown: (s) => !flickering(s) && shown(s),
      after: act ? (ctx) => (act(ctx), t.after?.(ctx)) : t.after,
    },
    { ...t, after: undefined, ...real, id: `${t.id}_real`, shown: (s) => flickering(s) && shown(s) },
  ]
}
export const twin = (dream: Piece, real: Real, action?: string): Piece => ({ ...dream, wrap: (t) => pair(t, real, action) })

// Her, singing; never to him.
export const her = (n: number, lines: Line[], { sound, ...extra }: Partial<Piece> = {}): Piece => ({
  id: `e_her_0${n}`,
  color: '#c0c0c0',
  image: card(forms[n - 1].id),
  glow: true,
  elevation: 0.4,
  height: 0.8,
  lines,
  ...extra,
  sound: sound && ((s) => {
    const voice = resolve(sound, s)
    return voice && { ...voice, clear: true }
  }),
})

// Refusing to look for the knife: the stone route, never announced.
export const rest = (text: string) =>
  vulnerable({ text, lines: [line('prince', 'Only for a moment. I let myself have it.')], after: (ctx) => addLethargy(ctx, REST_LETHARGY) })

type Song = Omit<Room, 'id' | 'exit' | 'exitWhen'> & { n: number }

// A song room: lethargy rises while she sings; taking up the knife is the only way out.
export function songRoom({ n, arrive, effects, ...room }: Song): Level {
  const id = `r_song_0${n}`
  const done = `song_complete:${n}`
  const tick = (ctx: Ctx) => {
    if (ctx.state.flags.room !== id || ctx.state.flags[done]) return
    addLethargy(ctx, forms[n - 1].lethargyPerTick)
    ctx.wait(SONG_TICK_SECONDS, tick)
  }
  return grayBox({
    ...room,
    id,
    // Silent from the knife through the cut; the next room brings the next track.
    music: (s) => (s.flags[done] ? undefined : resolve(room.music ?? songMusic(n), s)),
    counter: (s) => (s.flags[done] ? undefined : resolve(room.counter ?? violinMusic(n), s)),
    effects: (s) => ({
      desaturate: 1 - saturation(s),
      grain: 0.25 + num(s, 'numbness') / 200,
      aberration: flickering(s) ? 0.6 : 0,
      ...(effects && resolve(effects, s)),
      dimming: 0.52 * ((n - 1) / 6),
    }),
    arrive: (ctx) => {
      ctx.set('song_index', n)
      ctx.set('flicker', false)
      ctx.wait(SONG_TICK_SECONDS, tick)
      arrive?.(ctx)
    },
  })
}
