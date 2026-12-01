import assert from 'node:assert/strict'
import test from 'node:test'
import { advancePerception, perceptionFrame } from '../src/engine/perception.ts'

function blink(drowsiness: number, fracture: number) {
  const frame = perceptionFrame()
  const condition = { drowsiness, fracture, cuts: 0 }
  let onset = Infinity
  let closed = 0
  for (let i = 1; i <= 600; i++) {
    advancePerception(frame, condition, 0.02, false, false)
    if (frame.lid > 0.01) onset = Math.min(onset, i)
    if (frame.lid >= 0.95) closed++
    if (frame.catchBreath) return { onset, closed }
  }
  return { onset, closed }
}

test('heavier drowsiness blinks sooner and stays shut longer', () => {
  const early = blink(0.28, 0)
  const late = blink(0.94, 0.74)
  assert.ok(Number.isFinite(early.onset))
  assert.ok(late.onset < early.onset)
  assert.ok(late.closed > early.closed)
})

test('a cut interrupts the blackout and its aftermath outlasts early cuts', () => {
  const early = perceptionFrame()
  const late = perceptionFrame()
  const condition = { drowsiness: 0.9, fracture: 0.9, cuts: 0 }
  for (let i = 0; i < 300 && late.lid < 0.95; i++) advancePerception(late, condition, 0.02, false, false)
  assert.ok(late.lid >= 0.95)

  advancePerception(late, { ...condition, cuts: 1 }, 0.02, false, false)
  advancePerception(early, { drowsiness: 0, fracture: 0.08, cuts: 1 }, 0.02, false, false)
  assert.equal(late.lid, 0)
  assert.equal(late.cut, true)
  assert.ok(late.echo > early.echo)

  for (let i = 0; i < 50; i++) {
    advancePerception(late, { ...condition, cuts: 1 }, 0.02, true, false)
    advancePerception(early, { drowsiness: 0, fracture: 0.08, cuts: 1 }, 0.02, true, false)
  }
  assert.equal(late.cut, false)
  assert.equal(early.fresh, 0)
  assert.ok(late.fresh > 0)
})

test('reduced motion keeps drowsiness legible without a nod or ghost image', () => {
  const frame = perceptionFrame()
  const condition = { drowsiness: 0.9, fracture: 0.9, cuts: 0 }
  for (let i = 0; i < 400 && frame.lid < 0.29; i++) advancePerception(frame, condition, 0.02, false, true)
  assert.ok(frame.lid >= 0.29 && frame.lid <= 0.3)
  assert.equal(frame.nod, 0)
  assert.equal(frame.echo, 0)
  advancePerception(frame, condition, 0.02, true, true)
  assert.equal(frame.lid, 0)
})
