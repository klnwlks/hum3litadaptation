import { Color, FrontSide, ShaderMaterial, Vector2, Vector3 } from 'three'
import { lightingGlsl, lightingUniforms } from './lighting'
import type { Water } from './types'

// Seconds, advanced once per frame by the world.
export const waterTime = { value: 0 }
// Tiles the player has been silently moved by (`ctx.shift`), negated: the swells keep their look around him instead of popping.
export const waterShift = { value: new Vector2() }

const vertexShader = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

// The surface stays flat; only its normal moves. Eight directional swells, long and slow down to short and quick,
// tilt the normal. Looking across the water, Fresnel hands it to the sky's reflection; looking down, you see
// the body color under the level's light. Sun glints are the reflected view ray meeting the sun: the short
// ripples break them into glitter, which gathers into a path toward the sun on its own.
const fragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSky;
uniform vec3 uSunPos;
uniform vec3 uSunColor;
uniform float uSunPeriod;
uniform float uWaves;
uniform float uTime;
uniform vec2 uShift;
varying vec3 vWorld;

${lightingGlsl}

vec2 swell(vec2 p, vec2 dir, float freq, float amp, float speed) {
  vec2 d = normalize(dir);
  return d * freq * amp * cos(dot(d, p) * freq + uTime * speed);
}

void main() {
  vec2 p = vWorld.xz;
  vec2 q = p + uShift;
  vec2 slope = swell(q, vec2(1.0, 0.3), 1.3, 0.05, 1.1)
    + swell(q, vec2(-0.4, 1.0), 2.1, 0.035, 1.6)
    + swell(q, vec2(0.7, -0.6), 3.7, 0.02, 2.3)
    + swell(q, vec2(-0.9, -0.2), 6.3, 0.012, 3.1)
    + swell(q, vec2(0.2, 0.9), 11.0, 0.006, 4.7)
    + swell(q, vec2(-0.5, 0.7), 17.0, 0.004, 6.0)
    + swell(q, vec2(0.9, 0.5), 29.0, 0.0025, 7.3)
    + swell(q, vec2(-0.3, -1.0), 41.0, 0.0018, 8.9);
  vec3 n = normalize(vec3(-slope.x * uWaves, 1.0, -slope.y * uWaves));
  vec3 v = normalize(cameraPosition - vWorld);
  float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 body = uColor * lightAt(p, vec3(0.0, 1.0, 0.0));
  vec3 color = mix(body, uSky, fresnel);
  vec3 sunPos = uSunPos;
  if (uSunPeriod > 0.0) sunPos.x += uSunPeriod * floor((vWorld.x - uSunPos.x) / uSunPeriod + 0.5);
  vec3 toSun = normalize(sunPos - vWorld);
  float glint = pow(max(dot(reflect(-v, n), toSun), 0.0), 900.0);
  color += uSunColor * glint * 3.0;
  gl_FragColor = vec4(fogged(color, p), 1.0);
}`

const materials = new Map<string, ShaderMaterial>()

// Cached forever: water looks are few.
export function waterMaterial(water: Water): ShaderMaterial {
  const key = JSON.stringify(water)
  const cached = materials.get(key)
  if (cached) return cached
  const sun = water.sun
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...lightingUniforms,
      uColor: { value: new Color(water.color) },
      uSky: { value: new Color(water.sky) },
      uSunPos: { value: sun ? new Vector3(sun.at.x, sun.height, sun.at.y) : new Vector3() },
      uSunColor: { value: new Color(sun?.color ?? '#000000') },
      uSunPeriod: { value: sun?.period ?? 0 },
      uWaves: { value: water.waves ?? 1 },
      uTime: waterTime,
      uShift: waterShift,
    },
    side: FrontSide,
  })
  materials.set(key, material)
  return material
}
