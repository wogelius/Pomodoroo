import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closingKeys, poses, transition } from '../src/roo/motion.js'
import { bodyPose, drawRoo } from '../src/roo/roo.js'

const drawn = position => bodyPose(closingKeys(position))
const distance = ([x, y], [u, v]) => Math.hypot(x-u, y-v)

function project({ x, y, angle }, u, v) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return [x + c*u - s*v, y + s*u + c*v]
}

function landmarks(head) {
  // The near ear shares the head's scale. The far ear pivots behind the
  // elastic and has its own scale. Offsets run from each root to its tip.
  const { near, far, scale, noseX, noseY, cheek, muzzle, jaw, smile } = head
  const local = (u, v) => project(head, u*scale, v*scale)
  const coords = ({ x, y }) => [x, y]
  return {
    near: local(...project(near, -125*near.width, -80*near.height)),
    far: project(head, ...project(far, -23*far.width, -96*far.height)),
    nose: local(noseX, noseY),
    cheek: coords(cheek), muzzle: coords(muzzle), jaw: coords(jaw), smile: coords(smile),
  }
}

test('Ear tips, mouth corner and neck joins register on the three 724px prints', () => {
  const marks = {
    sitting: { near: [184,26], far: [271,25], nose: [389,216], smile: [318,205],
      cheek: [232,204], muzzle: [269,214], jaw: [291,229] },
    standing: { near: [232,21], far: [308,18], nose: [425,161], smile: [361,160],
      cheek: [287,163], muzzle: [321,172], jaw: [340,183] },
    break: { near: [171,45], far: [268,18], nose: [414,89], smile: [368,126],
      cheek: [318,181], muzzle: [340,173], jaw: [380,159] },
  }
  for (const [scene, expected] of Object.entries(marks)) {
    const points = landmarks(drawn(poses[scene]).head)
    for (const [part, target] of Object.entries(expected)) {
      assert.ok(distance(points[part], target) < 2, `${scene} ${part}`)
    }
  }
})

test('Face and throat stay joined through the nod, turn and both seated stretches', () => {
  for (const [from, position] of Object.entries(poses)) {
    for (const to of Object.keys(poses).filter(scene => scene !== from)) {
      const move = transition(position, to)
      let previous = landmarks(drawn(position).head)
      for (let ms = 1; ms <= move.duration; ms++) {
        const { head } = drawn(move.at(ms))
        const current = landmarks(head)
        const frame = `${from} → ${to} at ${ms} ms`
        for (const part of ['cheek', 'muzzle', 'jaw']) {
          const { u, v } = head[part]
          const onFace = project(head, u*head.scale, v*head.scale)
          assert.ok(distance(onFace, current[part]) < 1e-8, frame)
        }
        assert.ok(head.muzzle.x - head.cheek.x > 20, frame)
        assert.ok(head.jaw.x - head.muzzle.x > 16, frame)
        for (const part of Object.keys(previous)) {
          assert.ok(distance(current[part], previous[part]) < 1, `${frame} ${part}`)
        }
        previous = current
      }
    }
  }
})

// Inspect the paths actually sent to the pen. No rasterizer or DOM is
// needed for the tail and stitches, which are drawn in print coordinates.
function paths(t, pose, foot) {
  if (!globalThis.Path2D) {
    globalThis.Path2D = class {}
    t.after(() => { delete globalThis.Path2D })
  }
  const skip = () => {}
  const gradient = () => ({ addColorStop: skip })
  const stack = [], shapes = []
  // The foot cutouts use only translation and scale. Follow their
  // printed marks into the same coordinates as the drawn paths.
  let point = (x, y) => [x, y]
  const ctx = {
    globalAlpha: 1, clip: skip, rotate: skip, transform: skip,
    createRadialGradient: gradient,
    save() { stack.push([this.globalAlpha, point]) },
    restore() { [this.globalAlpha, point] = stack.pop() },
    translate(x, y) {
      const prev = point
      point = (u, v) => prev(x+u, y+v)
    },
    scale(x, y) {
      const prev = point
      point = (u, v) => prev(x*u, y*v)
    },
  }
  drawRoo({
    ctx, gradient, radial: gradient, wash: skip, oval: skip,
    print(scene) { if (scene === 'sitting' && ctx.globalAlpha > 0) foot?.push(point) },
    swatch: () => ({ setTransform: skip }),
    path(shape) { if (ctx.globalAlpha > 0) shapes.push(shape) },
  }, pose)
  assert.equal(stack.length, 0)
  return shapes
}

test('Both toe marks meet the stretch print without shifting the planted heel or tip', t => {
  const move = transition(poses.standing, 'break')
  // From foot plant through the halfway blend of the legs.
  for (const ms of [755, 916, 958]) {
    const foot = []
    paths(t, drawn(move.at(ms)), foot)
    const sole = foot[0], toes = foot.at(-1)
    assert.ok(distance(sole(264,692), [234,697]) < 1)
    assert.ok(distance(sole(433,695), [379,700]) < 1)
    // At row 675 of the seated foot the dark strokes pass through
    // x = 384 and 411. They land on row 680 of the stretch print.
    assert.ok(distance(toes(384,675), [330,680]) < 1)
    assert.ok(distance(toes(411,675), [357,680]) < 1)
  }
})

function crossing([a,b,c,d], x) {
  const cubic = (t, i) => (1-t)**3*a[i] + 3*t*(1-t)**2*b[i] + 3*t*t*(1-t)*c[i] + t**3*d[i]
  let low = 0, high = 1
  for (let i = 0; i < 16; i++) {
    const t = (low+high)/2
    if ((cubic(t, 0) < x) === (a[0] < d[0])) low = t
    else high = t
  }
  return cubic((low+high)/2, 1)
}

