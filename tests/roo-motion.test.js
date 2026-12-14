import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closingKeys, poses, transition } from '../src/roo/motion.js'

for (const [source, from] of Object.entries(poses)) {
  for (const [target, to] of Object.entries(poses)) {
    if (source === target) continue
    test(`Roo moves from ${source} to ${target} and can turn back mid-step`, () => {
      const motion = transition(from, target)
      assert.deepEqual(motion.at(0), from)
      assert.deepEqual(motion.at(motion.duration), to)

      const mid = motion.at(motion.duration / 2)
      assert.notDeepEqual(mid, from)
      assert.notDeepEqual(mid, to)
      const reverse = transition(mid, source)
      assert.deepEqual(reverse.at(0), mid)
      assert.deepEqual(reverse.at(reverse.duration), from)
    })
  }
}

test('All six landings hold the final pose while the last nod or stretch settles', () => {
  for (const [source, from] of Object.entries(poses)) {
    for (const [target, to] of Object.entries(poses)) {
      if (source === target) continue
      const motion = transition(from, target)
      let previous = Infinity
      for (const remaining of [100, 50, 16, 0]) {
        const pose = motion.at(motion.duration - remaining)
        const keys = closingKeys(pose)
        assert.equal(keys.scene, target)
        assert.deepEqual({ seat: keys.seat, stretch: keys.stretch }, to)
        assert.deepEqual([keys.legs, keys.chest, keys.head], [1, 1, 1])
        assert.ok(keys.follow < previous)
        previous = keys.follow
        assert.deepEqual(closingKeys(transition(pose, source).at(0)), keys)
      }
      assert.equal(previous, 0)
    }
  }
})

test('Roo can reach for the band while leaving the stool', () => {
  const motion = transition(poses.sitting, 'break')
  const mid = motion.at(motion.duration / 2)
  assert.ok(mid.seat > 0 && mid.stretch > 0)
  const interrupted = transition(mid, 'standing')
  assert.deepEqual(interrupted.at(0), mid)
  assert.deepEqual(interrupted.at(interrupted.duration), poses.standing)
})
