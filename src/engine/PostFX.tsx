import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import {
  Color,
  HalfFloatType,
  LinearSRGBColorSpace,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three'
import type { PerceptionFrame } from './perception'
import type { Effects } from './types'

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const fragmentShader = /* glsl */ `
uniform sampler2D tScene;
uniform float uTime;
uniform float uVignette;
uniform float uGrain;
uniform float uScanlines;
uniform float uAberration;
uniform float uWobble;
uniform float uDither;
uniform float uDesaturate;
uniform float uBloom;
uniform vec3 uTint;
uniform float uTintAmount;
uniform float uBleed;
uniform float uLid;
uniform float uEcho;
uniform float uSlash;
uniform float uSleep;
uniform float uDimming;
uniform vec2 uTexel;
// 1: opaque output. 0: keep the scene's alpha, so the full-resolution sky canvas shows through the openings.
uniform float uOpaque;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i.y * 4 + i.x]) + 0.5) / 16.0;
}

void main() {
  vec2 uv = vUv;
  uv.x += sin(uv.y * 18.0 + uTime * 2.1) * 0.006 * uWobble;
  uv.y += sin(uv.x * 13.0 + uTime * 1.3) * 0.004 * uWobble;
  // The cut: one diagonal stroke across the frame (drawn near the end), a flinch across it, and a split that settles.
  vec2 sdir = normalize(vec2(1.0, -0.62));
  vec2 snorm = vec2(-sdir.y, sdir.x);
  float slash3 = uSlash * uSlash * uSlash;
  uv += snorm * 0.018 * slash3;

  vec2 split = (uv - 0.5) * (0.012 * uAberration + 0.05 * slash3);
  vec3 c = vec3(texture2D(tScene, uv + split).r, texture2D(tScene, uv).g, texture2D(tScene, uv - split).b);
  // The late wake-up leaves a displaced edge instead of a clean picture.
  if (uEcho > 0.0) {
    vec2 offset = vec2(0.012, -0.006) * (0.6 + uEcho);
    c = mix(c, texture2D(tScene, uv + offset).rgb, uEcho * 0.42);
  }
  // Bloom: bright light bleeds into a ring of 12 taps, 3 and 7 pixels out; low threshold, since scenes are dark.
  if (uBloom > 0.0) {
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 0.5236;
      vec2 o = vec2(cos(a), sin(a)) * uTexel * (mod(float(i), 2.0) == 0.0 ? 3.0 : 7.0);
      glow += max(texture2D(tScene, uv + o).rgb - 0.08, 0.0);
    }
    c += glow * (uBloom / 6.0);
  }
  // Target holds linear color; effects act on display values.
  c = linearToOutputTexel(vec4(c, 1.0)).rgb;
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(luma), uDesaturate);
  // Tint: a color filter at the tint's hue (brightest channel kept at 1), so darks stay dark.
  c = mix(c, c * uTint / max(max(uTint.r, uTint.g), max(uTint.b, 0.001)), uTintAmount);
  // Bleed: veins of red creep in from the edges on a slow pulse, and the rest of the picture warms toward red.
  if (uBleed > 0.0) {
    vec2 p = vUv - 0.5;
    float pulse = pow(0.5 + 0.5 * sin(uTime * 4.2), 6.0);
    float veins = 0.5 + 0.5 * sin(atan(p.y, p.x) * 21.0 + sin(length(p) * 37.0 - uTime * 0.7) * 2.0);
    float reach = 0.62 - 0.4 * uBleed - 0.03 * pulse * uBleed;
    float edge = smoothstep(reach, reach + 0.18, length(p) + 0.05 * veins);
    c = mix(c, c * vec3(1.0 + 0.4 * uBleed, 1.0 - 0.45 * uBleed, 1.0 - 0.45 * uBleed), uBleed);
    c = mix(c, vec3(0.32, 0.0, 0.02), edge * min(1.0, uBleed * 1.4));
  }
  if (uSlash > 0.003) {
    vec2 q = vUv - 0.5;
    float along = dot(q, sdir) / 1.05 + 0.5;
    float across = abs(dot(q, snorm));
    // The stroke travels across in the first moments, then holds and thins as it fades.
    float drawn = smoothstep(0.0, 0.05, min(1.0, (1.0 - uSlash) * 2.4) - along + 0.05);
    float width = 0.002 + 0.004 * uSlash;
    float line = (1.0 - smoothstep(width * 0.4, width, across)) * drawn;
    float glow = (1.0 - smoothstep(0.0, 0.06, across)) * drawn;
    vec3 hot = mix(vec3(0.85, 0.05, 0.08), vec3(1.0, 0.92, 0.9), uSlash * uSlash);
    c += hot * (line * uSlash + glow * 0.18 * uSlash * uSlash);
    c = mix(c, c * vec3(1.0, 0.7, 0.7), 0.4 * uSlash);
  }

  c *= 1.0 - uScanlines * 0.5 * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - 0.5) * 0.25 * uGrain;
  c *= 1.0 - (uVignette + (1.0 - uVignette) * uSleep * 0.88) * smoothstep(0.25 - 0.18 * uSleep, 0.75 - 0.14 * uSleep, distance(vUv, vec2(0.5)));
  // Ordered dither down to 32..2 levels per channel.
  if (uDither > 0.0) {
    float steps = mix(31.0, 1.0, uDither);
    c = floor(clamp(c, 0.0, 1.0) * steps + bayer4(gl_FragCoord.xy)) / steps;
  }
  c *= 1.0 - uDimming;
  if (uLid > 0.0) {
    vec2 p = abs(vUv - 0.5);
    float edge = p.y + 0.6 * p.x * p.x;
    float aperture = mix(0.68, -0.08, uLid);
    c *= 1.0 - smoothstep(aperture - 0.065, aperture + 0.065, edge);
  }
  float a = max(uOpaque, texture2D(tScene, vUv).a);
  gl_FragColor = vec4(c * a, a);
}`

const drawingBuffer = new Vector2()

type Pass = {
  target: WebGLRenderTarget
  material: ShaderMaterial
  quad: Mesh<PlaneGeometry, ShaderMaterial>
  scene: Scene
  camera: OrthographicCamera
}

function createPass(): Pass {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      tScene: { value: target.texture },
      uTime: { value: 0 },
      uVignette: { value: 0 },
      uGrain: { value: 0 },
      uScanlines: { value: 0 },
      uAberration: { value: 0 },
      uSlash: { value: 0 },
      uWobble: { value: 0 },
      uDither: { value: 0 },
      uDesaturate: { value: 0 },
      uBloom: { value: 0 },
      uTint: { value: new Color() },
      uTintAmount: { value: 0 },
      uBleed: { value: 0 },
      uLid: { value: 0 },
      uEcho: { value: 0 },
      uSleep: { value: 0 },
      uDimming: { value: 0 },
      uTexel: { value: new Vector2() },
      uOpaque: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  return { target, material, quad, scene: new Scene().add(quad), camera: new OrthographicCamera() }
}

export function PostFX({ effects, senses, sky }: { effects: Effects; senses: RefObject<PerceptionFrame | null>; sky: boolean }) {
  const passRef = useRef<Pass | null>(null)

  useEffect(() => {
    const pass = createPass()
    passRef.current = pass
    return () => {
      passRef.current = null
      pass.target.dispose()
      pass.material.dispose()
      pass.quad.geometry.dispose()
    }
  }, [])

  // Priority 1 replaces R3F's own render.
  useFrame(({ gl, scene, camera, clock }) => {
    const pass = passRef.current
    if (!pass) return
    gl.getDrawingBufferSize(drawingBuffer)
    if (pass.target.width !== drawingBuffer.x || pass.target.height !== drawingBuffer.y)
      pass.target.setSize(drawingBuffer.x, drawingBuffer.y)
    gl.setRenderTarget(pass.target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)

    const u = pass.material.uniforms
    u.uTime.value = clock.elapsedTime
    u.uVignette.value = effects.vignette ?? 0
    u.uGrain.value = effects.grain ?? 0
    u.uScanlines.value = effects.scanlines ?? 0
    u.uAberration.value = effects.aberration ?? 0
    u.uWobble.value = effects.wobble ?? 0
    u.uDither.value = effects.dither ?? 0
    u.uDesaturate.value = effects.desaturate ?? 0
    u.uBloom.value = effects.bloom ?? 0
    // The shader grades in display space, so take the CSS color's numbers as they are.
    u.uTint.value.setStyle(effects.tint?.color ?? '#ffffff', LinearSRGBColorSpace)
    u.uTintAmount.value = effects.tint?.amount ?? 0
    const frame = senses.current!
    u.uBleed.value = Math.min(1, (effects.bleed ?? 0) + 0.3 * frame.fresh)
    u.uLid.value = frame.lid
    u.uEcho.value = frame.echo
    u.uSlash.value = frame.slash
    u.uSleep.value = frame.load
    u.uDimming.value = effects.dimming ?? 0
    u.uOpaque.value = sky ? 0 : 1
    u.uTexel.value.set(1 / drawingBuffer.x, 1 / drawingBuffer.y)
    gl.render(pass.scene, pass.camera)
  }, 1)

  return null
}
