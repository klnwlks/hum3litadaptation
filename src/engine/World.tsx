import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode, type Ref, type RefObject } from 'react'
import { BufferGeometry, CubeTextureLoader, Float32BufferAttribute, Scene, SRGBColorSpace, Vector2, WebGLRenderer, type CubeTexture, type Group, type Mesh, type PerspectiveCamera, type Points, type ShaderMaterial } from 'three'
import { playStep, useSoundscape } from './audio'
import { advanceCreep } from './creep'
import { axes, useHeldKeys } from './input'
import { blinkOn, facingOf, move, PLAYER_HEIGHT, PLAYER_SIZE, type Player } from './level'
import { useLighting } from './lighting'
import { animateMaterials, box, litMaterial, plane, trunk } from './material'
import { advancePerception, type PerceptionFrame } from './perception'
import type { Level, Look, ModelPart, Perception, PlayerLook, Side, State, Thing, Trigger, View } from './types'
import { waterMaterial, waterTime } from './water'

const SPEED = 4 // tiles/s
const TURN_SPEED = 2.6 // rad/s
const TILT_SECONDS = 0.9
// RPG Maker-style map view: looking north and down at a steep angle, so walls and tall things show their
// south face under their top. Narrow FOV keeps it near-orthographic: wall sides don't splay away from the player.
const TOP_FOV = 30
const TOP_PITCH = (50 * Math.PI) / 180 // below horizontal; a 1.5-tall wall's face reads about as tall as its top
const TOP_DISTANCE = 5 / Math.tan(((TOP_FOV / 2) * Math.PI) / 180) // ~19 tiles along the view ray; frames 10 tiles tall
const TOP_HEIGHT = TOP_DISTANCE * Math.sin(TOP_PITCH)
const TOP_BACK = TOP_DISTANCE * Math.cos(TOP_PITCH) // south of the player
const EYE_FOV = 70
const EYE_HEIGHT = 0.9
const DEFAULT_CEILING: Look = { color: '#0a0a0a' }
const DEFAULT_CEILING_HEIGHT = 1.5
const STEP_LENGTH = 0.6 // tiles per footstep
const BOB = 0.035
const WALK_FRAME = STEP_LENGTH / 2 // tiles per frame of the player's walk cycle: two to a footstep
const PLAYER_SPRITE = 1.2 // tiles: the image player's drawn size; he still collides as PLAYER_SIZE

// Fixed in sky directions, not map coordinates: walking doesn't move distant stars.
const stars = (() => {
  let seed = 17
  const next = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  const positions: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 420; i++) {
    const angle = next() * 2 * Math.PI
    const y = 0.035 + next() * 0.965
    const radius = Math.sqrt(1 - y * y)
    positions.push(160 * radius * Math.cos(angle), 160 * y, 160 * radius * Math.sin(angle))
    const light = (0.17 + 0.63 * next() ** 3) * Math.min(1, y * 7)
    colors.push(light * 0.82, light * 0.89, light)
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3))
})()

const skyboxes = new Map<string, CubeTexture>()
const skyboxLoader = new CubeTextureLoader()

// Full resolution and smoothly filtered: the one sharp thing in a 240-line world.
function skyboxTexture(faces: readonly string[]): CubeTexture {
  const key = faces.join('|')
  let texture = skyboxes.get(key)
  if (!texture) {
    texture = skyboxLoader.load([...faces])
    texture.colorSpace = SRGBColorSpace
    skyboxes.set(key, texture)
  }
  return texture
}
const skySize = new Vector2()

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

type Props = {
  level: Level
  things: Thing[]
  state: State
  playerRef: RefObject<Player>
  playerLook: PlayerLook
  paused: boolean
  perception?: Perception
  senses: RefObject<PerceptionFrame | null>
  viewTarget: View
  onView: (view: View) => void
  onTrigger: (trigger: Trigger) => void
  // Full-resolution canvas under the game's; the skybox draws there, seen wherever the world leaves alpha 0.
  skyCanvas: RefObject<HTMLCanvasElement | null>
}

