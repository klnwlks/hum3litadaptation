import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, type RefObject } from 'react'
import { Color, DataTexture, Euler, Matrix4, NearestFilter, RGBAFormat, Vector2, Vector3, Vector4 } from 'three'
import { blinkOn, PLAYER_HEIGHT, resolve, type Player } from './level'
import type { Level, Light, ModelPart, State, Thing, Vec } from './types'

export const MAX_LIGHTS = 16
// Occupancy cells per tile edge, so things shadow with their own outline rather than whole tiles.
const SHADOW_RES = 4
// Blocker tops are stored in steps of 1/HEIGHT_STEPS tile; 255 means unbounded (walls).
const HEIGHT_STEPS = 32

type PlacedLight = { at: Vec; height: number; light: Light }
type Block = (x: number, y: number, owner: number, top: number) => void

const partMatrix = new Matrix4()
const partEuler = new Euler()
const corners = [new Vector3(), new Vector3(), new Vector3()]

// Fills the cells under each triangle's top-down projection; its vertices always count, so parts thinner
// than a cell still shadow.
function footprint(part: ModelPart, cx: number, cy: number, base: number, owner: number, block: Block) {
  partMatrix.makeRotationFromEuler(partEuler.set(...(part.rotation ?? [0, 0, 0]))).setPosition(cx + part.position[0], base + part.position[1], cy + part.position[2])
  const position = part.geometry.getAttribute('position')
  const index = part.geometry.index
  const count = index ? index.count : position.count
  const [a, b, c] = corners
  for (let k = 0; k + 2 < count; k += 3) {
    corners.forEach((p, j) => p.fromBufferAttribute(position, index ? index.getX(k + j) : k + j).applyMatrix4(partMatrix))
    const top = Math.max(a.y, b.y, c.y)
    for (const p of corners) p.multiplyScalar(SHADOW_RES)
    for (const p of corners) block(Math.floor(p.x), Math.floor(p.z), owner, top)
    const area = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
    if (area === 0) continue
    const edge = (p: Vector3, q: Vector3, x: number, z: number) => ((q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x)) * area >= 0
    for (let y = Math.floor(Math.min(a.z, b.z, c.z)); y < Math.max(a.z, b.z, c.z); y++)
      for (let x = Math.floor(Math.min(a.x, b.x, c.x)); x < Math.max(a.x, b.x, c.x); x++)
        if (edge(b, c, x + 0.5, y + 0.5) && edge(c, a, x + 0.5, y + 0.5) && edge(a, b, x + 0.5, y + 0.5)) block(x, y, owner, top)
  }
}

// Red where light is blocked; green names the blocking thing (0 for walls) so it never shadows itself; blue is
// the blocker's top, so low things cast short shadows. Emitters are left out so lamps don't shadow themselves.
function occupancy(level: Level, things: Thing[], state: State): DataTexture {
  const width = level.map[0].length * SHADOW_RES
  const height = level.map.length * SHADOW_RES
  const data = new Uint8Array(width * height * 4)
  const block: Block = (x, y, owner, top) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return
    const i = (y * width + x) * 4
    data[i] = 255
    data[i + 1] = owner
    data[i + 2] = Math.max(data[i + 2], top === Infinity ? 255 : Math.min(Math.ceil(top * HEIGHT_STEPS), 254))
  }
  const fill = (x0: number, y0: number, x1: number, y1: number, owner: number, top: number) => {
    for (let y = Math.floor(y0 * SHADOW_RES); y < Math.ceil(y1 * SHADOW_RES); y++)
      for (let x = Math.floor(x0 * SHADOW_RES); x < Math.ceil(x1 * SHADOW_RES); x++) block(x, y, owner, top)
  }
  things.forEach((t, i) => {
    // Creeping models are not baked into the static shadow map.
    if (t.creep || !(t.solid ?? true) || (t.light && resolve(t.light, state))) return
    const owner = (i % 255) + 1
    const size = t.size ?? { x: 1, y: 1 }
    const base = t.elevation ?? 0
    if (t.model) for (const part of t.model) footprint(part, t.at.x + size.x / 2, t.at.y + size.y / 2, base, owner, block)
    else fill(t.at.x, t.at.y, t.at.x + size.x, t.at.y + size.y, owner, base + (t.height ?? 1))
  })
  // Walls last, so they win over things overlapping them.
  level.map.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (level.tiles[row[x]].solid) fill(x, y, x + 1, y + 1, 0, Infinity)
  })
  const texture = new DataTexture(data, width, height, RGBAFormat)
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.needsUpdate = true
  return texture
}

