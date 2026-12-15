import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coat, denim } from '../src/roo/materials.js'
import { closingKeys, poses, transition } from '../src/roo/motion.js'
import { light } from '../src/roo/room.js'
import { bodyPose } from '../src/roo/roo.js'

const scenes = Object.keys(poses)
const rest = scene => bodyPose(closingKeys(poses[scene]))
const moves = scenes.flatMap(from => scenes.filter(to => to !== from).map(to => transition(poses[from], to)))

// Record the transforms and alpha sent to the canvas without needing a DOM.
function layers(pose, piece) {
  const ctx = { globalAlpha: 1 }
  const fills = []
  const pen = {
    ctx,
    swatch(scene, x, y) {
      return { scene, x, y, setTransform(matrix) { this.matrix = matrix } }
    },
    path(shape, fill) { fills.push({ ...fill, alpha: ctx.globalAlpha }) },
  }
  if (piece === 'fur') coat(pen, '', pose, { sitting: [], standing: [], break: [] })
  else denim(pen, '', pose, piece)
  assert.equal(ctx.globalAlpha, 1)
  return fills
}

test('Each print stays pinned to the shoulder, belt and moving cuffs on all six routes', () => {
  const pins = {
    front: p => [[p.hip, p.belt], [p.feet.ankle, p.feet.hem]],
    back: p => [[p.waist, p.belt], [p.feet.rear, p.feet.rearY]],
    bib: p => [[p.shoulder, p.top], [p.hip, p.belt]],
  }
  for (const move of moves) {
    for (let frame = 0; frame <= 32; frame++) {
      const pose = bodyPose(closingKeys(move.at(frame * move.duration / 32)))
      for (const [piece, points] of Object.entries(pins)) {
        const target = points(pose)
        for (const { scene, x, y, matrix: m } of layers(pose, piece)) {
          for (const [i, [u, v]] of points(rest(scene)).entries()) {
            const px = m.a*(u-x) + m.c*(v-y) + m.e
            const py = m.b*(u-x) + m.d*(v-y) + m.f
            assert.ok(Math.hypot(px-target[i][0], py-target[i][1]) < 1e-8, piece)
          }
        }
      }
    }
  }
})

test('Fur and denim change continuously even at antialiased edges and full opacity', () => {
  // At a half-covered pixel, dropping an opaque base would change the
  // result even when the top colour has reached 100% opacity.
  function contributions(pose, piece, coverage) {
    const mix = { sitting: 0, standing: 0, break: 0 }
    for (const { scene, alpha } of layers(pose, piece)) {
      for (const key of scenes) mix[key] *= 1 - alpha*coverage
      mix[scene] += alpha*coverage
    }
    return mix
  }
  for (const piece of ['front', 'fur']) {
    for (const scene of scenes) assert.equal(contributions(rest(scene), piece, 1)[scene], 1)
    for (const move of moves) {
      let previous = contributions(bodyPose(closingKeys(move.at(0))), piece, .5)
      for (let ms = 1; ms <= move.duration; ms++) {
        const current = contributions(bodyPose(closingKeys(move.at(ms))), piece, .5)
        for (const key of scenes) assert.ok(Math.abs(current[key]-previous[key]) < .01, piece)
        previous = current
      }
    }
  }
})

test('The window tint changes smoothly across the midpoint of the rise', () => {
  function rim(seat) {
    const ctx = { save() {}, restore() {}, translate() {}, scale() {} }
    const amount = { sitting: 0, standing: 0 }
    light({
      ctx,
      swatch: scene => scene,
      radial: () => null,
      path(shape, fill, stroke) {
        if (Object.hasOwn(amount, stroke)) amount[stroke] += ctx.globalAlpha
      },
    }, seat, 0)
    return amount
  }
  const before = rim(.501), after = rim(.499)
  for (const scene of ['standing', 'sitting']) {
    assert.ok(rim(poses[scene].seat)[scene] > 0)
    assert.ok(Math.abs(before[scene] - after[scene]) < .001)
  }
})