test('The extended tail tapers at the printed bend and the curled tip keeps its fullness', t => {
  for (const [scene, x, top, bottom] of [
    ['break', 100, 652, 681], ['standing', 100, 649, 681], ['sitting', 154, 672, 700],
  ]) {
    const [tail] = paths(t, drawn(poses[scene]))
    const edges = []
    let start
    for (const [,command,coords] of tail.matchAll(/([MCQ])([^MCQZ]+)/g)) {
      const numbers = coords.trim().split(/\s+/).map(Number)
      const end = numbers.slice(-2)
      if (command === 'C' && (start[0]-x)*(end[0]-x) < 0 && start[1] > 500) {
        edges.push(crossing([start, numbers.slice(0,2), numbers.slice(2,4), end], x))
      }
      start = end
    }
    assert.equal(edges.length, 2, scene)
    assert.ok(Math.abs(Math.min(...edges)-top) < 2, scene)
    assert.ok(Math.abs(Math.max(...edges)-bottom) < 2, scene)
  }
})

const coordinates = d => d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g).map(Number)

function frontLeg(shapes, { hip, belt }) {
  return shapes.find(d => {
    const [x,y] = coordinates(d)
    return x === hip && y === belt-2
  })
}

function frontStitch(shapes, { ankle, hem, width }) {
  return shapes.find(d => {
    if (!d.startsWith('M') || !d.includes('C')) return false
    const [x,y] = coordinates(d)
    return y === hem-2 && x > ankle+width-13 && x < ankle+width
  })
}

test('The split seam branches at the knee and the front stitching reaches the moving cuff', t => {
  for (const [scene, hem, fork, end] of [
    ['standing', [287,596], [341,446], [360,403]],
    ['break', [327,596], [405,477], [458,379]],
  ]) {
    const shapes = paths(t, drawn(poses[scene]))
    const from = point => `M${point.join(' ')}`
    assert.ok(shapes.some(d => d.startsWith(from(hem)) && d.includes(fork.join(' '))), scene)
    assert.ok(shapes.some(d => d.startsWith(from(fork)) && d.endsWith(end.join(' '))), scene)
  }
  const rise = transition(poses.sitting, 'standing')
  for (const ms of [0, 202, 282, 349, 426, 758]) {
    const pose = drawn(rise.at(ms))
    assert.ok(frontStitch(paths(t, pose), pose.feet), `missing seam at ${ms} ms`)
  }
})

// Each trip through the stool has its own timing. Sample the crossed
// ankles, the middle of the tail sweep and the opening fold under the hip.
const seated = [
  ['sitting', 'standing', 245, 425, 515],
  ['standing', 'sitting', 715, 535, 445],
  ['sitting', 'break', 255, 440, 535],
  ['break', 'sitting', 1135, 930, 831],
]

test('The rear roll turns with the shin and the front stitch stays inside the cloth as the feet cross', t => {
  for (const [from, to, ms] of seated) {
    const pose = drawn(transition(poses[from], to).at(ms))
    const shapes = paths(t, pose)
    const frame = `${from} → ${to} at ${ms} ms`
    assert.ok(pose.feet.rear < pose.feet.ankle, frame)
    // Both rolls are drawn relative to their own ankle, rear one first.
    const roll = coordinates(shapes.find(d => /^M[^A-Z]+Q[^A-Z]+L[^A-Z]+Q[^A-Z]+Z$/.test(d)))
    assert.ok(roll[0] - roll.at(-2) >= 5, frame)
    const edge = coordinates(frontLeg(shapes, pose).split('L')[1])
    const [seamX, seamY] = coordinates(frontStitch(shapes, pose.feet))
    assert.equal(edge[1], seamY, frame)
    assert.ok(edge[0] - seamX >= 3, frame)
  }
})

test('The tail tapers along its turning edge and the cut end stays under the thigh', t => {
  for (const [from, to, , sweep, fold] of seated) {
    const move = transition(poses[from], to)
    for (const ms of [sweep-30, sweep, sweep+30]) {
      const pose = drawn(move.at(ms))
      const { tip, end } = pose.tail
      const [tail] = paths(t, pose)
      const [, , , point, edge] = tail.split('C')
      const direction = ([x,y]) => Math.atan2(y-end, x-tip)
      const a = direction(coordinates(point).slice(-2))
      const b = direction(coordinates(edge))
      assert.ok(Math.cos(a-b) > .98, `${from} → ${to} at ${ms} ms`)
    }
    const pose = drawn(move.at(fold))
    const shapes = paths(t, pose)
    const rootY = coordinates(shapes[0]).at(-1)
    const thighY = coordinates(frontLeg(shapes, pose).split('Q')[0]).at(-1)
    assert.ok(rootY + 4 < thighY, `${from} → ${to} at ${fold} ms`)
  }
})

test('The far forearm meets the upper edge of each typing print', t => {
  for (const [scene, mark] of [['standing', [410,296]], ['sitting', [362,388]]]) {
    const pose = drawn(poses[scene])
    const { farElbow, right } = pose.arms
    const [x,y] = farElbow
    const angle = Math.atan2(right[1]-y, right[0]-x)
    const length = distance(farElbow, right)
    const arm = paths(t, pose).find(d => d.includes('A') && coordinates(d)[4] === length)
    // Project the midpoint of the top quadratic back into print coordinates.
    const [a,b,c,d,e,f] = coordinates(arm)
    const middle = project({ x, y, angle }, (a+2*c+e)/4, (b+2*d+f)/4)
    assert.ok(distance(middle, mark) < 2, scene)
  }
})
