import { ease, lerp } from './motion.js'

// Original 724px prints sampled on the same 608px canvas as the transitions.
const size = 608
export { size as loopSize }
const step = 8
const cells = size / step
const beat = phase => (1 - Math.cos(phase * 2 * Math.PI)) / 2
const pulse = (phase, start, end) => phase <= start || phase >= end ? 0 : beat((phase - start) / (end - start))

// Each pin moves a patch of the print. Positions, radii and travel are in fractions
// of the square. Furniture, floor and the tomato timer sit outside the moving areas.
function sitting(phase) {
  const lean = beat(phase)
  const phrase = 1 - .86 * pulse(phase, .58, .98)
  const leftKey = beat(phase * 8) * phrase
  const rightKey = beat(phase * 8 + .34) * phrase
  const ear = pulse(phase, .63, .85)
  return [
    [.414, .197, .251, .239, .014 * lean, .009 * lean, .72],
    [.302, .070, .137, .118, -.012 * ear, .002 * ear],
    [.305, .438, .097, .12, .005 * lean, .004 * lean],
    [.545, .542, .065, .035, .001 * leftKey, -.015 * leftKey],
    [.590, .550, .043, .029, .001 * rightKey, -.014 * rightKey],
  ]
}

function standing(phase) {
  const shift = beat(phase)
  const tap = beat(phase * 6)
  const tail = beat(phase - .07)
  return [
    [.407, .617, .203, .262, -.035 * shift, .006 * shift],
    [.419, .374, .139, .190, -.023 * shift, .007 * shift],
    [.455, .145, .224, .198, -.017 * shift, .006 * shift, .74],
    [.136, .863, .170, .087, .016 * tail, -.012 * tail],
    [.617, .407, .068, .030, 0, -.012 * tap],
    [.650, .414, .041, .024, 0, -.010 * beat(phase * 6 + .36)],
  ]
}

// Ease pin travel, never the pictures. Both work poses already have a
// raised paw in frame zero and the tail is a little behind the hips.
export function loopField(scene, loop) {
  const { value = 0, weight = 1 } = loop ?? {}
  if (scene === 'break') return stretchField(value * weight)
  const pose = scene === 'sitting' ? sitting : standing
  const pins = pose(value)
  if (weight !== 1) {
    const start = pose(0)
    pins.forEach((pin, i) => {
      pin[4] = lerp(start[i][4], pin[4], weight)
      pin[5] = lerp(start[i][5], pin[5], weight)
    })
  }
  const stride = cells + 1
  const field = new Float32Array(stride * stride * 2)
  for (const [cx, cy, rx, ry, dx, dy, plateau = .23] of pins) {
    const x0 = Math.max(0, Math.ceil((cx + dx - rx) * cells))
    const y0 = Math.max(0, Math.ceil((cy + dy - ry) * cells))
    const x1 = Math.min(cells, (cx + dx + rx) * cells)
    const y1 = Math.min(cells, (cy + dy + ry) * cells)
    for (let row = y0; row <= y1; row++) {
      const y = (row / cells - cy - dy) / ry
      for (let col = x0; col <= x1; col++) {
        const x = (col / cells - cx - dx) / rx
        const radius = Math.sqrt(x * x + y * y)
        const weight = 1 - ease(plateau, 1, radius)
        const offset = (row * stride + col) * 2
        field[offset] -= dx * weight * size
        field[offset + 1] -= dy * weight * size
      }
    }
  }
  return field
}