export function World({ level, things, state, playerRef, playerLook, paused, perception, senses, viewTarget, onView, onTrigger, skyCanvas }: Props) {
  const held = useHeldKeys()
  const body = useRef<Group>(null)
  const sprite = useRef<Mesh>(null)
  // One material per frame (cached in litMaterial), swapped on the mesh as he turns and walks.
  const walkFrames = useMemo(() => {
    const walk = playerLook.walk
    if (!walk) return undefined
    const frames = (urls: string[]) => urls.map((image) => litMaterial({ ...playerLook, image }, 'sprite'))
    return { n: frames(walk.n), e: frames(walk.e), s: frames(walk.s), w: frames(walk.w) } satisfies Record<Side, ShaderMaterial[]>
  }, [playerLook])
  const skyPoints = useRef<Points>(null)
  const tilt = useRef(state.view === '3d' ? 1 : 0)
  const walked = useRef(0)
  const stride = useRef(0)
  const reduced = useRef(false)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => { reduced.current = media.matches }
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const inside = useRef(new Set<Trigger>())
  const ceilingHeight = level.ceiling?.height ?? DEFAULT_CEILING_HEIGHT
  useLighting(level, things, state, playerRef)
  useSoundscape(level, things, state, playerRef, perception, senses)
  const sky = useRef<{ renderer: WebGLRenderer; scene: Scene } | null>(null)
  useEffect(() => {
    const canvas = skyCanvas.current
    if (!level.skybox || !canvas) return
    const renderer = new WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(devicePixelRatio)
    const scene = new Scene()
    scene.background = skyboxTexture(level.skybox)
    sky.current = { renderer, scene }
    return () => {
      sky.current = null
      renderer.clear()
      renderer.dispose()
    }
  }, [level.skybox, skyCanvas])

  useFrame((three, dt) => {
    animateMaterials(three.clock.elapsedTime)
    waterTime.value = three.clock.elapsedTime
    // Clamp so a stalled frame can't tunnel through walls.
    const step = Math.min(dt, 0.1)
    const frame = senses.current!
    advancePerception(frame, perception, step, paused, reduced.current)
    const before = tilt.current
    const t = viewTarget === '3d' ? Math.min(1, before + step / TILT_SECONDS) : Math.max(0, before - step / TILT_SECONDS)
    tilt.current = t
    if (before < 0.5 !== t < 0.5) onView(t < 0.5 ? 'top' : '3d')

    const a = axes(held.current)
    const player = playerRef.current
    if (!paused && (t === 0 || t === 1) && (a.x !== 0 || a.y !== 0)) {
      stride.current = Math.min(1, stride.current + step / 0.28)
      const speed = SPEED * (1 - 0.48 * frame.load) * (1 - 0.65 * frame.load * (1 - stride.current))
      const drift = reduced.current || !frame.load ? 0 : Math.sin(three.clock.elapsedTime * 1.7) * frame.load * 0.12
      if (t === 0) {
        const dist = (speed * step) / Math.hypot(a.x, a.y)
        const pos = move(level, things, player.pos, { x: (a.x + a.y * drift) * dist, y: (a.y - a.x * drift) * dist })
        playerRef.current = { pos, yaw: Math.atan2(a.x, -a.y) }
      } else {
        const yaw = player.yaw + (a.x * TURN_SPEED * (speed / SPEED) + Math.abs(a.y) * drift) * step
        const forward = facingOf(yaw)
        const dist = -a.y * speed * step
        playerRef.current = { pos: move(level, things, player.pos, { x: forward.x * dist, y: forward.y * dist }), yaw }
      }
    } else {
      stride.current = 0
    }

    const { pos, yaw } = playerRef.current
    const moved = Math.hypot(pos.x - player.pos.x, pos.y - player.pos.y)
    if (Math.floor((walked.current + moved) / STEP_LENGTH) > Math.floor(walked.current / STEP_LENGTH)) {
      const sound = level.tiles[level.map[Math.floor(pos.y)][Math.floor(pos.x)]].step
      if (sound) playStep(sound)
    }
    walked.current += moved

    for (const trigger of level.triggers ?? []) {
      const size = trigger.size ?? { x: 1, y: 1 }
      const isIn = pos.x >= trigger.at.x && pos.x < trigger.at.x + size.x && pos.y >= trigger.at.y && pos.y < trigger.at.y + size.y
      if (isIn && !inside.current.has(trigger) && (trigger.when?.(state) ?? true)) onTrigger(trigger)
      if (isIn) inside.current.add(trigger)
      else inside.current.delete(trigger)
    }

    if (body.current) {
      body.current.position.set(pos.x, 0, pos.y)
      body.current.visible = t < 0.5
    }
    if (walkFrames && sprite.current) {
      const frames = walkFrames[sideOf(yaw)]
      sprite.current.material = moved > 0 && frames.length > 1 ? frames[1 + (Math.floor(walked.current / WALK_FRAME) % (frames.length - 1))] : frames[0]
    }
    const eased = t * t * (3 - 2 * t)
    const camera = three.camera as PerspectiveCamera
    camera.fov = lerp(TOP_FOV, EYE_FOV, eased)
    camera.updateProjectionMatrix()
    // Bob dips to 0 on each footfall; a slow sway keeps the view alive when standing still.
    const bob = Math.abs(Math.sin((walked.current * Math.PI) / STEP_LENGTH)) * BOB + Math.sin(three.clock.elapsedTime * 1.3) * 0.006
    const height = Math.exp(lerp(Math.log(TOP_HEIGHT), Math.log(EYE_HEIGHT), eased))
    // Wrapped yaw so the tilt turns the short way.
    const turn = -Math.atan2(Math.sin(yaw), Math.cos(yaw)) * eased
    // Pull back behind the camera's own heading, shrinking with the height so it lands in the player's eyes.
    const back = (TOP_BACK * (height - EYE_HEIGHT)) / (TOP_HEIGHT - EYE_HEIGHT)
    camera.position.set(pos.x + Math.sin(turn) * back, height + bob * eased, pos.y + Math.cos(turn) * back)
    // The cut jolts the head: a hard shake that dies with the flinch (zero under reduced motion).
    const now = three.clock.elapsedTime
    const shake = frame.flinch * frame.flinch * 0.06
    const jitter = (a: number, b: number) => (Math.sin(now * a) + Math.sin(now * b * 1.7 + a)) * 0.5 * shake
    camera.rotation.set(lerp(-TOP_PITCH, -frame.nod * 0.23, eased) + jitter(47, 31), turn + jitter(53, 37), jitter(41, 29), 'YXZ')
    skyPoints.current?.position.copy(camera.position)
  }, -1)

  // After the camera moved, with the same camera, so the sky never lags the room.
  useFrame(({ camera }) => {
    const s = sky.current
    if (!s) return
    const canvas = s.renderer.domElement
    s.renderer.getSize(skySize)
    if (skySize.x !== canvas.clientWidth || skySize.y !== canvas.clientHeight) s.renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    if (tilt.current > 0) s.renderer.render(s.scene, camera)
    else s.renderer.clear()
  }, 1)

  const ceiling = level.sky ? null : (level.ceiling ?? DEFAULT_CEILING)
  // The skybox itself draws on its own canvas (see `skyCanvas`); here its openings just stay transparent.
  return (
    <>
      {level.sky && state.view === '3d' && (
        <>
          <color attach="background" args={[level.sky]} />
          <points ref={skyPoints} frustumCulled={false}>
            <primitive object={stars} attach="geometry" />
            <pointsMaterial size={4.5} sizeAttenuation={false} vertexColors />
          </points>
        </>
      )}
      {level.map.flatMap((row, y) =>
        [...row].map((ch, x) => (
          <TileMesh key={`${x},${y}`} x={x} y={y} tile={level.tiles[ch]} ceiling={ceiling} height={ceilingHeight} />
        )),
      )}
      {things.map((t) => {
        const mesh = <ThingMesh thing={t} view={state.view} playerRef={playerRef} />
        return (
          <Blink key={t.id} every={t.blink}>
            {t.creep && t.model
              ? <CreepingModel thing={t} target={things.find((other) => other.id === t.creep!.toward)} level={level} things={things} playerRef={playerRef} paused={paused || state.view !== '3d'} />
              : t.follow ? <Follow playerRef={playerRef}>{mesh}</Follow> : mesh}
          </Blink>
        )
      })}
      <group ref={body}>
        {walkFrames ? (
          <Standee ref={sprite} x={0} south={PLAYER_SIZE / 2} bottom={0} width={PLAYER_SPRITE} height={PLAYER_SPRITE} look={{ ...playerLook, image: playerLook.walk!.s[0] }} />
        ) : playerLook.image ?? playerLook.imageTop ? (
          <Standee x={0} south={PLAYER_SIZE / 2} bottom={0} width={PLAYER_SPRITE} height={PLAYER_SPRITE} look={topLook(playerLook)} />
        ) : (
          <mesh position-y={PLAYER_HEIGHT / 2} geometry={box(PLAYER_SIZE, PLAYER_HEIGHT, PLAYER_SIZE)} material={litMaterial(playerLook, 'stretch')} />
        )}
      </group>
    </>
  )
}

