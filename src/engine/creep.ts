import { Frustum, MathUtils, Matrix4, Sphere, type Camera } from 'three'
import { canMoveThing } from './level'
import type { Level, Thing, Vec } from './types'

const SPEED = 0.4 // tiles/s
const TURN_SPEED = 0.52 // rad/s
const projection = new Matrix4()
const frustum = new Frustum()
const bounds = new Sphere()
const motion = new WeakMap<Thing, { yaw: number; waypoint: number }>()

export function advanceCreep(level: Level, things: Thing[], thing: Thing, target: Thing | undefined, player: Vec, camera: Camera, dt: number): number {
  let pose = motion.get(thing)
  if (!pose) motion.set(thing, pose = { yaw: 0, waypoint: 0 })
  if (!dt || !target || !thing.creep) return pose.yaw

  const step = Math.min(dt, 0.1)
  const halfX = (thing.size?.x ?? 1) / 2
  const halfZ = (thing.size?.y ?? 1) / 2
  const halfHeight = (thing.height ?? 1) / 2
  const { x, y } = thing.at
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  // Enclose the whole model at any yaw, including the next step, so no sliver moves into view.
  bounds.center.set(x + halfX, (thing.elevation ?? 0) + halfHeight, y + halfZ)
  bounds.radius = Math.hypot(halfX, halfZ, halfHeight) + SPEED * step
  if (frustum.intersectsSphere(bounds)) return pose.yaw

  const dx = target.at.x + (target.size?.x ?? 1) / 2 - bounds.center.x
  const dz = target.at.y + (target.size?.y ?? 1) / 2 - bounds.center.z
  const turn = Math.atan2(dx, dz) - pose.yaw // model faces +Z
  const angle = Math.atan2(Math.sin(turn), Math.cos(turn))
  pose.yaw += MathUtils.clamp(angle, -TURN_SPEED * step, TURN_SPEED * step)

  const goal = thing.creep.via[pose.waypoint]
  if (goal) {
    const distance = Math.hypot(goal.x - x, goal.y - y)
    const speed = SPEED * step
    const at = distance <= speed ? goal : { x: x + (goal.x - x) * speed / distance, y: y + (goal.y - y) * speed / distance }
    if (canMoveThing(level, things, thing, at, player)) {
      thing.at = at
      if (at === goal) pose.waypoint++
    }
  }
  return pose.yaw
}
