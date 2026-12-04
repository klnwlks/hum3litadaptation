import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  FrontSide,
  NearestFilter,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three'
import { lightingGlsl, lightingUniforms } from './lighting'
import type { Look } from './types'

export const DEFAULT_FPS = 8
// The adarna film clips (scripts/adarna-footage.sh) are cut at this rate.
export const CLIP_FPS = 12

// stretch: once over the mesh, over the color. grid: once per tile, over the color.
// sprite: once, cut out on alpha, lit as if flat.
// psx: stretch with coarse vertex placement and affine, nearest-neighbor UVs.
export type Mapping = 'stretch' | 'grid' | 'sprite' | 'psx'

const vertexShader = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef PSX
varying float vClipW;
#endif
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
#ifdef PSX
  vClipW = gl_Position.w;
  vUv *= vClipW;
  if (vClipW > 0.05) {
    vec2 grid = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * 60.0;
    gl_Position.xy = floor(gl_Position.xy / vClipW * grid + 0.5) / grid * vClipW;
  }
#endif
}`

const fragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform float uEmission;
uniform sampler2D uImage;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef PSX
varying float vClipW;
#endif

${lightingGlsl}

void main() {
  vec3 n = normalize(vNormal);
  vec4 base = vec4(uColor, 1.0);
#ifdef USE_IMAGE
#ifdef GRID_UV
  // Floors: u east, v north; ceilings flip v to read upright from below. Walls: u to the viewer's right, v up.
  vec2 uv = abs(n.y) > 0.5 ? vec2(vWorld.x, -vWorld.z * n.y) : vec2(dot(vWorld.xz, vec2(n.z, -n.x)), vWorld.y);
#elif defined(PSX)
  vec2 uv = vUv / vClipW;
#else
  vec2 uv = vUv;
#endif
  vec4 image = texture2D(uImage, uv);
#ifdef SPRITE
  if (image.a < 0.5) discard;
  base = image;
#else
  base.rgb = mix(uColor, image.rgb, image.a);
#endif
#endif
#ifdef SPRITE
  n = vec3(0.0, 1.0, 0.0);
#endif
  // Nudge inward so wall faces sample their own (blocked) cell.
  vec2 tile = vWorld.xz - n.xz * 0.01;
#ifdef GLOW
  gl_FragColor = vec4(base.rgb, 1.0);
#else
#ifdef GRID_UV
  bool onThing = false;
#else
  bool onThing = true;
#endif
  gl_FragColor = vec4(fogged(base.rgb * (lightAt(tile, vWorld.y, n, onThing) + uEmission), vWorld.xz), 1.0);
#endif
}`

const loader = new TextureLoader()
const materials = new Map<string, ShaderMaterial>()
const animated: { material: ShaderMaterial; frames: Texture[]; fps: number }[] = []

// Call once per frame.
export function animateMaterials(seconds: number) {
  for (const a of animated) a.material.uniforms.uImage.value = a.frames[Math.floor(seconds * a.fps) % a.frames.length]
}

// Cached forever: looks are few.
export function litMaterial(look: Look, mapping: Mapping): ShaderMaterial {
  const urls = look.image === undefined ? [] : [look.image].flat()
  const fps = look.fps ?? DEFAULT_FPS
  const emission = look.emission ?? 0
  const key = `${look.color}|${urls.join(',')}|${fps}|${mapping}|${look.glow ?? false}|${emission}`
  const cached = materials.get(key)
  if (cached) return cached
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { ...lightingUniforms, uColor: { value: new Color(look.color) }, uImage: { value: null }, uEmission: { value: emission } },
    defines: {
      ...(mapping === 'grid' ? { GRID_UV: '' } : mapping === 'sprite' ? { SPRITE: '' } : {}),
      ...(mapping === 'psx' ? { PSX: '' } : {}),
      ...(look.glow ? { GLOW: '' } : {}),
    },
    side: mapping === 'sprite' ? DoubleSide : FrontSide,
  })
  // Color until every frame has loaded; any failure keeps the color.
  Promise.all(urls.map((url) => loader.loadAsync(url)))
    .then((frames) => {
      if (frames.length === 0) return
      for (const texture of frames) {
        texture.colorSpace = SRGBColorSpace
        texture.magFilter = NearestFilter
        if (mapping === 'psx') {
          texture.minFilter = NearestFilter
          texture.generateMipmaps = false
        }
        texture.wrapS = texture.wrapT = RepeatWrapping
      }
      material.uniforms.uImage.value = frames[0]
      material.defines.USE_IMAGE = ''
      material.needsUpdate = true
      if (frames.length > 1) animated.push({ material, frames, fps })
    })
    .catch(() => console.warn(`image '${urls.join(', ')}' failed to load; drawing its color instead`))
  materials.set(key, material)
  return material
}

const boxes = new Map<string, BoxGeometry>()
const planes = new Map<string, PlaneGeometry>()
const trunks = new Map<string, CylinderGeometry>()

export function trunk(width: number, height: number): CylinderGeometry {
  const key = `${width},${height}`
  let geometry = trunks.get(key)
  if (!geometry) trunks.set(key, (geometry = new CylinderGeometry(width * 0.28, width * 0.46, height, 9).rotateY(Math.PI)))
  return geometry
}

export function box(x: number, y: number, z: number): BoxGeometry {
  const key = `${x},${y},${z}`
  let geometry = boxes.get(key)
  if (!geometry) boxes.set(key, (geometry = new BoxGeometry(x, y, z)))
  return geometry
}

export function plane(x: number, y: number): PlaneGeometry {
  const key = `${x},${y}`
  let geometry = planes.get(key)
  if (!geometry) planes.set(key, (geometry = new PlaneGeometry(x, y)))
  return geometry
}