function thingLights(things: Thing[], state: State): PlacedLight[] {
  const placed: PlacedLight[] = []
  for (const t of things) {
    const light = t.light && resolve(t.light, state)
    if (!light) continue
    const size = t.size ?? { x: 1, y: 1 }
    // Lamps shine from their top.
    placed.push({ at: { x: t.at.x + size.x / 2, y: t.at.y + size.y / 2 }, height: (t.elevation ?? 0) + (t.height ?? 1), light })
  }
  return placed
}

const flickerScale = (flicker: number): number =>
  flicker > 0 && Math.random() < flicker * 0.2 ? 1 - flicker * Math.random() : 1

// Shared by reference with every lit material.
export const lightingUniforms = {
  tMap: { value: null as DataTexture | null },
  uMapSize: { value: new Vector2() },
  uAmbient: { value: new Color() },
  uLightCount: { value: 0 },
  uLightPos: { value: Array.from({ length: MAX_LIGHTS }, () => new Vector4()) },
  uLightColor: { value: Array.from({ length: MAX_LIGHTS }, () => new Vector3()) },
  uEye: { value: new Vector2() },
  uFogColor: { value: new Color() },
  uFogDistance: { value: 0 },
}

const scratchColor = new Color()

export function useLighting(level: Level, things: Thing[], state: State, playerRef: RefObject<Player>) {
  const lighting = level.lighting ? resolve(level.lighting, state) : {}
  const fog = level.fog ? resolve(level.fog, state) : undefined
  const placed = thingLights(things, state)
  const map = useMemo(() => occupancy(level, things, state), [level, things, state])
  useEffect(() => () => map.dispose(), [map])

  useFrame(({ clock }) => {
    const u = lightingUniforms
    u.tMap.value = map
    u.uMapSize.value.set(map.image.width, map.image.height)
    u.uAmbient.value.set(lighting.ambientColor ?? '#ffffff').multiplyScalar(lighting.ambient ?? 1)
    const lights = lighting.player ? [{ at: playerRef.current.pos, height: PLAYER_HEIGHT, light: lighting.player }, ...placed] : placed
    const count = Math.min(lights.length, MAX_LIGHTS)
    for (let i = 0; i < count; i++) {
      const { at, height, light } = lights[i]
      scratchColor.set(light.color ?? '#ffffff').multiplyScalar(blinkOn(clock.elapsedTime, light.blink) ? (light.intensity ?? 1) * flickerScale(light.flicker ?? 0) : 0)
      u.uLightPos.value[i].set(at.x, at.y, height, light.radius ?? 4)
      u.uLightColor.value[i].set(scratchColor.r, scratchColor.g, scratchColor.b)
    }
    u.uLightCount.value = count
    const { pos } = playerRef.current
    u.uEye.value.set(pos.x, pos.y)
    u.uFogColor.value.set(fog?.color ?? '#000000')
    u.uFogDistance.value = fog?.distance ?? 0
  })
}

