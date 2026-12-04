import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { resolve, type Player } from './level'
import type { PerceptionFrame } from './perception'
import type { Emitter, Level, Perception, Sound, State, Thing, Vec } from './types'

let context: AudioContext | null = null
const buffers = new Map<string, Promise<AudioBuffer | null>>()
let worldFilter: BiquadFilterNode | undefined
let cutoff = 22000
// The cut, built by scripts/sounds.sh from recordings; it runs about this long at normal rate.
const CUT_SOUND = '/sounds/cut.ogg'
const CUT_SECONDS = 3

function audio(): AudioContext {
  context ??= new AudioContext()
  return context
}

function worldBus(c: AudioContext) {
  if (!worldFilter) {
    worldFilter = c.createBiquadFilter()
    worldFilter.type = 'lowpass'
    worldFilter.frequency.value = cutoff
    worldFilter.connect(c.destination)
  }
  return worldFilter
}

function tone(c: AudioContext, at: number, hz: number, end: number, volume: number, seconds: number) {
  const voice = c.createOscillator()
  const envelope = c.createGain()
  voice.frequency.setValueAtTime(hz, at)
  voice.frequency.exponentialRampToValueAtTime(end, at + seconds)
  envelope.gain.setValueAtTime(0.0001, at)
  envelope.gain.exponentialRampToValueAtTime(volume, at + 0.014)
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  voice.connect(envelope).connect(c.destination)
  voice.onended = () => envelope.disconnect()
  voice.start(at)
  voice.stop(at + seconds)
}

// Browsers keep audio suspended until a user gesture.
export function unlockAudio() {
  const c = audio()
  if (c.state === 'suspended') void c.resume()
}

function load(src: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(src)
  if (!buffer) {
    buffer = fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText)
        return response.arrayBuffer()
      })
      .then((bytes) => audio().decodeAudioData(bytes))
      .catch(() => {
        console.warn(`sound '${src}' failed to load; staying silent`)
        return null
      })
    buffers.set(src, buffer)
  }
  return buffer
}

export const playOnce = (src: string, volume = 1) => play(src, volume, false)
export const playWorld = (src: string, volume: number, rate = 1) => play(src, volume, true, rate)

let lastStep = ''
// One footstep from `step`: a different variant than last time when there are several, slightly off in pitch and level.
export function playStep(step: string | string[]) {
  const pool = typeof step === 'string' ? [step] : step.length > 1 ? step.filter((s) => s !== lastStep) : step
  const src = pool[Math.floor(Math.random() * pool.length)]
  lastStep = src
  playWorld(src, 0.5 * (0.8 + 0.2 * Math.random()), 0.94 + 0.12 * Math.random())
}

function play(src: string, volume: number, world: boolean, rate = 1) {
  void load(src).then((buffer) => {
    if (!buffer) return
    const c = audio()
    const gain = c.createGain()
    gain.gain.value = volume
    const source = c.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    source.connect(gain).connect(world ? worldBus(c) : c.destination)
    source.start()
  })
}

// Seconds a loop takes to fade in when it starts and out when it stops, so ambience crossfades between levels.
const FADE = 1.5

class Loop {
  private readonly gain: GainNode
  private readonly panner: StereoPannerNode
  private source: AudioBufferSourceNode | null = null
  private stopped = false
  private rate = 1
  private volume: number

  constructor(src: string, volume: number, clear = false) {
    const c = audio()
    this.volume = volume
    this.gain = c.createGain()
    this.gain.gain.value = 0
    this.gain.gain.setTargetAtTime(volume, c.currentTime, FADE / 4)
    this.panner = c.createStereoPanner()
    this.gain.connect(this.panner).connect(clear ? c.destination : worldBus(c))
    void load(src).then((buffer) => {
      if (!buffer || this.stopped) return
      const source = c.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = this.rate
      source.loop = true
      source.connect(this.gain)
      source.start()
      this.source = source
    })
  }

  set(volume: number, pan: number) {
    const now = audio().currentTime
    this.gain.gain.setTargetAtTime(volume, now, 0.05)
    this.panner.pan.setTargetAtTime(pan, now, 0.05)
  }

  glide(volume: number) {
    if (volume === this.volume) return
    this.volume = volume
    this.gain.gain.setTargetAtTime(volume, audio().currentTime, FADE / 4)
  }

  tune(volume: number, rate: number) {
    this.glide(volume)
    if (rate === this.rate) return
    this.rate = rate
    this.source?.playbackRate.setTargetAtTime(rate, audio().currentTime, FADE / 4)
  }

  // Drags the record: playback slows by `depth` (0-1) and creeps back over `seconds`.
  warp(depth: number, seconds: number) {
    // Detune independently so the cut recovers to the current score rate.
    const detune = this.source?.detune
    if (!detune) return
    const now = audio().currentTime
    detune.cancelScheduledValues(now)
    detune.setTargetAtTime(1200 * Math.log2(1 - depth), now, 0.08)
    detune.setTargetAtTime(0, now + 0.3, seconds / 4)
  }

