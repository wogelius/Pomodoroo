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

test('A change of print stays invisible until the new drawing is ready to blend in', () => {
  const layers = ['legs', 'chest', 'head', 'follow']
  for (const [source, from] of Object.entries(poses)) {
    for (const target of Object.keys(poses)) {
      if (target === source) continue
      const move = transition(from, target)
      let previous = closingKeys(from)
      for (let ms = 1; ms <= move.duration; ms++) {
        const keys = closingKeys(move.at(ms))
        const frame = `${source} → ${target} at ${ms} ms`
        for (const layer of layers) {
          if (keys.scene !== previous.scene) {
            assert.equal(previous[layer], 0, frame)
            assert.equal(keys[layer], 0, frame)
          }
          assert.ok(Math.abs(keys[layer] - previous[layer]) < .03, frame)
        }
        // The painter can skip the moving drawing once the whole print covers it.
        if (keys.chest === 1) {
          assert.equal(keys.legs, 1, frame)
          assert.equal(keys.head, 1, frame)
          assert.deepEqual({ seat: keys.seat, stretch: keys.stretch }, poses[keys.scene], frame)
        }
        previous = keys
      }
    }
  }
})

test('Reversals and redirects inherit a partially landed drawing through the first refresh', () => {
  for (const [source, from] of Object.entries(poses)) {
    for (const target of Object.keys(poses)) {
      if (target === source) continue
      const move = transition(from, target)
      let ms = move.duration / 2
      for (const part of ['legs', 'chest']) {
        while (ms < move.duration && closingKeys(move.at(ms))[part] < .5) ms++
        const position = move.at(ms)
        const landing = closingKeys(position)
        assert.equal(landing.scene, target)
        assert.ok(landing[part] < .55)
        for (const next of Object.keys(poses).filter(scene => scene !== target)) {
          const turn = transition(position, next)
          assert.deepEqual(closingKeys(turn.at(0)), landing)
          const frame = closingKeys(turn.at(17))
          assert.equal(frame.scene, target)
          for (const layer of ['legs', 'chest', 'head', 'follow']) {
            assert.ok(Math.abs(frame[layer] - landing[layer]) < .04, `${source} → ${target} → ${next}, ${layer}`)
          }
          assert.deepEqual(closingKeys(turn.at(turn.duration)), closingKeys(poses[next]))
        }
      }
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

const drawn = (motion, ms) => bodyPose(closingKeys(motion.at(ms)))

test('Roo shifts forward, tucks one foot at a time and keeps both paws on the rising and falling keyboard', () => {
  for (const [from, to] of [['sitting', 'standing'], ['standing', 'sitting']]) {
    const motion = transition(poses[from], to)
    const sample = ms => drawn(motion, from === 'sitting' ? ms : motion.duration-ms)
    const seated = sample(0)
    const loaded = sample(330)
    assert.ok(loaded.shoulder > seated.shoulder + 20)
    assert.ok(loaded.head.y > seated.head.y)
    assert.equal(loaded.joint, seated.joint)
    assert.ok(sample(215).feet.rearY < 588)
    assert.ok(sample(290).feet.hem < 588)
    const planted = sample(motion.duration).feet
    for (let ms = 0; ms <= motion.duration; ms += 4) {
      const { feet, pressure, desk, arms } = sample(ms)
      assert.ok(feet.hem === 598 || feet.rearY === 598)
      if (pressure < 1) assert.deepEqual(feet, planted)
      // Top edge of the printed keyboard and the ends of the open fingers.
      const keys = desk.y - 10*(.865 + .135*desk.low)
      const left = 548 - 29*desk.low - 149*(.83 + .17*desk.low)
      for (const [x, y] of [arms.left, arms.right]) {
        assert.ok(Math.abs(y + 11 - keys) < 1)
        assert.ok(x + 23 > left && x + 35 < left + 105*(.83 + .17*desk.low))
      }
    }
  }
})

const seatedMoves = [
  ['sitting', 'standing'], ['standing', 'sitting'],
  ['sitting', 'break'], ['break', 'sitting'],
]

test('The stool only rolls under a raised thigh and all three wheels clear the moving tail', () => {
  for (const [from, to] of seatedMoves) {
    const motion = transition(poses[from], to)
    for (let ms = 0; ms <= motion.duration; ms++) {
      const { stoolX, pressure, joint, tail } = drawn(motion, ms)
      if (stoolX === 0 || stoolX === -326) continue
      assert.equal(pressure, 0)
      assert.ok(joint < 519)
      for (const [x, y] of [[115,674], [213,681], [306,674]]) {
        assert.ok(Math.hypot(stoolX + x - tail.tip, y - tail.end) > 25)
      }
    }
  }
})

test('The seated stretch picks up the band during the rise and releases it before settling back onto the keys', () => {
  const up = transition(poses.sitting, 'break')
  const down = transition(poses.break, 'sitting')
  const pickup = drawn(up, 535)
  assert.ok(pickup.seat > 0 && pickup.seat < 1)
  assert.ok(pickup.arms.curl > 0 && pickup.arms.curl < 1)
  assert.ok(pickup.arms.unfold > 0 && pickup.arms.unfold < 1)
  assert.equal(pickup.step, 0)
  const returning = drawn(down, 780)
  assert.ok(returning.step > 0 && returning.stoolX < 0)
  assert.equal(returning.arms.unfold, 1)
  const overSeat = drawn(down, 945)
  assert.ok(overSeat.stoolX === 0 && overSeat.joint < 519)
  assert.equal(overSeat.step, 0)
  assert.equal(drawn(down, 975).arms.curl, 0)
  const seated = drawn(down, 1030)
  assert.equal(seated.pressure, 1)
  assert.ok(seated.arms.left[1] < seated.desk.y - 25)
  assert.deepEqual(drawn(down, 1180).arms.left, drawn(up, 0).arms.left)
  // The return has its own weight transfer, distinct from a reversed rise.
  assert.ok(returning.seat > drawn(up, up.duration-780).seat + .1)
})

test('Seated routes stay continuous through the weight shift, reach and redirects', () => {
  for (const [from, to] of seatedMoves) {
    const motion = transition(poses[from], to)
    function landmarks(move, ms) {
      const { hip, belt, head, arms, tail, feet, stoolX, desk, lift } = drawn(move, ms)
      if (lift > 0) assert.ok(arms.curl === 1 && arms.unfold === 1)
      return [hip, belt, head.neckX, head.neckY, ...arms.left, ...arms.right, tail.tip, tail.end,
        feet.ankle, feet.hem, feet.rear, feet.rearY, stoolX, desk.y, desk.slide*398]
    }
    let previous = landmarks(motion, 0)
    for (let ms = 1; ms <= motion.duration; ms++) {
      const points = landmarks(motion, ms)
      const speed = Math.max(...points.map((v, i) => Math.abs(v - previous[i])))
      assert.ok(speed < 2, `${from} → ${to} jumped at ${ms} ms`)
      if (ms > motion.duration*.3 && ms < motion.duration*.7) assert.ok(speed > .05)
      if (ms % 125 === 0) {
        for (const next of Object.keys(poses).filter(scene => scene !== to)) {
          const redirect = transition(motion.at(ms), next)
          assert.deepEqual(landmarks(redirect, 0), points)
          assert.ok(landmarks(redirect, 1).every((v, i) => Math.abs(v - points[i]) < 1))
        }
      }
      previous = points
    }
  }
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
