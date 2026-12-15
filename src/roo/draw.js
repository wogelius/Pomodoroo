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

// A sample can include a broad wash of light, e.g. across the knee.
// Remove it once so it won't repeat at each tile boundary. Keep the
// signed, full-resolution grain over the material's mid-tone.
function tintGrain(brush, tone) {
  const { width, height } = brush.canvas
  const grain = brush.getImageData(0, 0, width, height)
  // Keep both sheets on the CPU. Reading back a separate GPU wash for
  // each swatch can stall the first frame that reveals the moving drawing.
  const small = surface(Math.max(1, Math.round(width/10)), Math.max(1, Math.round(height/10)))
  const wash = small.getContext('2d', { willReadFrequently: true })
  wash.imageSmoothingQuality = 'high'
  wash.drawImage(brush.canvas, 0, 0, small.width, small.height)
  brush.drawImage(small, 0, 0, width, height)
  const light = brush.getImageData(0, 0, width, height).data
  for (let i = 0; i < light.length; i += 4) {
    for (let ch = 0; ch < 3; ch++) grain.data[i+ch] += tone[ch] - light[i+ch]
  }
  brush.putImageData(grain, 0, 0)
}

function ink(ctx, work, band) {
  const swatches = new Map()
  const asset = panel => panel === 'break' ? band : work
  const offset = panel => panel === 'standing' ? 1448 : panel === 'grip' ? 724 : 0

  // Mirror the soft washes at their edges. Keep the direction of the
  // grain intact on cloth, where reflections would make a chevron.
  function swatch(panel, x, y, w, h, tone, piece) {
    const key = [panel, x, y, w, h, tone].join()
    if (!swatches.has(key)) {
      const signs = tone ? [1] : [1, -1]
      const tile = surface(signs.length*w, signs.length*h)
      const brush = tile.getContext('2d', { willReadFrequently: Boolean(tone) })
      for (const sx of signs) {
        for (const sy of signs) {
          brush.setTransform(sx, 0, 0, sy, sx > 0 ? 0 : 2*w, sy > 0 ? 0 : 2*h)
          brush.drawImage(asset(panel), offset(panel)+x, y, w, h, 0, 0, w, h)
        }
      }
      if (tone) tintGrain(brush, tone)
      swatches.set(key, { tile, patterns: new Map() })
    }
    // Give each piece its own transform on the shared tile. WebKit can
    // defer painting the rear leg until the front leg has already moved.
    const { tile, patterns } = swatches.get(key)
    if (!patterns.has(piece)) patterns.set(piece, ctx.createPattern(tile, 'repeat'))
    return patterns.get(piece)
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

  function radial(x, y, radius, ...colors) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }

  // Soft, elliptical light inside an already clipped piece of artwork.
  function wash(x, y, rx, ry, ...colors) {
    if (ctx.globalAlpha < .5 / 255) return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    ctx.fillStyle = radial(0, 0, 1, ...colors)
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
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

  return { ctx, path, oval, gradient, radial, wash, print, swatch }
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