  // Fades out over `fade` seconds; 0 cuts it dead.
  stop(fade = FADE) {
    this.stopped = true
    const now = audio().currentTime
    this.gain.gain.cancelScheduledValues(now)
    this.gain.gain.setTargetAtTime(0, now, fade / 4)
    setTimeout(() => {
      this.source?.stop()
      this.gain.disconnect()
      this.panner.disconnect()
    }, fade * 1000)
  }
}

// One looping file: a new src crossfades in; a new volume on the same src glides to it without restarting.
// `clear` plays it past the world filter that muffles with drowsiness; `abrupt` cuts it dead when it goes silent.
function useLoop(sound: Sound | undefined, clear = false, abrupt = false): RefObject<Loop | null> {
  const src = sound?.src
  const volume = sound?.volume ?? 1
  const loop = useRef<Loop | null>(null)
  // The src after this render, set before the previous loop's cleanup runs so it can pick fade or cut.
  const next = useRef(src)
  useLayoutEffect(() => {
    next.current = src
  }, [src])
  useEffect(() => {
    if (!src) return
    const current = new Loop(src, volume, clear)
    loop.current = current
    return () => {
      current.stop(abrupt && !next.current ? 0 : FADE)
      loop.current = null
    }
  }, [src]) // eslint-disable-line react-hooks/exhaustive-deps -- volume glides below
  useEffect(() => loop.current?.glide(volume), [volume])
  return loop
}

type Placed = { key: string; at: Vec; sound: Emitter }

export function useSoundscape(
  level: Level, things: Thing[], state: State, playerRef: RefObject<Player>,
  perception: Perception | undefined, senses: RefObject<PerceptionFrame | null>,
) {
  const nextBeat = useRef(0)
  useLoop(level.ambience && resolve(level.ambience, state))
  const score = level.music && resolve(level.music, state)
  const music = useLoop(score)
  useLoop(level.counter && resolve(level.counter, state), true, true)
  // Decode the cut ahead so it lands on the keypress.
  useEffect(() => void load(CUT_SOUND), [])

  const placed: Placed[] = []
  for (const t of things) {
    const sound = t.sound && resolve(t.sound, state)
    if (!sound) continue
    const size = t.size ?? { x: 1, y: 1 }
    placed.push({ key: JSON.stringify([t.id, sound.src, sound.clear === true]), at: { x: t.at.x + size.x / 2, y: t.at.y + size.y / 2 }, sound })
  }

  const loops = useRef(new Map<string, Loop>())
  // The key carries everything needed to rebuild a loop, including its audio bus.
  const keys = JSON.stringify(placed.map((p) => p.key))
  useEffect(() => {
    const live: string[] = JSON.parse(keys)
    for (const [key, loop] of loops.current)
      if (!live.includes(key)) {
        loop.stop()
        loops.current.delete(key)
      }
    for (const key of live) {
      if (loops.current.has(key)) continue
      const [, src, clear]: [string, string, boolean] = JSON.parse(key)
      loops.current.set(key, new Loop(src, 0, clear))
    }
  }, [keys])
  useEffect(() => {
    const all = loops.current
    return () => {
      for (const loop of all.values()) loop.stop()
      all.clear()
    }
  }, [])

  useFrame(() => {
    if (context?.state === 'running' && !document.hidden) {
      const frame = senses.current!
      const now = context.currentTime
      const fracture = perception?.fracture ?? 0
      const load = frame.load * (1 - 0.8 * frame.fresh * (1 - fracture))
      const hz = 22000 * 0.025 ** load
      if (Math.abs(cutoff - hz) > 8) {
        cutoff = hz
        worldFilter?.frequency.setTargetAtTime(hz, now, 0.035)
      }
      if (frame.cut) {
        music.current?.warp(0.08 + 0.3 * fracture, 1 + 3 * fracture)
        // Numbness drags the cut lower and longer; the recording carries its own heartbeat, so the synthetic one waits.
        const rate = 1 - 0.3 * fracture
        play(CUT_SOUND, 0.8, false, rate)
        nextBeat.current = now + CUT_SECONDS / rate
      } else if (frame.catchBreath) {
        tone(context, now, 107, 43, 0.13, 0.18)
        nextBeat.current = now + 0.55
      } else if (load > 0.14 && now >= nextBeat.current) {
        tone(context, now, 68, 38, 0.025 + 0.1 * load, 0.17)
        tone(context, now + 0.16, 55, 34, 0.02 + 0.06 * load, 0.13)
        nextBeat.current = now + 0.63 + 0.76 * load
      }
    }
    const { pos, yaw } = playerRef.current
    if (music.current && score) {
      const focus = level.musicFocus
      const near = focus && Math.hypot(pos.x - focus.at.x, pos.y - focus.at.y) < focus.radius
      music.current.tune((score.volume ?? 1) * (near ? focus.gain : 1), near ? focus.rate : 1)
    }
    for (const p of placed) {
      const loop = loops.current.get(p.key)
      if (!loop) continue
      const dx = p.at.x - pos.x
      const dy = p.at.y - pos.y
      const radius = p.sound.radius ?? 6
      const fade = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
      const pan = state.view === '3d' ? Math.sin(Math.atan2(dx, -dy) - yaw) : Math.max(-1, Math.min(1, dx / radius))
      loop.set((p.sound.volume ?? 1) * fade * fade, pan)
    }
  })
}
