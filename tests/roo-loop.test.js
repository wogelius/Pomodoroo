import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closingKeys, loopAt, poses, transition } from '../src/roo/motion.js'
import { loopField, loopSize, renderFrame } from '../src/roo/loop.js'

const periods = { sitting: 3600, standing: 5200, break: 4320 }
const fieldAt = (scene, ms) => loopField(scene, loopAt(scene, ms).pose.loop)

// The grid tells each output point where to sample the original print.
function offset(field, x, y) {
  const stride = Math.sqrt(field.length / 2)
  const cell = v => Math.round(v / 724 * (stride - 1))
  const index = (cell(y) * stride + cell(x)) * 2
  return [field[index], field[index + 1]]
}

test('Three repeats keep the keyboard rhythm and trailing tail moving through frame zero', () => {
  for (const [scene, delay, x, y, axis] of [
    ['sitting', 60, 425, 395, 1],
    ['standing', 65, 465, 300, 1],
    ['standing', 65, 100, 626, 0],
  ]) {
    for (let n = 1; n <= 3; n++) {
      const t = periods[scene] * n
      const [before, seam, after] = [t - 1, t, t + delay]
        .map(ms => offset(fieldAt(scene, ms), x, y)[axis])
      assert.ok(before < seam && seam < after)
      assert.deepEqual(loopAt(scene, t), { pose: poses[scene], next: t + delay })
      assert.deepEqual(loopAt(scene, t + delay + 17).pose, loopAt(scene, delay).pose)
    }
  }
})

test('The band holds through each repeat and at the top without redundant redraws', () => {
  for (let n = 1; n <= 3; n++) {
    const t = periods.break * n
    assert.deepEqual(loopAt('break', t - 60), { pose: poses.break, next: t + 360 })
    assert.deepEqual(loopAt('break', t), loopAt('break', t - 60))
    assert.equal(loopAt('break', t + 1920).next, t + 2400)
    const relaxed = fieldAt('break', t + 2160)
    assert.ok(offset(relaxed, 135, 91)[0] < -10)
    assert.ok(offset(relaxed, 450, 49)[0] > 15)
    assert.deepEqual(offset(relaxed, 414, 89), [0, 0])
    assert.deepEqual(offset(relaxed, 437, 305), [0, 0])
  }
})

test('Leaving the relaxed stretch carries both grips back along the shoulder arcs', () => {
  const move = transition(loopAt('break', 2160).pose, 'standing')
  // Follow each fist back to its printed grip through the 200 ms handoff.
  for (const [ms, near, far] of [
    [0, [136, 92], [448, 50]],
    [100, [127, 106], [461, 53]],
    [200, [118, 121], [473, 57]],
  ]) {
    const field = loopField('break', move.at(ms).loop)
    for (const [[x, y], gripX, gripY] of [[near, 118, 121], [far, 473, 57]]) {
      const [dx, dy] = offset(field, x, y)
      const distance = Math.hypot((x - gripX) * loopSize / 724 + dx, (y - gripY) * loopSize / 724 + dy)
      assert.ok(distance < 1.5, `loose grip at ${ms} ms`)
    }
    assert.deepEqual(offset(field, 437, 305), [0, 0])
  }
})

test('The widest sway moves the hip over twenty canvas pixels and keeps the soles and laptop planted', () => {
  const pixels = new Uint8ClampedArray(loopSize * loopSize * 4)
  // Encode horizontal position in red to measure the actual resampling.
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = (i / 4 % loopSize + 128) % 256
  const frame = pixels.slice()
  const shift = (x, y) => {
    const index = (y * loopSize + x) * 4
    return frame[index] - pixels[index]
  }
  const motion = transition(loopAt('standing', 2600).pose, 'break')
  for (const [ms, hip] of [[0, 21], [100, 11], [200, 0]]) {
    renderFrame(pixels, loopField('standing', motion.at(ms).loop), frame)
    assert.equal(shift(240, 344), hip)
    assert.equal(shift(280, 580), 0)
    assert.equal(shift(336, 578), 0)
    assert.equal(shift(460, 261), 0)
  }
})

for (const [source, duration] of Object.entries(periods)) {
  for (const target of Object.keys(poses)) {
    if (source === target) continue
    test(`${source} → ${target} joins at all four quarters and survives early and late interruptions`, () => {
      for (const quarter of [0, 1, 2, 3]) {
        const from = loopAt(source, duration * quarter / 4).pose
        const move = transition(from, target)
        assert.deepEqual(move.at(0), from)
        assert.notDeepEqual(move.at(17), from)
        if (quarter) {
          assert.ok(move.at(17).loop.weight > .95)
          assert.equal(move.at(100).loop.weight, .5)
          assert.equal(move.at(200).loop, undefined)
        }
        for (const ms of [74, 145, move.duration / 2, move.duration - 80]) {
          const position = move.at(ms)
          for (const next of Object.keys(poses).filter(s => s !== target)) {
            const redirected = transition(position, next)
            assert.deepEqual(redirected.at(0), position)
            assert.deepEqual(redirected.at(redirected.duration), loopAt(next, 0).pose)
          }
        }
        assert.equal(closingKeys(move.at(move.duration - 1)).scene, target)
        assert.deepEqual(move.at(move.duration), loopAt(target, 0).pose)
        assert.deepEqual(move.at(move.duration), loopAt(target, periods[target]).pose)
      }
    })
  }
}
