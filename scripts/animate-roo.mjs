import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Render the illustrated loops at authoring time. The app only decodes the active WebP.
const assets = fileURLToPath(new URL('../src/assets/', import.meta.url))
const size = 608
const step = 8
const cells = size / step
function ease(value) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}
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

const scenes = [
  { name: 'sitting', source: 'roo.webp', crop: 0, frames: 60, delay: 60, field: t => displacement(sitting(t)) },
  { name: 'standing', source: 'roo.webp', crop: 1448, frames: 80, delay: 65, field: t => displacement(standing(t)) },
  { name: 'break', source: 'roo-break.webp', crop: 0, frames: 72, delay: 60, field: stretchField },
]

function displacement(pins) {
  const stride = cells + 1
  const field = new Float32Array(stride * stride * 2)
  for (let row = 0; row <= cells; row++) {
    for (let col = 0; col <= cells; col++) {
      const offset = (row * stride + col) * 2
      for (const [cx, cy, rx, ry, dx, dy, plateau = .23] of pins) {
        const x = (col / cells - cx - dx) / rx
        const y = (row / cells - cy - dy) / ry
        const radius = Math.sqrt(x * x + y * y)
        const weight = 1 - ease((radius - plateau) / (1 - plateau))
        field[offset] -= dx * weight * size
        field[offset + 1] -= dy * weight * size
      }
    }
  }
  return field
}

// For the band, rotate each arm about its shoulder and keep both edges of the
// rubber attached to each grip. The control points are pixels in the 724px print.
function stretchField(phase) {
  const field = new Float32Array((cells + 1) ** 2 * 2)
  const relax = ease((phase - .07) / .37) - ease((phase - .55) / .37)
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
  // Moving least squares fits a local similarity transform from the posed
  // landmarks back to the print. This keeps the face and the fists in proportion.
  const weights = new Float64Array(points.length)
  for (let row = 0; row <= cells; row++) {
    for (let col = 0; col <= cells; col++) {
      const x = col / cells * 724, y = row / cells * 724
      if (x > 580 || y > 350 || (x >= 390 && x <= 430 && y >= 76 && y <= 120)) continue
      let sum = 0, destX = 0, destY = 0, srcX = 0, srcY = 0
      for (let i = 0; i < points.length; i++) {
        const [sx, sy, dx, dy] = points[i]
        const distance = (x - dx) ** 2 + (y - dy) ** 2
        const w = 1 / Math.max(.001, distance * distance)
        weights[i] = w
        sum += w
        destX += w * dx; destY += w * dy
        srcX += w * sx; srcY += w * sy
      }
      destX /= sum; destY /= sum; srcX /= sum; srcY /= sum
      let norm = 0, dot = 0, cross = 0
      for (let i = 0; i < points.length; i++) {
        const [sx, sy, dx, dy] = points[i]
        const px = dx - destX, py = dy - destY
        const qx = sx - srcX, qy = sy - srcY, w = weights[i]
        norm += w * (px * px + py * py)
        dot += w * (px * qx + py * qy)
        cross += w * (px * qy - py * qx)
      }
      const u = x - destX, v = y - destY
      const offset = (row * (cells + 1) + col) * 2
      field[offset] = (srcX + (dot * u - cross * v) / norm - x) * size / 724
      field[offset + 1] = (srcY + (cross * u + dot * v) / norm - y) * size / 724
    }
  }
  return field
}

function renderFrame(pixels, field) {
  const stride = (cells + 1) * 2
  const output = Buffer.from(pixels)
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
          const upper = (y0 * size + x0) * 3, lower = upper + size * 3
          const dest = (y * size + x) * 3
          for (let channel = 0; channel < 3; channel++) {
            const a = pixels[upper+channel] * (1 - ax) + pixels[upper+3+channel] * ax
            const b = pixels[lower+channel] * (1 - ax) + pixels[lower+3+channel] * ax
            output[dest+channel] = Math.round(a * (1 - ay) + b * ay)
          }
        }
      }
    }
  }
  return output
}

const temporary = mkdtempSync(join(tmpdir(), 'pomodoroo-animation-'))
try {
  for (const scene of scenes) {
    const source = join(temporary, 'source.ppm')
    execFileSync('dwebp', [join(assets, scene.source), '-quiet', '-crop', String(scene.crop), '0', '724', '724',
      '-resize', String(size), String(size), '-ppm', '-o', source])
    const ppm = readFileSync(source)
    const pixels = ppm.subarray(-size * size * 3)
    const header = ppm.subarray(0, ppm.length - pixels.length)
    const files = []
    for (let frame = 0; frame < scene.frames; frame++) {
      const file = join(temporary, frame + '.ppm')
      writeFileSync(file, Buffer.concat([header, renderFrame(pixels, scene.field(frame / scene.frames))]))
      files.push(file)
    }
    execFileSync('img2webp', ['-loop', '0', '-kmin', '0', '-lossy', '-q', '82', '-m', '4',
      '-d', String(scene.delay), ...files, '-o', join(assets, 'roo-' + scene.name + '-loop.webp')], { stdio: 'inherit' })
  }
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
