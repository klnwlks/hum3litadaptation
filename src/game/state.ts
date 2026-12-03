import { resolve } from '../engine/level'
import type { Choice, Ctx, Line, Perception, State } from '../engine/types'

// TUNE: every number in this file.
const COSTLY_AT = 40
const FAILED_AT = 75
const CUT_NUMBNESS = 12
const CUT_RELIEF = { reliable: 30, costly: 15, failed: 0 }
const REDACT_FROM_SONG = 4
export const SAVE_LETHARGY = 20
export const SONG_TICK_SECONDS = 5
const MAX_SUBSTITUTIONS = 3
const BLEED_PER_CUT = 0.06

// Number flags: `view_mode` lives in the engine's `view`, sets as `<key>:<id>` boolean flags.
const DEFAULTS: Record<string, number> = { calamansi: 7 }

export const num = (s: State, key: string): number => {
  const v = s.flags[key]
  return typeof v === 'number' ? v : (DEFAULTS[key] ?? 0)
}

export const inc = (ctx: Ctx, key: string, by = 1, max = Infinity) =>
  ctx.set(key, Math.max(0, Math.min(max, num(ctx.state, key) + by)))

export type RealityCheck = 'reliable' | 'costly' | 'failed'

export function realityCheck(s: State): RealityCheck {
  const n = num(s, 'numbness')
  return n < COSTLY_AT ? 'reliable' : n < FAILED_AT ? 'costly' : 'failed'
}

// 1 until song 5, then down a step per song.
export const saturation = (s: State): number => Math.max(0, 1 - Math.max(0, num(s, 'song_index') - 4) * 0.3)

// Lethargy at 100 is the stone ending, not a game over.
export function addLethargy(ctx: Ctx, by: number) {
  inc(ctx, 'lethargy', by, 100)
  if (num(ctx.state, 'lethargy') < 100 || ctx.state.flags.ending) return
  ctx.set('ending', 'stone')
  ctx.goto('r_stone')
}

export function cut(ctx: Ctx) {
  const relief = CUT_RELIEF[realityCheck(ctx.state)]
  inc(ctx, 'cuts')
  inc(ctx, 'numbness', CUT_NUMBNESS, 100)
  if (num(ctx.state, 'song_index') >= REDACT_FROM_SONG) inc(ctx, 'redactions_seen')
  addLethargy(ctx, -relief)
}

export const bleed = (s: State): number => Math.min(1, num(s, 'cuts') * BLEED_PER_CUT)

export const perception = (s: State): Perception => ({
  drowsiness: num(s, 'lethargy') / 100,
  cuts: num(s, 'cuts'),
  fracture: 0.7 * (num(s, 'numbness') / 100) + 0.3 * (Math.max(0, num(s, 'song_index') - 1) / 6),
})

export const REDACTION = "████████ (You've chosen to not remember this part.)"

const CUT_TEXT: Record<RealityCheck, string> = {
  reliable: 'The blade is cold, then hot. The lime bites. I am awake. I am awake.',
  costly: 'I have to press harder now. The lime bites late, and less. Still awake. I think.',
  failed: 'I cut. I wait for the sting. It does not come.',
}

// What the player reads while `cut` runs.
export function cutLines(s: State): Line[] {
  if (num(s, 'song_index') >= REDACT_FROM_SONG) return [{ speaker: 'redaction', text: REDACTION }]
  return [{ speaker: 'prince', text: CUT_TEXT[realityCheck(s)] }]
}

// A vulnerable option becomes a cut while the game-wide budget lasts.
export function vulnerable(choice: Choice): Choice {
  const substitutes = (s: State) => num(s, 'vulnerable_attempts') < MAX_SUBSTITUTIONS
  return {
    ...choice,
    lines: (s) => (substitutes(s) ? cutLines(s) : resolve(choice.lines ?? [], s)),
    after: (ctx) => {
      if (!substitutes(ctx.state)) return choice.after?.(ctx)
      inc(ctx, 'vulnerable_attempts')
      cut(ctx)
    },
  }
}

// Every option leads to the same lines: the player chooses, the output is the same.
export const collapse = (texts: string[], lines: Line[], after?: (ctx: Ctx) => void): Choice[] =>
  texts.map((text) => ({ text, lines, after }))

// Every dream action is a real action: what he did to her across the rooms, read back at the capture.
export const dreamAction = (action: string) => (ctx: Ctx) => ctx.set(`capture:${action}`, true)
export const dreamActions = (s: State): string[] =>
  Object.keys(s.flags).flatMap((k) => (k.startsWith('capture:') && s.flags[k] === true ? [k.slice('capture:'.length)] : []))

// Menu status. Shows the raw numbers for now; whether he sees them truthfully is open.
export const stats = (s: State): [string, string | number][] => [
  ['Lethargy', num(s, 'lethargy')],
  ['Numbness', num(s, 'numbness')],
  ['Calamansi', num(s, 'calamansi')],
  ['Cuts', num(s, 'cuts')],
  ['Reality check', realityCheck(s)],
]