// Lights fall off by flat distance (height ignored). Rays walk the occupancy grid (DDA), skipping their start
// cell and the fragment's own thing, and pass over blockers lower than the ray; a wall is tested from its
// tile's point nearest the light so wall faces light evenly.
export const lightingGlsl = /* glsl */ `
#define MAX_LIGHTS ${MAX_LIGHTS}
uniform sampler2D tMap;
uniform ivec2 uMapSize; // occupancy cells
uniform vec3 uAmbient;
uniform int uLightCount;
uniform vec4 uLightPos[MAX_LIGHTS]; // xy: tile position, z: height, w: radius
uniform vec3 uLightColor[MAX_LIGHTS]; // linear color * intensity
uniform vec2 uEye;
uniform vec3 uFogColor;
uniform float uFogDistance; // 0 = off

vec3 fogged(vec3 color, vec2 tile) {
  if (uFogDistance <= 0.0) return color;
  return mix(color, uFogColor, smoothstep(0.0, uFogDistance, distance(tile, uEye)));
}

#define SHADOW_RES ${SHADOW_RES}.0

// x: blocked, y: owning thing (0 for walls), z: top in tiles
vec3 occupant(ivec2 cell) {
  if (any(lessThan(cell, ivec2(0))) || any(greaterThanEqual(cell, uMapSize))) return vec3(1.0, 0.0, 1e9);
  vec3 o = texelFetch(tMap, cell, 0).rgb;
  return vec3(o.xy, o.z > 0.999 ? 1e9 : o.z * 255.0 / ${HEIGHT_STEPS}.0);
}

// Positions in tiles, \`z\` rising linearly from \`from\` to \`to\`; cells owned by \`self\` (if nonzero) don't block.
float visible(vec2 from, vec2 to, vec2 z, float self) {
  from *= SHADOW_RES;
  to *= SHADOW_RES;
  vec2 d = to - from;
  ivec2 cell = ivec2(floor(from));
  ivec2 stepDir = ivec2(sign(d));
  vec2 tDelta = 1.0 / max(abs(d), vec2(1e-5));
  vec2 frac = from - floor(from);
  vec2 tMax = vec2(d.x < 0.0 ? frac.x : 1.0 - frac.x, d.y < 0.0 ? frac.y : 1.0 - frac.y) * tDelta;
  for (int i = 0; i < ${64 * SHADOW_RES}; i++) {
    // Ends by distance: a light on a cell corner can be passed diagonally, never matched by cell.
    float enter = min(tMax.x, tMax.y);
    if (enter >= 1.0) return 1.0;
    if (tMax.x < tMax.y) {
      tMax.x += tDelta.x;
      cell.x += stepDir.x;
    } else {
      tMax.y += tDelta.y;
      cell.y += stepDir.y;
    }
    vec3 o = occupant(cell);
    // The ray's lowest point over this cell: where it enters if rising, where it leaves if falling.
    float low = mix(z.x, z.y, z.y > z.x ? enter : min(min(tMax.x, tMax.y), 1.0));
    if (o.x > 0.5 && low < o.z && (self == 0.0 || abs(o.y - self) > 0.5 / 255.0)) return 0.0;
  }
  return 1.0;
}

// \`onThing\`: the fragment is a thing's surface, so its own cells don't shadow it. Ground and walls get no such
// pass: the cells a thing claims round outward, and floor inside them must still fall in the thing's shadow.
vec3 lightAt(vec2 tile, float height, vec3 normal, bool onThing) {
  vec3 sum = uAmbient;
  vec3 own = occupant(ivec2(floor(tile * SHADOW_RES)));
  bool inWall = own.x > 0.5 && own.y == 0.0;
  float self = onThing && own.x > 0.5 ? own.y : 0.0;
  vec2 cell = floor(tile);
  bool upright = abs(normal.y) < 0.5;
  for (int i = 0; i < MAX_LIGHTS; i++) {
    if (i >= uLightCount) break;
    vec2 light = uLightPos[i].xy;
    float dist = distance(tile, light);
    if (dist >= uLightPos[i].w) continue;
    float facing = upright ? max(dot(normal.xz, (light - tile) / max(dist, 1e-4)), 0.0) : 1.0;
    if (facing <= 0.0) continue;
    float falloff = 1.0 - dist / uLightPos[i].w;
    vec2 from = inWall ? clamp(light, cell + 0.001, cell + 0.999) : tile;
    sum += uLightColor[i] * falloff * falloff * facing * visible(from, light, vec2(height, uLightPos[i].z), self);
  }
  // Wall tops read lighter than their sides, so walls look like solid blocks from above.
  if (inWall && normal.y > 0.5) sum = sum * 1.8 + 0.05;
  return sum;
}
`