// Nearest compass side of a heading; exact diagonals face east or west.
function sideOf(yaw: number): Side {
  const f = facingOf(yaw)
  if (Math.abs(f.x) >= Math.abs(f.y) - 1e-9) return f.x > 0 ? 'e' : 'w'
  return f.y > 0 ? 's' : 'n'
}

// The look to draw flat from above.
function topLook(look: Look): Look {
  return look.imageTop ? { ...look, image: look.imageTop } : look
}

// `ceiling` null: open sky.
function TileMesh({ x, y, tile, ceiling, height }: { x: number; y: number; tile: Level['tiles'][string]; ceiling: Look | null; height: number }) {
  if (tile.solid && tile.wall !== false) {
    const side = (s: Side) => litMaterial(tile.faces?.[s] ?? tile, 'grid')
    const top = litMaterial(tile, 'grid')
    // BoxGeometry face order: east, west, top, bottom, south, north.
    return (
      <mesh
        position={[x + 0.5, height / 2, y + 0.5]}
        geometry={box(1, height, 1)}
        material={[side('e'), side('w'), top, top, side('s'), side('n')]}
      />
    )
  }
  return (
    <>
      <mesh
        position={[x + 0.5, 0, y + 0.5]}
        rotation-x={-Math.PI / 2}
        geometry={plane(1, 1)}
        material={tile.water ? waterMaterial(tile.water) : litMaterial(tile, 'grid')}
      />
      {/* Faces down: back-face culling hides it from above. */}
      {ceiling && (
        <mesh
          position={[x + 0.5, height, y + 0.5]}
          rotation-x={Math.PI / 2}
          geometry={plane(1, 1)}
          material={litMaterial(tile.ceiling ?? ceiling, 'grid')}
        />
      )}
    </>
  )
}

