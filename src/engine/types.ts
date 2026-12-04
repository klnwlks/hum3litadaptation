import type { BufferGeometry } from 'three'

// Map units are tiles, y grows south. In 3D, tile (x, y) is world (x, height, y).
export type Vec = { x: number; y: number }

export type View = 'top' | '3d'

export type FlagValue = boolean | number | string
export type Flags = Readonly<Record<string, FlagValue>>

export interface State {
  flags: Flags
  // Flips at the midpoint of the camera tilt.
  view: View
}

export type Cond = (state: State) => boolean

export type Dyn<T> = T | ((state: State) => T)

export interface Ctx {
  // Includes changes made earlier in the same callback.
  state: State
  set(flag: string, value: FlagValue): void
  goto(level: string, at?: Vec): void
  // Moves the player `by` tiles and turns `turn` radians at once: no fade, for seamless loops.
  shift(by: Vec, turn?: number): void
  play(src: string, volume?: number): void
  // Forces the camera to tilt to `view`, even if the player is mid-tilt.
  view(view: View): void
  // Covers the whole screen (under any dialogue) until cleared; with `seconds`, clears itself. No args clears.
  image(frames?: Frames, seconds?: number): void
  // Hard-blinks the whole screen `times` times (default 1), default white.
  flash(color?: string, times?: number): void
  // Replaces any open dialogue.
  say(lines: Lines): void
  // Waits for open dialogue to close; `fn` gets the ctx current when it runs.
  wait(seconds: number, fn: (ctx: Ctx) => void): void
}

// Picking a choice replaces the rest of the conversation; its `after` runs before the thing's.
export interface Choice {
  text: string
  requires?: Cond
  lines?: Lines
  after?: (ctx: Ctx) => void
}

// A list of images loops at 8 fps.
export type Frames = string | string[]

// `full` stretches `image` over the whole screen instead of 60% of its height.
// No `text` and no choices: no text box, just the image (and a pause arrow) until the player advances.
export type Line =
  | string
  | { speaker?: string; portrait?: Frames; image?: Frames; fps?: number; full?: boolean; sound?: string; text?: string; choices?: Choice[] }
export type Lines = Dyn<Line[]>

export interface Sound {
  src: string
  volume?: number
}

export interface Emitter extends Sound {
  radius?: number
  // Foreground voices bypass the drowsiness filter on the world.
  clear?: boolean
}

// Image draws over color on tiles and boxes, cut out on sprites; color shows until it loads.
export interface Look {
  color: string
  image?: Frames
  // Replaces `image` in the top-down view.
  imageTop?: Frames
  // Default 8.
  fps?: number
  // Full color regardless of light and fog: a beacon visible from anywhere.
  glow?: boolean
  // Adds the surface's own color to its lighting, while keeping fog and shadows.
  emission?: number
}

export type Side = 'n' | 'e' | 's' | 'w'

// The player's look. With `walk`, the top-down sprite turns to the side he faces (diagonals face east or west):
// frame 0 while standing, the rest cycling only while he walks, two frames to each footstep. `walk` replaces `image`.
export interface PlayerLook extends Look {
  walk?: Record<Side, string[]>
}

// A floor that is water: rolling waves that reflect `sky` at grazing angles, show `color` looking down,
// and glint toward the sun. `sun.at` is a tile position, `sun.height` in tiles; `waves` scales the swell (default 1).
export interface Water {
  color: string
  sky: string
  // With `follow`, `sun.at` is an offset from the player, so the glints keep pointing at a sun that never nears.
  sun?: { at: Vec; height: number; color: string; follow?: boolean }
  waves?: number
}

export interface Tile extends Look {
  solid?: boolean
  faces?: Partial<Record<Side, Look>>
  // A solid tile drawn as ground, e.g. the unwalkable forest beyond a path.
  wall?: false
  ceiling?: Look
  // Drawn as water instead of `color`/`image` (walkable unless `solid`; a solid tile ignores it).
  water?: Water
  // Footstep sound while walking on this tile; a list picks a variant per step.
  step?: string | string[]
}

export interface Light {
  color?: string
  intensity?: number
  // Max 30: shadow rays stop after 64 tiles.
  radius?: number
  flicker?: number
  // Seconds on, then the same off, hard cuts.
  blink?: number
}

