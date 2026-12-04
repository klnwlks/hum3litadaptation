import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { advanceCreep } from '../src/engine/creep.ts'
import { move, shownThings } from '../src/engine/level.ts'
import { gallery } from '../src/levels/songs/gallery.ts'

function setup() {
  const level = { ...gallery, things: gallery.things.map((t) => ({ ...t })) }
  const things = shownThings(level, { flags: {}, items: new Set(), view: '3d' })
  const target = things.find((t) => t.id === 'e_her_03')!
  const camera = new PerspectiveCamera(70, 4 / 3, 0.05, 300)
  return { level, things, target, camera }
}

test('the portrait only turns and moves when out of view and leaves room for the player', () => {
  const { level, things, target, camera } = setup()
  const fragment = things.find((t) => t.id === 'e_portrait_fragment')!
  const player = { x: 8.5, y: 1.5 }
  const step = (dt = 0.1, pos = player) => advanceCreep(level, things, fragment, target, pos, camera, dt)
  camera.position.set(player.x, 0.9, player.y)
  camera.lookAt(8.5, 0.9, 3.5)
  const start = fragment.at
  assert.equal(step(), 0)
  assert.deepEqual(fragment.at, start)

  camera.lookAt(8.5, 0.9, 0.5)
  assert.equal(step(0), 0)
  assert.deepEqual(fragment.at, start)
  const yaw = step()
  assert.ok(yaw > 0 && yaw < 0.1)
  const after = fragment.at
  assert.ok(after.x > start.x && after.y < start.y)
  assert.ok(Math.hypot(after.x - start.x, after.y - start.y) < 0.1)

  const blockedYaw = step(0.1, { x: 9.2, y: 3.2 })
  assert.deepEqual(fragment.at, after)
  assert.ok(blockedYaw > yaw)
  camera.lookAt(8.5, 0.9, 3.5)
  assert.equal(step(), blockedYaw)
  assert.deepEqual(fragment.at, after)
  assert.deepEqual(move(level, things, { x: 8.5, y: 4.5 }, { x: 0, y: -0.25 }), { x: 8.5, y: 4.5 })
})

test('all three statues take clear routes to distinct positions near the Adarna and face her', () => {
  const { level, things, target, camera } = setup()
  const statues = things.filter((t) => t.creep)
  assert.equal(statues.length, 3)
  const player = { x: 3.5, y: 19.5 }
  camera.position.set(player.x, 0.9, player.y)
  camera.lookAt(player.x, 0.9, player.y + 1)
  for (let i = 0; i < 600; i++) {
    for (const statue of statues) advanceCreep(level, things, statue, target, player, camera, 0.1)
  }
  for (const statue of statues) {
    assert.deepEqual(statue.at, statue.creep!.via.at(-1), statue.id)
    assert.ok(Math.hypot(target.at.x - statue.at.x, target.at.y - statue.at.y) < 4)
    const yaw = advanceCreep(level, things, statue, target, player, camera, 0)
    const toward = Math.atan2(target.at.x - statue.at.x, target.at.y - statue.at.y)
    assert.ok(Math.cos(toward - yaw) > 0.999)
  }
})
