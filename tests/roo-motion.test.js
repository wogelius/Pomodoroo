import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closingKeys, poses, transition } from '../src/roo/motion.js'
import { bodyPose } from '../src/roo/roo.js'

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

test('Both 1.16 s stretches clear the keys, take the slack and plant the foot before full reach', () => {
  for (const [source, target] of [['standing', 'break'], ['break', 'standing']]) {
    const motion = transition(poses[source], target)
    assert.equal(motion.duration, 1160)
    const sample = ms => bodyPose(closingKeys(motion.at(source === 'standing' ? ms : motion.duration-ms)))
    const keys = sample(0).arms
    const away = sample(256).arms
    assert.ok(away.left[1] < keys.left[1] && away.right[1] < keys.right[1])
    assert.equal(away.curl, 0)
    const pickup = sample(316)
    assert.ok(pickup.arms.curl > 0 && pickup.arms.curl < 1)
    assert.ok(pickup.arms.unfold > 0 && pickup.arms.unfold < 1)
    assert.equal(pickup.lift, 0)
    const effort = sample(595)
    assert.ok(effort.head.close > 0 && effort.head.close < 1)
    assert.ok(effort.head.noseX > Math.max(sample(0).head.noseX, sample(1160).head.noseX))
    const planted = sample(755)
    assert.equal(planted.step, 1)
    assert.ok(planted.lift < 1)
    const overhead = sample(900)
    assert.deepEqual(overhead.arms.left, [118, 121])
    assert.deepEqual(overhead.arms.right, [473, 57])
    assert.equal(overhead.head.close, 1)
  }
})

test('Face and grip landmarks stay continuous through the old drawing changes and reversals', () => {
  const motion = transition(poses.standing, 'break')
  let previous
  for (let ms = 0; ms <= motion.duration; ms++) {
    const position = motion.at(ms)
    const pose = bodyPose(closingKeys(position))
    const { arms, head, lift } = pose
    if (lift > 0) {
      assert.equal(arms.curl, 1)
      assert.equal(arms.unfold, 1)
    }
    const coords = [head.noseX, head.noseY, head.eyeX, head.eyeY, head.neckX, head.neckY,
      ...arms.left, ...arms.right, ...arms.elbow, ...arms.farElbow]
    // The quickest pickup travels about 1.1 source pixels in a millisecond.
    if (previous) assert.ok(coords.every((v, i) => Math.abs(v - previous[i]) < 2), `jump at ${ms} ms`)
    previous = coords
    if ([316, 370, 621, 848].includes(ms)) {
      for (const target of ['standing', 'sitting']) {
        const redirected = transition(position, target)
        assert.deepEqual(bodyPose(closingKeys(redirected.at(0))), pose)
      }
    }
  }
})