export interface Lighting {
  // 1 = unshaded.
  ambient?: number
  ambientColor?: string
  player?: Light
}

// Fades to `color` (default black) by `distance` tiles from the player.
export interface Fog {
  color?: string
  distance: number
}

// Each 0 to 1.
export interface Effects {
  vignette?: number
  grain?: number
  scanlines?: number
  aberration?: number
  wobble?: number
  dither?: number
  // 1 = grayscale; negative oversaturates.
  desaturate?: number
  // Bright light bleeds into its surroundings.
  bloom?: number
  // A color filter toward `color`'s hue: whites take the hue, darks stay dark.
  tint?: { color: string; amount: number }
  // Red seeps in from the edges in veins, throbbing like a pulse; near 1 the whole picture runs red.
  bleed?: number
  // Global exposure loss after grading, including sky and bloom.
  dimming?: number
}

export interface Perception {
  drowsiness: number
  cuts: number
  fracture: number
}

export interface ModelPart extends Look {
  geometry: BufferGeometry
  position: [number, number, number]
  rotation?: [number, number, number]
  // Turns about its own base each frame so a blossom leans toward the player. Bake it unrotated.
  faces?: true
  psx?: true
  // Textured in world space like a wall tile, so infill blends into the surrounding walls.
  grid?: true
}

export interface Thing extends Look {
  // `pickup`/`door` use it as a flag name: keep those unique across levels.
  id: string
  at: Vec
  size?: Vec
  height?: number
  elevation?: number
  // Meshes in tile units relative to the footprint center and base elevation.
  model?: readonly ModelPart[]
  // A tapered, textured trunk within the thing's existing footprint.
  shape?: 'trunk'
  // For a trunk: offset of its top from its base, in tiles.
  lean?: Vec
  // Seconds visible, then the same hidden, hard cuts. Visual only: it still collides and interacts.
  blink?: number
  // `at` is an offset from the player and it moves with him, like a sun at infinity. Meant for non-solid scenery.
  follow?: boolean
  solid?: boolean
  // Every `every` seconds it jumps (no tweening) to the next tile in [at, ...to], looping. Pauses during dialogue;
  // a solid thing skips a jump that would land on the player.
  patrol?: { every: number; to: Vec[] }
  // A model that creeps along floor waypoints and turns toward another thing, only outside the camera's view.
  creep?: { toward: string; via: readonly Vec[] }
  // Hidden things don't render, collide, light, sound, or interact.
  shown?: Cond
  lines: Lines
  // Runs as the player interacts, before the conversation opens (even an empty one).
  before?: (ctx: Ctx) => void
  after?: (ctx: Ctx) => void
  light?: Dyn<Light | undefined>
  sound?: Dyn<Emitter | undefined>
}

// Fires `enter` each time the player walks into the area while `when` holds.
export interface Trigger {
  at: Vec
  size?: Vec
  when?: Cond
  enter: (ctx: Ctx) => void
}

export interface Level {
  id: string
  // Shown as a banner on entering.
  name?: string
  map: string[]
  tiles: Record<string, Tile>
  spawn: Vec
  things: Thing[]
  // Locks the camera: entering tilts to it and the view key does nothing.
  view?: View
  enter?: Lines
  lighting?: Dyn<Lighting>
  effects?: Dyn<Effects>
  perception?: Dyn<Perception>
  // `height` is also the wall height, sky or not.
  ceiling?: Look & { height?: number }
  // Open sky in this color instead of a ceiling (3D only; top-down keeps the black void).
  sky?: string
  // Cube background, faces +x, -x, +y, -y, +z, -z. Seen only where the walls leave an opening.
  skybox?: readonly [string, string, string, string, string, string]
  ambience?: Dyn<Sound | undefined>
  // Looping score beside the ambience. A new src crossfades in; the same src carries on across levels.
  music?: Dyn<Sound | undefined>
  // Soften the score near a point in world coordinates without starting the loop over.
  musicFocus?: { at: Vec; radius: number; rate: number; gain: number }
  // A second score played against `music`, above the world's muffling; cuts do not drag it. Same fades as `music`.
  counter?: Dyn<Sound | undefined>
  fog?: Dyn<Fog | undefined>
  triggers?: Trigger[]
  // Runs on the cut key while no dialogue or menu is open.
  cut?: (ctx: Ctx) => void
}
