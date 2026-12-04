import { resolve } from '../../engine/level'
import { CLIP_FPS } from '../../engine/material'
import type { Ctx, Level, Line, State, Thing } from '../../engine/types'
import { forms } from '../../game/forms'
import { addLethargy, cut, dreamAction, inc, num, saturation, SONG_TICK_SECONDS, vulnerable } from '../../game/state'
import { grayBox, type Piece, type Room } from '../room'

// TUNE: seconds the real state shows after the cut, by song. It shrinks as numbness grows; song 7 shows nothing.
const FLICKER_SECONDS = [0, 1.6, 1.6, 1.6, 1, 0.1, 0.1, 0]
// TUNE: the least time the cut is seen before the next room, so it lands.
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

// TUNE: his violin's volume by song: louder each song until it passes hers, gone in the cage.
const VIOLIN_VOLUME = [0, 0.15, 0.22, 0.3, 0.4, 0.52, 0.68, 0]

// His cut forearm, bowed against her song from his first cut on (scripts/music/compose.py).
const violinMusic = (n: number) => (s: State) =>
  VIOLIN_VOLUME[n] > 0 && num(s, 'cuts') > 0 ? { src: `/music/violin_${n}.ogg`, volume: VIOLIN_VOLUME[n] } : undefined

export const flickering = (s: State) => s.flags.flicker === true
export const knifeFound = (n: number) => (s: State) => s.flags[`knife:${n}`] === true

// Taking up the knife: cut at once, blink, straight on to the next song. No dialogue holds the cut.
export const findKnife = (n: number) => (ctx: Ctx) => {
  ctx.set(`knife:${n}`, true)
  cutSong(n)(ctx)
}

function cutSong(n: number) {
  return (ctx: Ctx) => {
    const done = `song_complete:${n}`
    if (ctx.state.flags[done]) return
    cut(ctx)
    inc(ctx, 'calamansi', -1)
    ctx.set(done, true)
    const seconds = FLICKER_SECONDS[n]
    // Song 6 sometimes gives only the aftermath, without a glimpse of reality.
    if (seconds > 0 && !(n === 6 && num(ctx.state, 'cuts') % 2 === 0)) ctx.set('flicker', true)
    // Song 7: no flicker, no words; the cut proves nothing.
    ctx.wait(Math.max(seconds, CUT_BEAT_SECONDS), (c) => {
      c.set('flicker', false)
      c.goto(n < 7 ? `r_song_0${n + 1}` : 'r_capture')
    })
  }
}

// What is really at Piedras Platas: a look only. It never speaks and can't be used.
export type Real = Partial<Omit<Thing, 'id' | 'at' | 'size' | 'shown' | 'lines' | 'after'>>

// The thing as he sees it, and what is really there: the real one shows only while the cut flickers.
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
    { ...t, ...real, id: `${t.id}_real`, lines: [], after: undefined, shown: (s) => flickering(s) && shown(s) },
  ]
}
export const twin = (dream: Piece, real: Real, action?: string): Piece => ({ ...dream, wrap: (t) => pair(t, real, action) })

// Her: public-domain plates of Philippine birds, each folded into a mirror-image face, smeared into one another
// (scripts/adarna-plates.py: 5 plates, 15 frames per transition). The melt never rests, but partway into each bird it
// jerks back a few frames and tries again, at a different point in each room.
const PLATES = 5
const MORPH_FRAMES = 15

export const morph = (n: number) => {
  let seed = (n + 1) * 7919 // never 0, which the generator would never leave
  const frames: string[] = []
  for (let i = 0; i < PLATES; i++) {
    seed = (seed * 16807) % 2147483647
    const stutter = 3 + (seed % 10)
    const ks = [...Array(MORPH_FRAMES).keys()]
    for (const k of [...ks.slice(0, stutter + 1), ...ks.slice(stutter - 2)])
      frames.push(`/adarna/plates/${i}-${String(k).padStart(2, '0')}.webp`)
  }
  return frames
}

// Talking to her cuts, full screen, to the adarna as Filipino film and TV have shown her (scripts/adarna-footage.sh):
// it plays, looping, under the whole conversation and goes when it ends; with nothing said, it plays once through.
// Clip and frame count, by song room. From a light in the sky to a pet on a perch.
const CLIPS: [string, number][] = [
  ['tv1996-flight', 15],
  ['pinoy2014-phoenix', 10],
  ['gma2013-spin', 12],
  ['gma2013-stairs', 8],
  ['hiwaga1972-apparition', 32],
  ['hiwaga1972-macaw', 19],
  ['lvn1941-perch', 20],
]

// Her, singing; never to him.
export const her = (n: number, lines: Line[], { sound, after, ...extra }: Partial<Piece> = {}): Piece => {
  const [clip, count] = CLIPS[n - 1]
  const flash = Array.from({ length: count }, (_, i) => `/adarna/clips/${clip}/${String(i + 1).padStart(3, '0')}.webp`)
  return {
    id: `e_her_0${n}`,
    color: '#c0c0c0',
    image: morph(n),
    fps: 16,
    glow: true,
    elevation: 0.4,
    height: 1,
    lines,
    before: (ctx) => ctx.image(flash, lines.length ? undefined : count / CLIP_FPS),
    after: (ctx) => {
      if (lines.length) ctx.image()
      after?.(ctx)
    },
    ...extra,
    sound: sound && ((s) => {
      const voice = resolve(sound, s)
      return voice && { ...voice, clear: true }
    }),
  }
}

// Her eyes: bird eyes (scripts/adarna-eyes.py), a different one each flash, with a dark frame between. Played at
// EYE_FPS, so each flash lasts a twelfth of a second.
const EYES = 12
export const EYE_FPS = 24
const BLACK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240"/></svg>')}`
export const eyes = Array.from({ length: EYES * 2 }, (_, i) => (i % 2 ? BLACK : `/adarna/eyes/${String(((i / 2) * 5) % EYES).padStart(2, '0')}.webp`))

// Refusing to look for the knife: the stone route, never announced.
export const rest = (text: string) =>
  vulnerable({ text, after: (ctx) => addLethargy(ctx, REST_LETHARGY) })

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
