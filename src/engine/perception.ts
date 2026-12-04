import type { Perception } from './types'

export interface PerceptionFrame {
  load: number
  lid: number
  nod: number
  catchBreath: boolean
  echo: number
  fresh: number
  cut: boolean
  drowse: number
  aftermath: number
  // 1 at the instant of a cut, then falls away fast: drives the flinch in the shader.
  flinch: number
  cuts: number
}

export const perceptionFrame = (): PerceptionFrame => ({
  load: 0, lid: 0, nod: 0, catchBreath: false, echo: 0, fresh: 0, cut: false,
  drowse: 0, aftermath: 1, flinch: 0, cuts: 0,
})

// Shared by camera, shader and audio so a nod closes and opens on the same beat.
export function advancePerception(p: PerceptionFrame, s: Perception | undefined, dt: number, paused: boolean, reduced: boolean) {
  const sleep = s?.drowsiness ?? 0
  const fracture = s?.fracture ?? 0
  p.cut = s !== undefined && s.cuts > p.cuts
  if (s) p.cuts = s.cuts
  p.aftermath = !s ? 1 : p.cut ? 0 : Math.min(1, p.aftermath + dt / (0.6 + 1.8 * fracture))
  p.fresh = (1 - p.aftermath) ** 2
  p.flinch = reduced ? 0 : p.cut ? 1 : p.flinch * Math.exp(-dt * 4.5)
  // The ghosted double image only comes with a fresh cut; it no longer sits on the picture all the time.
  p.echo = reduced ? 0 : fracture * p.fresh
  p.load += ((paused ? 0 : sleep) - p.load) * (1 - Math.exp(-dt / (p.cut || p.fresh > 0.5 ? 0.06 : 0.35)))

  const interval = 11 - 7 * sleep - 2 * fracture
  const dip = 0.55
  const shut = 0.06 + 0.33 * sleep
  const open = 0.17
  const elapsed = p.drowse - 1
  if (paused || p.cut || sleep < 0.24 || elapsed >= dip + shut + open) p.drowse = 0
  else p.drowse += elapsed < 0 ? dt / interval : dt
  const phase = p.drowse - 1
  const down = Math.min(1, Math.max(0, phase / dip))
  const up = Math.min(1, Math.max(0, (phase - dip - shut) / open))
  p.catchBreath = !paused && !p.cut && elapsed < dip + shut && phase >= dip + shut
  p.nod = reduced ? 0 : down ** 2 * (1 - up) ** 2
  p.lid = reduced ? 0.3 * down * (1 - up) : Math.min(1, down ** 3 * 1.08) * (1 - up)
}
