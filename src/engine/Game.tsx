import { Canvas } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Vector2 } from 'three'
import { playOnce, unlockAudio } from './audio'
import { choicesOf, fullyRevealed, type Dialogue } from './dialogue'
import { DialogueBox } from './DialogueBox'
import { Flipbook } from './Flipbook'
import { CLIP_FPS } from './material'
import { CHOICE_KEYS, CUT_KEYS, INTERACT_KEYS, VIEW_KEYS } from './input'
import { TouchControls } from './TouchControls'
import { LocationBanner } from './LocationBanner'
import { crushes, facingOf, patrolAt, placed, resolve, shownThings, thingAhead, tileCenter, type Player } from './level'
import { perceptionFrame, type PerceptionFrame } from './perception'
import { PostFX } from './PostFX'
import type { Ctx, Frames, Level, Line, PlayerLook, State, View } from './types'
import { waterShift } from './water'
import { World } from './World'

const RENDER_LINES = 240
const FLASH_MS = 90
// Each way: fade out, swap levels, fade in.
const FADE_MS = 250

const EMPTY: State = { flags: {}, view: 'top' }
const DEFAULT_PLAYER: PlayerLook = { color: '#ffffff' }

function useLowResDpr() {
  const stage = useRef<HTMLDivElement>(null)
  const [dpr, setDpr] = useState(1)
  useLayoutEffect(() => {
    const element = stage.current!
    const resize = () => {
      if (element.clientHeight) setDpr(RENDER_LINES / element.clientHeight)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return { stage, dpr }
}

function opening(level: Level, state: State): Dialogue | null {
  const ls = level.enter ? resolve(level.enter, state) : []
  return ls.length > 0 ? { lines: ls, index: 0, startedAt: performance.now(), after: [], choice: 0 } : null
}

function levelById(levels: Record<string, Level>, id: string): Level {
  const level = levels[id]
  if (!level) throw new Error(`unknown level '${id}'`)
  // Moving things own their placement for this visit, not in the shared level definition.
  return level.things.some((t) => t.creep)
    ? { ...level, things: level.things.map((t) => t.creep ? { ...t } : t) }
    : level
}

type Props = {
  levels: Record<string, Level>
  start: string
  player?: PlayerLook
}

export function Game({ levels, start, player = DEFAULT_PLAYER }: Props) {
  const [level, setLevel] = useState(() => levelById(levels, start))
  const [state, setState] = useState(EMPTY)
  const [dialogue, setDialogue] = useState(() => opening(level, EMPTY))
  const [viewTarget, setViewTarget] = useState<View>(() => level.view ?? 'top')
  const [backdrop, setBackdrop] = useState<Frames>()
  const playerRef = useRef<Player>({ pos: tileCenter(level.spawn), yaw: Math.PI })
  const perception = useRef<PerceptionFrame>(null)
  perception.current ??= perceptionFrame()
  const skyCanvas = useRef<HTMLCanvasElement>(null)
  const { stage, dpr } = useLowResDpr()
  const [steps, setSteps] = useState<Record<string, number>>({})
  const things = placed(shownThings(level, state), steps)
  // Latest ctx, for timers and triggers that fire outside key handling.
  const ctxRef = useRef<Ctx | null>(null)
  const timers = useRef(new Set<number>())
  const [flash, setFlash] = useState<string>()
  const [fading, setFading] = useState(false)
  const later = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id)
      fn()
    }, ms)
    timers.current.add(id)
  }
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])
  // Set synchronously wherever dialogue opens or closes, so a queued timer that opens one stops the drain.
  const dialogueOpen = useRef(dialogue !== null)
  const queued = useRef<((ctx: Ctx) => void)[]>([])
  const drain = () => {
    while (!dialogueOpen.current && ctxRef.current && queued.current.length > 0) queued.current.shift()!(ctxRef.current)
  }

  useEffect(() => {
    const ids = level.things.flatMap((t) => {
      const patrol = t.patrol
      if (!patrol) return []
      const jump = (s: typeof steps) => {
        const next = (s[t.id] ?? 0) + 1
        return crushes(t, patrolAt(t, next), playerRef.current.pos) ? s : { ...s, [t.id]: next }
      }
      return window.setInterval(() => dialogueOpen.current || setSteps(jump), patrol.every * 1000)
    })
    return () => ids.forEach(clearInterval)
  }, [level])

  // Keyed on line position so skipping the typewriter doesn't replay it.
  const lines = dialogue?.lines
  const index = dialogue?.index
  const line = lines?.[index ?? 0]
  const lineSound = typeof line === 'object' ? line.sound : undefined
  useEffect(() => {
    if (lineSound) playOnce(lineSound)
  }, [lines, index, lineSound])

  useEffect(() => {
    // Lets set-then-goto in one callback see the new state.
    let current = state
    const update = (next: State) => {
      current = next
      setState(next)
    }
    const ctx: Ctx = {
      get state() {
        return current
      },
      set: (flag, value) => update({ ...current, flags: { ...current.flags, [flag]: value } }),
      goto(id, at) {
        const next = levelById(levels, id)
        // Holds timers until the swap; the new level's dialogue, if any, holds them after.
        dialogueOpen.current = true
        setFading(true)
        later(FADE_MS, () => {
          playerRef.current = { ...playerRef.current, pos: tileCenter(at ?? next.spawn) }
          setLevel(next)
          if (next.view) setViewTarget(next.view)
          setSteps({})
          const opened = opening(next, ctxRef.current?.state ?? current)
          dialogueOpen.current = opened !== null
          setDialogue(opened)
          setFading(false)
        })
      },
      shift(by, turn = 0) {
        const { pos, yaw } = playerRef.current
        playerRef.current = { pos: { x: pos.x + by.x, y: pos.y + by.y }, yaw: yaw + turn }
        waterShift.value.sub(new Vector2(by.x, by.y))
      },
      play: playOnce,
      view: setViewTarget,
      image(frames, seconds) {
        setBackdrop(frames)
        if (!frames || seconds === undefined) return
        later(seconds * 1000, () => setBackdrop((now) => (now === frames ? undefined : now)))
      },
      flash(color = '#ffffff', times = 1) {
        for (let i = 0; i < times * 2; i++) later(i * FLASH_MS, () => setFlash(i % 2 === 0 ? color : undefined))
      },
      say: (ls) => start(resolve(ls, current), []),
      wait(seconds, fn) {
        const id = window.setTimeout(() => {
          timers.current.delete(id)
          queued.current.push(fn)
          drain()
        }, seconds * 1000)
        timers.current.add(id)
      },
    }
    ctxRef.current = ctx

    const start = (ls: Line[], after: Dialogue['after']) => {
      dialogueOpen.current = ls.length > 0
      if (ls.length > 0) return setDialogue({ lines: ls, index: 0, startedAt: performance.now(), after, choice: 0 })
      setDialogue(null)
      for (const fn of after) fn(ctx)
    }

    const onKey = (e: KeyboardEvent) => {
      const now = performance.now()
      unlockAudio()
      if (fading) return
      const step = CHOICE_KEYS[e.code]
      if (VIEW_KEYS[e.code] && !dialogue && !e.repeat && !level.view) {
        e.preventDefault()
        return setViewTarget((v) => (v === '3d' ? 'top' : '3d'))
      }
      if (CUT_KEYS[e.code] && !dialogue && !e.repeat && level.cut) {
        e.preventDefault()
        return level.cut(ctx)
      }
      const choices = dialogue ? choicesOf(dialogue.lines[dialogue.index], current) : []
      if (dialogue && step && choices.length > 0 && fullyRevealed(dialogue, now)) {
        e.preventDefault()
        return setDialogue({ ...dialogue, choice: (dialogue.choice + step + choices.length) % choices.length })
      }
      if (!INTERACT_KEYS[e.code] || e.repeat) return
      e.preventDefault()
      if (dialogue) {
        if (!fullyRevealed(dialogue, now)) return setDialogue({ ...dialogue, startedAt: -Infinity })
        const picked = choices[dialogue.choice]
        if (picked)
          return start(resolve(picked.lines ?? [], current), picked.after ? [picked.after, ...dialogue.after] : dialogue.after)
        if (dialogue.index + 1 < dialogue.lines.length)
          return setDialogue({ ...dialogue, index: dialogue.index + 1, startedAt: now, choice: 0 })
        // Close first so a goto's enter dialogue isn't overwritten.
        return start([], dialogue.after)
      }
      const p = playerRef.current
      const thing = thingAhead(placed(shownThings(level, current), steps), p.pos, facingOf(p.yaw))
      if (!thing) return
      thing.before?.(ctx)
      start(resolve(thing.lines, current), thing.after ? [thing.after] : [])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialogue, fading, level, levels, state, steps])

  // After the effect above, so drained timers get the fresh ctx.
  useEffect(() => {
    if (!dialogue) drain()
  })

  const choices = dialogue ? choicesOf(dialogue.lines[dialogue.index], state) : []

  return (
    <div className="game-shell">
      <div ref={stage} className="game-stage relative overflow-hidden bg-black">
        <canvas ref={skyCanvas} className="pointer-events-none absolute inset-0 h-full w-full" />
        <Canvas
          flat
          dpr={dpr}
          gl={{ antialias: false }}
          camera={{ fov: 10, near: 0.05, far: 300 }}
          className="[image-rendering:pixelated]"
        >
          <World
            level={level}
            things={things}
            state={state}
            playerRef={playerRef}
            playerLook={player}
            paused={dialogue !== null || fading}
            perception={level.perception && resolve(level.perception, state)}
            senses={perception}
            viewTarget={viewTarget}
            onView={(view) => setState((s) => ({ ...s, view }))}
            onTrigger={(trigger) => ctxRef.current && trigger.enter(ctxRef.current)}
            skyCanvas={skyCanvas}
          />
          <PostFX effects={level.effects ? resolve(level.effects, state) : {}} senses={perception} sky={level.skybox !== undefined} />
        </Canvas>
        {backdrop && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60">
            <Flipbook frames={backdrop} fps={CLIP_FPS} className="h-[65%] w-auto max-w-[80%] object-contain shadow-[0_0_0_2px_#000] [image-rendering:pixelated]" />
          </div>
        )}
        {flash && <div className="pointer-events-none absolute inset-0" style={{ background: flash }} />}
        <div
          className="pointer-events-none absolute inset-0 bg-black transition-opacity ease-linear"
          style={{ opacity: fading ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
        />
        {level.name && !fading && <LocationBanner key={level.id} name={level.name} />}
        {dialogue && <DialogueBox dialogue={dialogue} choices={choices} />}
      </div>
      <TouchControls
        mode={dialogue ? (choices.length ? 'choice' : 'dialogue') : 'walk'}
        fading={fading}
        canTilt={!level.view}
        canCut={!!level.cut}
      />
    </div>
  )
}
