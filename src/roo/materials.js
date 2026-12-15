// Blend on the moving pose. Selecting the nearest print for the landing
// must never switch a material halfway through a movement.
function blend(ctx, seat, reach, paint) {
  const opacity = ctx.globalAlpha
  // Even an opaque fill has translucent edge pixels. Keep the base under
  // them through the last fraction of a turn so the rim cannot pop.
  paint('standing')
  if (seat) {
    ctx.globalAlpha = opacity * seat
    paint('sitting')
  }
  if (reach) {
    ctx.globalAlpha = opacity * reach
    paint('break')
  }
  ctx.globalAlpha = opacity
}

export function coat({ ctx, path, swatch }, shape, { seat, lift }, samples) {
  blend(ctx, seat, lift, scene => path(shape, swatch(scene, ...samples[scene])))
}

// Cut clear of seams and folds. The pin pairs are the hip and ankle, the
// rear waist and ankle, and the shoulder and hip in each resting drawing.
const fabric = {
  sitting: {
    cloth: [146, 470, 103, 45, [53, 57, 57]], front: [160, 399, 279, 598],
    back: [281, 399, 305, 598], bib: [225, 324, 160, 399],
  },
  standing: {
    cloth: [259, 427, 51, 101, [44, 55, 58]], front: [258, 354, 229, 598],
    back: [364, 354, 266, 598], bib: [291, 264, 258, 354],
  },
  break: {
    cloth: [300, 433, 70, 83, [40, 54, 57]], front: [332, 367, 264, 598],
    back: [462, 367, 381, 598], bib: [328, 249, 332, 367],
  },
}

// Keep the weft horizontal and carry the warp along the leg or bib. At
// rest every pixel in the original sample lands on its print coordinate.
function clothTransform([sx, sy], [ax, ay, bx, by], [x, y, u, v]) {
  const c = (u-x - (bx-ax)) / (by-ay)
  const d = (v-y) / (by-ay)
  return { a: 1, b: 0, c, d, e: x + (sx-ax) + c*(sy-ay), f: y + d*(sy-ay) }
}

export function denim({ ctx, path, swatch }, outline, pose, piece) {
  const { seat, step, shoulder, top, hip, belt, waist, feet } = pose
  const pins = piece === 'bib' ? [shoulder, top, hip, belt]
    : piece === 'back' ? [waist, belt, feet.rear, feet.rearY]
    : [hip, belt, feet.ankle, feet.hem]
  blend(ctx, seat, step, scene => {
    const source = fabric[scene]
    const weave = swatch(scene, ...source.cloth, piece)
    weave.setTransform(clothTransform(source.cloth, source[piece], pins))
    path(outline, weave)
  })
}