// For the band, rotate each arm about its shoulder and keep both edges of the
// rubber attached to each grip. The control points are pixels in the 724px print.
function stretchField(relax) {
  const field = new Float32Array((cells + 1) ** 2 * 2)
  if (!relax) return field
  const fixed = [
    [0,0],[108,0],[210,0],[351,0],[493,0],[580,0],[12,84],[18,177],[44,275],
    [110,315],[207,345],[291,355],[433,349],[527,309],[564,218],[567,122],[565,55],
    [171,45],[216,55],[242,72],[268,20],[287,36],[306,65],[312,82],[292,120],
    [237,110],[210,105],[224,124],[268,148],[301,164],[336,182],[354,203],
    [355,114],[381,98],[405,84],[419,88],[415,100],[399,124],[371,144],
    [334,215],[350,257],[367,292],[392,211],[431,232],[448,263],[344,318],
  ]
  const points = fixed.map(([x, y]) => [x, y, x, y])
  function rotate(x, y, cx, cy, angle) {
    const c = Math.cos(angle), s = Math.sin(angle)
    return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]
  }
  const left = (x, y) => rotate(x, y, 347, 248, .13 * relax)
  const right = (x, y) => rotate(x, y, 412, 221, -.15 * relax)
  const leftArm = [[76,126],[81,145],[102,108],[121,99],[140,116],[135,140],
    [180,147],[182,166],[230,172],[227,200],[271,192],[270,225],[306,211],[310,254]]
  const rightArm = [[453,50],[471,38],[492,48],[489,66],[516,44],[522,58],
    [517,68],[462,77],[458,98],[472,95],[436,143],[454,148],[418,182],[442,185]]
  for (const [x, y] of leftArm) points.push([x, y, ...left(x, y)])
  for (const [x, y] of rightArm) points.push([x, y, ...right(x, y)])
  for (const [start, end, joint] of [
    [[139,124], [329,213], left], [[122,141], [329,278], left],
    [[458,75], [396,209], right], [[481,74], [431,230], right],
  ]) {
    for (let i = 1; i < 15; i++) {
      const t = i / 15
      const x = start[0] + (end[0] - start[0]) * t
      const y = start[1] + (end[1] - start[1]) * t
      points.push([x, y, ...joint(x, y)])
    }
  }
  for (const [start, end, grip, joint] of [[198, 142, 142, left], [313, 450, 450, right]]) {
    for (let i = 0; i <= 5; i++) {
      const t = i / 5
      const x = start + (end - start) * t
      for (const edge of [-6, 6]) {
        const y = 110 - .186 * (x - 142) + edge
        const gripY = 110 - .186 * (grip - 142) + edge
        const [gx, gy] = joint(grip, gripY)
        points.push([x, y, x + (gx - grip) * t, y + (gy - gripY) * t + 5 * Math.sin(Math.PI * t) * relax])
      }
    }
  }
  const coords = Float64Array.from(points.flat())
  for (let row = 0; row <= cells; row++) {
    for (let col = 0; col <= cells; col++) {
      const x = col / cells * 724, y = row / cells * 724
      // Pin the nose and the tomato patch beneath the independent timer.
      const move = 1 - ease(315, 380, x) * ease(215, 255, y)
      if (!move || x > 580 || y > 350 || (x >= 390 && x <= 430 && y >= 76 && y <= 120)) continue
      const offset = (row * (cells + 1) + col) * 2
      stretchOffset(coords, x, y, move, field, offset)
    }
  }
  return field
}

// Keep this inner loop separate so WebKit can optimize it on the first pull.
// Moving least squares fits each grid point back to the printed landmarks
// while keeping the face and the fists in proportion.
function stretchOffset(coords, x, y, move, field, offset) {
  let sum = 0, destX = 0, destY = 0, srcX = 0, srcY = 0
  let norm = 0, dot = 0, cross = 0
  for (let i = 0; i < coords.length; i += 4) {
    const sx = coords[i], sy = coords[i+1], dx = coords[i+2], dy = coords[i+3]
    const distance = (x - dx) * (x - dx) + (y - dy) * (y - dy)
    const w = 1 / Math.max(.001, distance * distance)
    sum += w
    destX += w * dx; destY += w * dy
    srcX += w * sx; srcY += w * sy
    norm += w * (dx * dx + dy * dy)
    dot += w * (dx * sx + dy * sy)
    cross += w * (dx * sy - dy * sx)
  }
  destX /= sum; destY /= sum; srcX /= sum; srcY /= sum
  norm -= sum * (destX * destX + destY * destY)
  dot -= sum * (destX * srcX + destY * srcY)
  cross -= sum * (destX * srcY - destY * srcX)
  const u = x - destX, v = y - destY
  field[offset] = (srcX + (dot * u - cross * v) / norm - x) * size / 724 * move
  field[offset + 1] = (srcY + (cross * u + dot * v) / norm - y) * size / 724 * move
}

export function renderFrame(pixels, field, output) {
  const stride = (cells + 1) * 2
  output.set(pixels)
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const top = row * stride + col * 2
      const bottom = top + stride
      if (!field[top] && !field[top+1] && !field[top+2] && !field[top+3] &&
          !field[bottom] && !field[bottom+1] && !field[bottom+2] && !field[bottom+3]) continue
      for (let j = 0; j < step; j++) {
        const y = row * step + j
        const fy = j / step
        const leftX = field[top] * (1 - fy) + field[bottom] * fy
        const leftY = field[top+1] * (1 - fy) + field[bottom+1] * fy
        const rightX = field[top+2] * (1 - fy) + field[bottom+2] * fy
        const rightY = field[top+3] * (1 - fy) + field[bottom+3] * fy
        for (let i = 0; i < step; i++) {
          const x = col * step + i
          const fx = i / step
          const sx = Math.max(0, Math.min(size - 1.001, x + leftX * (1 - fx) + rightX * fx))
          const sy = Math.max(0, Math.min(size - 1.001, y + leftY * (1 - fx) + rightY * fx))
          const x0 = Math.floor(sx), y0 = Math.floor(sy)
          const ax = sx - x0, ay = sy - y0
          const upper = (y0 * size + x0) * 4, lower = upper + size * 4
          const dest = (y * size + x) * 4
          for (let channel = 0; channel < 3; channel++) {
            const a = pixels[upper+channel] * (1 - ax) + pixels[upper+4+channel] * ax
            const b = pixels[lower+channel] * (1 - ax) + pixels[lower+4+channel] * ax
            output[dest+channel] = a * (1 - ay) + b * ay
          }
        }
      }
    }
  }
}
