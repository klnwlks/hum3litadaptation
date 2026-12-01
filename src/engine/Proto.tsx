// THROWAWAY: preview of option B (extruded sprite) and D (sprite stacking). Delete with its <Proto /> in World.tsx.
import { useMemo } from 'react'
import { BoxGeometry, CanvasTexture, Color, DoubleSide, InstancedMesh, MeshLambertMaterial, NearestFilter, Object3D, SRGBColorSpace } from 'three'

const PX = 0.04
const CHAIR = [
  '.WWWWWWWWWW.',
  '.WDDWDDWDDW.',
  '.WDDWDDWDDW.',
  '.WDDWDDWDDW.',
  '.WWWWWWWWWW.',
  '.WwwwwwwwwW.',
  'WWWWWWWWWWWW',
  '.WWWWWWWWWW.',
  '.WW......WW.',
  '.WW......WW.',
  '.WW......WW.',
  '.WW......WW.',
  '.WW......WW.',
  '.WW......WW.',
  '.WW......WW.',
  '.DD......DD.',
]
const PALETTE: Record<string, string> = { W: '#b8743a', w: '#d89a55', D: '#5a3418' }
const DEPTH = 3 // voxels of thickness

function ExtrudedChair({ x, z }: { x: number; z: number }) {
  const mesh = useMemo(() => {
    const cells: { x: number; y: number; c: string }[] = []
    CHAIR.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && cells.push({ x, y, c: PALETTE[ch] })))
    const m = new InstancedMesh(new BoxGeometry(PX, PX, PX), new MeshLambertMaterial(), cells.length * DEPTH)
    const o = new Object3D()
    let i = 0
    for (const cell of cells)
      for (let d = 0; d < DEPTH; d++) {
        o.position.set((cell.x - CHAIR[0].length / 2 + 0.5) * PX, (CHAIR.length - cell.y - 0.5) * PX, (d - DEPTH / 2 + 0.5) * PX)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        m.setColorAt(i++, new Color(cell.c))
      }
    return m
  }, [])
  return <primitive object={mesh} position={[x, 0, z]} rotation-y={0.9} />
}

const LAYERS = 20
const SIZE = 18
function barrelLayer(i: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const g = canvas.getContext('2d')!
  const r = 6.5 + 2 * Math.sin((Math.PI * i) / (LAYERS - 1))
  const hoop = i === 3 || i === 4 || i === 15 || i === 16
  const shade = 0.55 + 0.45 * (i / (LAYERS - 1))
  for (let py = 0; py < SIZE; py++)
    for (let px = 0; px < SIZE; px++) {
      const dx = px + 0.5 - SIZE / 2
      const dy = py + 0.5 - SIZE / 2
      if (Math.hypot(dx, dy) > r) continue
      const stave = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 14) % 2
      const base = hoop ? [90, 90, 98] : stave ? [150, 84, 40] : [122, 66, 30]
      const top = i === LAYERS - 1 ? 1.25 : 1
      g.fillStyle = `rgb(${base.map((v) => Math.min(255, v * shade * top)).join(',')})`
      g.fillRect(px, py, 1, 1)
    }
  const tex = new CanvasTexture(canvas)
  tex.magFilter = tex.minFilter = NearestFilter
  tex.colorSpace = SRGBColorSpace
  return tex
}

function StackedBarrel({ x, z }: { x: number; z: number }) {
  const layers = useMemo(() => Array.from({ length: LAYERS }, (_, i) => barrelLayer(i)), [])
  return (
    <group position={[x, 0, z]}>
      {layers.map((map, i) => (
        <mesh key={i} position-y={0.02 + i * 0.035} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[SIZE * PX, SIZE * PX]} />
          <meshBasicMaterial map={map} transparent alphaTest={0.5} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

export function Proto() {
  return (
    <>
      <ambientLight intensity={1.6} />
      <directionalLight position={[2, 4, 3]} intensity={2.5} />
      <ExtrudedChair x={3.5} z={5} />
      <StackedBarrel x={2.3} z={5} />
    </>
  )
}
