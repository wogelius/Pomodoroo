import { closingKeys, ease } from './motion.js'
import { drawBackdrop, drawFurniture, light } from './room.js'
import { bodyPose, drawRoo } from './roo.js'
import { settle } from './settle.js'
import { loopSize, loopField, renderFrame } from './loop.js'

// Art direction and pivot points are in the original prints' 724px coordinates.
const size = 724

function surface(width, height) {
  const tile = document.createElement('canvas')
  tile.width = width
  tile.height = height
  return tile
}

function ink(ctx, work, band) {
  const swatches = new Map()
  const asset = panel => panel === 'break' ? band : work
  const offset = panel => panel === 'standing' ? 1448 : panel === 'grip' ? 724 : 0

  // Sample the paper, denim and fur of the illustrations. Mirrored edges
  // keep the brush marks continuous where a moving outline needs more ink.
  function swatch(panel, x, y, w, h) {
    const key = [panel, x, y, w, h].join()
    if (!swatches.has(key)) {
      const tile = surface(2 * w, 2 * h)
      const brush = tile.getContext('2d')
      for (const sx of [1, -1]) {
        for (const sy of [1, -1]) {
          brush.setTransform(sx, 0, 0, sy, sx > 0 ? 0 : 2*w, sy > 0 ? 0 : 2*h)
          brush.drawImage(asset(panel), offset(panel)+x, y, w, h, 0, 0, w, h)
        }
      }
      swatches.set(key, ctx.createPattern(tile, 'repeat'))
    }
    return swatches.get(key)
  }

  function path(d, fill, stroke, width = 2) {
    // At vanishing opacity WebKit can paint a clipped gradient solid white.
    // Skip layers that would round to zero in the 8-bit output anyway.
    if (ctx.globalAlpha < .5 / 255) return
    const shape = new Path2D(d)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(shape)
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke(shape)
    }
  }

  function gradient(x, y, dx, dy, ...colors) {
    const g = ctx.createLinearGradient(x, y, x + dx, y + dy)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }

  function oval(x, y, rx, ry, fill) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
    ctx.fillStyle = fill
    ctx.fill()
  }

  // Cut out rigid props, paws and facial features from the original artwork.
  function print(panel, mask) {
    ctx.save()
    if (mask) ctx.clip(new Path2D(mask))
    ctx.drawImage(asset(panel), offset(panel), 0, size, size, 0, 0, size, size)
    ctx.restore()
  }

  return { ctx, path, oval, gradient, print, swatch }
}

// Reuse a single sheet for the active print. The transition and the idle
// loop sample the same frame zero, including on the very first visit.
function loopPainter(pen, work, band) {
  const sheet = surface(loopSize, loopSize)
  // Keep the pixel buffer on the CPU. Rapid putImageData/drawImage pairs
  // on an accelerated sheet can swap red and blue in WebKit.
  const ctx = sheet.getContext('2d', { alpha: false, willReadFrequently: true })
  ctx.scale(loopSize / size, loopSize / size)
  const { print } = ink(ctx, work, band)
  const frame = ctx.createImageData(loopSize, loopSize)
  let pixels, scene, previous
  return (keys, loop) => {
    if (scene !== keys.scene) {
      scene = keys.scene
      print(scene)
      pixels = ctx.getImageData(0, 0, loopSize, loopSize).data
      previous = null
    }
    if (previous !== loop) {
      renderFrame(pixels, loopField(scene, loop), frame.data)
      ctx.putImageData(frame, 0, 0)
      previous = loop
    }
    settle(pen, keys, sheet)
  }
}

export function createPainter(canvas, work, band) {
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.scale(canvas.width / size, canvas.height / size)
  ctx.lineCap = ctx.lineJoin = 'round'
  const pen = ink(ctx, work, band)
  const paintLoop = loopPainter(pen, work, band)
  const rooms = {}
  function background(panel, opacity) {
    if (opacity <= 0) return
    if (!rooms[panel]) {
      const sheet = surface(size, size)
      drawBackdrop(ink(sheet.getContext('2d'), work, band), panel)
      rooms[panel] = sheet
    }
    ctx.globalAlpha = opacity
    ctx.drawImage(rooms[panel], 0, 0)
    ctx.globalAlpha = 1
  }

  return position => {
    const keys = closingKeys(position)
    const { seat, stretch } = keys
    const loop = position.loop?.scene === keys.scene ? position.loop : undefined
    if (keys.chest === 1) return paintLoop(keys, loop)
    const pose = bodyPose(keys)
    background('standing', 1)
    background('sitting', seat)
    background('break', ease(.04, .85, stretch))
    light(pen, seat, stretch)
    drawFurniture(pen, pose)
    drawRoo(pen, pose)

    if (keys.legs || keys.head) paintLoop(keys, loop)
  }
}