function Follow({ playerRef, children }: { playerRef: RefObject<Player>; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(() => ref.current?.position.set(playerRef.current.pos.x, 0, playerRef.current.pos.y))
  return <group ref={ref}>{children}</group>
}

function Blink({ every, children }: { every?: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.visible = blinkOn(clock.elapsedTime, every)
  })
  return <group ref={ref}>{children}</group>
}

// A part that `faces` pivots about its own base to lean toward the player. Its geometry is baked unrotated (blossom leans -Z).
function FacingPart({ part, x, z, playerRef }: { part: ModelPart; x: number; z: number; playerRef: RefObject<Player> }) {
  const ref = useRef<Mesh>(null)
  const bx = x + part.position[0]
  const bz = z + part.position[2]
  useFrame(() => {
    const { pos } = playerRef.current
    if (ref.current) ref.current.rotation.y = Math.atan2(bx - pos.x, bz - pos.y)
  })
  return <mesh ref={ref} position={part.position} geometry={part.geometry} material={litMaterial(part, part.psx ? 'psx' : part.grid ? 'grid' : 'stretch')} />
}

function modelParts(thing: Thing, playerRef: RefObject<Player>) {
  const x = thing.at.x + (thing.size?.x ?? 1) / 2
  const z = thing.at.y + (thing.size?.y ?? 1) / 2
  return thing.model?.map((part, index) => part.faces
    ? <FacingPart key={index} part={part} x={x} z={z} playerRef={playerRef} />
    : <mesh key={index} position={part.position} rotation={part.rotation} geometry={part.geometry} material={litMaterial(part, part.psx ? 'psx' : part.grid ? 'grid' : 'stretch')} />)
}

function CreepingModel({ thing, target, level, things, playerRef, paused }: {
  thing: Thing; target?: Thing; level: Level; things: Thing[]; playerRef: RefObject<Player>; paused: boolean
}) {
  const group = useRef<Group>(null)
  const halfX = (thing.size?.x ?? 1) / 2
  const halfZ = (thing.size?.y ?? 1) / 2
  const bottom = thing.elevation ?? 0
  useFrame(({ camera }, dt) => {
    const mesh = group.current
    if (!mesh) return
    mesh.rotation.y = advanceCreep(level, things, thing, target, playerRef.current.pos, camera, paused ? 0 : dt)
    mesh.position.set(thing.at.x + halfX, bottom, thing.at.y + halfZ)
  })
  return <group ref={group} position={[thing.at.x + halfX, bottom, thing.at.y + halfZ]}>{modelParts(thing, playerRef)}</group>
}

function ThingMesh({ thing, view, playerRef }: { thing: Thing; view: View; playerRef: RefObject<Player> }) {
  const size = thing.size ?? { x: 1, y: 1 }
  const height = thing.height ?? 1
  const bottom = thing.elevation ?? 0
  const x = thing.at.x + size.x / 2
  const z = thing.at.y + size.y / 2
  if (thing.model)
    return <group position={[x, bottom, z]}>{modelParts(thing, playerRef)}</group>
  if (thing.shape === 'trunk') {
    const dx = thing.lean?.x ?? 0
    const dz = thing.lean?.y ?? 0
    return (
      <mesh
        position={[x + dx / 2, bottom + height / 2, z + dz / 2]}
        rotation={[Math.atan2(dz, height), 0, -Math.atan2(dx, Math.hypot(height, dz))]}
        geometry={trunk(Math.min(size.x, size.y), Math.hypot(dx, height, dz))}
        material={litMaterial(thing, 'stretch')}
      />
    )
  }
  if (view === 'top' && (thing.image || thing.imageTop))
    return <Standee x={x} south={thing.at.y + size.y} bottom={bottom} width={size.x} height={size.y} look={topLook(thing)} />
  if (!thing.image)
    return <mesh position={[x, bottom + height / 2, z]} geometry={box(size.x, height, size.y)} material={litMaterial(thing, 'stretch')} />
  return <Sprite x={x} z={z} bottom={bottom} width={size.x} height={height} look={thing} />
}

function Sprite({ x, z, bottom, width, height, look }: { x: number; z: number; bottom: number; width: number; height: number; look: Look }) {
  const ref = useRef<Mesh>(null)
  useFrame(({ camera }) => {
    if (ref.current) ref.current.rotation.y = camera.rotation.y
  })
  return <mesh ref={ref} position={[x, bottom + height / 2, z]} geometry={plane(width, height)} material={litMaterial(look, 'sprite')} />
}

// Top-down sprite, RPG Maker style: stands on the south edge of its footprint, leaning back to face the
// tilted map camera square on, so the image shows undistorted and its top stays inside the footprint.
function Standee({ ref, x, south, bottom, width, height, look }: { ref?: Ref<Mesh>; x: number; south: number; bottom: number; width: number; height: number; look: Look }) {
  return (
    <mesh
      ref={ref}
      position={[x, bottom + (Math.cos(TOP_PITCH) * height) / 2, south - (Math.sin(TOP_PITCH) * height) / 2]}
      rotation-x={-TOP_PITCH}
      geometry={plane(width, height)}
      material={litMaterial(look, 'sprite')}
    />
  )
}
