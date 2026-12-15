import { ease, lerp } from './motion.js'

// Both directions run through the same contact poses. Let the fingers clear
// the keys before curling them around the folded elastic at the bib.
export function stretchPose({ seat, stretch, lean, lift, shoulder, top, desk }) {
  const fetch = ease(0, .26, stretch)
  const curl = ease(.075, .24, stretch)
  const unfold = ease(.09, .205, stretch)
  const sweep = Math.sin(lift * Math.PI)
  const reach = 41 * Math.sin(Math.PI * fetch)
  const joint = (x, y, grabX, grabY, endX, endY, arcX, arcY) => [
    lerp(lerp(x, grabX, fetch), endX, lift) + sweep * arcX,
    lerp(lerp(y, grabY, fetch), endY, lift) + sweep * arcY,
  ]
  // Both fingertips stay on the travelling keyboard until pickup.
  const keys = desk.y - 19 - 2*desk.low - reach
  return {
    curl, unfold,
    left: joint(436-54*desk.low, keys, shoulder+43, top+51, 118,121, -35,-12),
    right: joint(451-41*desk.low, keys, shoulder+107,top+45, 473,57, 57,-17),
    elbow: joint(315-67*seat+16*lean, 334+84*desk.low+3*lean, shoulder-25,top+88, 220,179, -49,26),
    farElbow: joint(373-65*seat+18*lean, 320+79*desk.low-reach*.7, shoulder+80,top+96, 443,148, 57,6),
    near: [shoulder+2*seat, top+(5*fetch-3)*(1-lift)],
    far: [shoulder+53+32*lift, top+20-44*lift],
  }
}

function bone(ctx, [x, y], [u, v]) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(v-y, u-x))
  return Math.hypot(u-x, v-y)
}

function shoulderCap({ ctx, path, swatch, gradient }, root, elbow, { seat, lift }) {
  const length = bone(ctx, root, elbow)
  const roll = ease(.1, .9, lift)
  const width = .9 + .1*seat + .1*roll
  const dx = (elbow[0] - root[0]) / length
  const dy = (elbow[1] - root[1]) / length

  // The grain follows the upper arm. As the fold opens, project its control
  // points from the rib cage back into the rotating arm's coordinates.
  const open = ease(.02, .44, lift)
  const pin = (x, y, ribX, ribY) =>
    `${lerp(x, ribX*dx + ribY*dy, open)} ${lerp(y, (ribY*dx - ribX*dy)/width, open)}`
  const underarm = `${pin(-17, -19, 17+3*lift, 57+13*lift)}
    C${pin(-5, -28, 5, 39)} ${length*.46} ${-24+3*roll} ${length} -16`
  const cap = `M${length} 16 Q${length*.55} 20 17 ${22+7*roll}
    C${-12-5*roll} 28 ${pin(-36, 1, 43, lerp(-63, 31, lift))} ${underarm}
    A16 16 0 0 1 ${length} 16Z`
  ctx.scale(1, width)
  ctx.clip(new Path2D(cap))
  path(cap, swatch('sitting', 43, 532, 37, 55))
  path(cap, gradient(0,-29,0,55, '#a7360066', '#e4560055', '#fc9b2333'))
  ctx.globalAlpha = 1 - roll
  path(`M0 19Q28 21 ${length} 15Q29 15 0 19`, '#531803')
  ctx.globalAlpha = 1 - ease(.025, .21, lift)
  path(cap, gradient(0,-26,0,9, '#ffe086', '#ffbc48c9', '#ff932000'))
  ctx.globalAlpha = roll
  path(`M${underarm}`, null, gradient(length, 0, -length, 0, '#802300de', '#8023009b', '#80230000'), 8)

  // Keep the crease on the chest as the elbow swings past shoulder height.
  ctx.scale(1, 1/width)
  ctx.rotate(-Math.atan2(dy, dx))
  ctx.globalAlpha = ease(.4, .88, lift)
  path('M-9 -1Q10 10 20 31 Q7 13 -9 -1 M-9 -1Q5 16 15 30 Q2 16 -9 -1', '#641d04')
  ctx.restore()
}

// Align each piece of grain with its bone. Round the elbow in joint space
// so it stays the same size even when the forearm points towards us.
function segment({ ctx, path, swatch, gradient }, start, end, lift, far, upper = false) {
  const length = bone(ctx, start, end)
  const radius = far ? 11+(upper ? 13 : 4)*lift : 16
  const wrist = upper ? 11+4*lift : 7+2*lift
  const outline = `M0 ${-radius} Q${length*.55} ${-radius+2} ${length} ${-wrist}
    L${length} ${wrist} Q${length*.5} ${radius} 0 ${radius}
    A${radius} ${radius} 0 0 1 0 ${-radius}Z`
  ctx.clip(new Path2D(outline))
  path(outline, swatch('sitting', 43, 532, 37, 55))
  if (far) {
    path(outline, gradient(0, -radius, 0, 2*radius, '#9d320050', '#a5380044', '#67140092'))
    path(outline, gradient(0, 0, length, 0, upper ? '#651a0060' : '#902f002c', '#9c32002b'))
    if (upper) {
      ctx.globalAlpha = lift
      path(`M-8 26Q${length*.5} 15 ${length} 14L0 29Z M-5 20Q8 15 21 5 Q6 12 0 14`, '#682103bf')
    }
  } else {
    const turn = ease(.23, .79, lift)
    ctx.globalAlpha = 1 - turn
    path(outline, gradient(0,-17,0,11, '#ffd568', '#ffad307c', '#ee690000'))
    path('M-13 0Q-12 -17 7 -16Q-8 -13 -13 0', '#6c2102')
    ctx.globalAlpha = turn
    path(outline, gradient(0,-17,0,21, '#6d1801', '#bd42027c', '#da54041a', '#f2811300'))
    path(`M-9 -16Q24 -9 ${length} -8L${length} -13L-8 -23Z`, '#842101bc')
  }
  ctx.restore()
}

function band({ ctx, path, print }, { left, right, unfold }, lift) {
  if (!unfold) return
  const width = bone(ctx, left, right)
  // A short hanging loop opens below the fists and gradually pulls taut.
  // Even at full extension the original print has a slight upward bow.
  const drop = (1-lift) * (44 + 54*Math.sin(Math.PI*lift)) - 8*lift
  const edge = y => `M0 ${y} C${width*.24} ${drop+y} ${width*.76} ${drop+y} ${width} ${y}`
  ctx.scale(1, unfold)
  path(edge(0), null, '#033337', 16)
  path(edge(0), null, '#00484c', 13)
  path(edge(-6.5), null, '#78bba9', 2.5)
  path(edge(6.5), null, '#1c6b6b', 1.5)
  ctx.restore()

  for (const [far, [x,y]] of [left, right].entries()) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((far ? .32 : -.23)*(1-lift))
    ctx.scale(unfold, unfold)
    ctx.translate(far ? -473 : -118, far ? -57 : -121)
    if (far) print('break', 'M490 54Q512 35 518 46L523 61Q520 77 491 64Z')
    else print('break', 'M103 121Q75 119 76 131L83 146Q93 153 109 129Z')
    ctx.restore()
  }
}

function paw({ ctx, path, swatch, gradient, print }, [x,y], curl, lift, far) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((far ? .5 : -.54)*curl*(1-lift))
  // Match corresponding points on the palm, knuckles and fingertips.
  // Once tucked, keep the same outline and restore the printed creases.
  const grip = Math.min(1, curl/.76)
  const p = (open, near, back) => open.map((a,i) => lerp(a, (far ? back : near)[i], grip)).join(' ')
  const palm = `M${p([-22,-2], [-22,-3], [-23,-2])}
    Q${p([-11,-9,-5,-11], [-21,-9,-16,-10], [-22,-11,-16,-15])}
    Q${p([0,-13,7,-12], [-16,-18,-6,-19], [-8,-24,5,-20])}
    Q${p([16,-11,21,-8], [1,-27,11,-20], [16,-19,18,-11])}
    Q${p([31,-2,35,11], [26,-14,25,8], [30,0,18,11])}
    Q${p([29,11,23,11], [24,22,12,22], [8,24,-4,23])}
    Q${p([10,1,1,8], [-7,26,-14,11], [-16,21,-18,14])}
    Q${p([-8,13,-21,10], [-25,5,-22,-3], [-24,5,-23,-2])}Z`
  ctx.clip(new Path2D(palm))
  path(palm, swatch('sitting', 43, 532, 37, 55))
  path(palm, gradient(0,-18,0,39, '#f6861a33', '#c5410011', '#8e2800d9'))
  if (far) {
    ctx.globalAlpha = 1 - grip
    path(palm, '#651a03b0')
    ctx.globalAlpha = 1
  }
  const fingers = `M${p([-2,-5], [-16,-11], [14,-15])}
    Q${p([15,-5,27,12], [-6,0,6,-1], [24,-5,7,9])}
    Q${p([14,-1,-2,-5], [-3,5,-16,-11], [18,-5,14,-15])}
    M${p([2,-13], [-7,-19], [6,-19])}
    Q${p([24,-6,32,12], [4,-15,11,-8], [15,-9,0,5])}
    Q${p([18,-6,2,-13], [5,-11,-7,-19], [12,-8,6,-19])}`
  path(fingers, '#592003')
  if (grip === 1) {
    ctx.globalAlpha = ease(.76, 1, curl)
    ctx.translate(far ? -473 : -118, far ? -57 : -121)
    print('break')
  }
  ctx.restore()
}

export function drawArms(pen, pose, torso, head) {
  const { lift, arms } = pose
  const { left, right, near, far, elbow, farElbow, curl } = arms
  segment(pen, far, farElbow, lift, true, true)
  segment(pen, farElbow, right, lift, true)
  torso()
  shoulderCap(pen, near, elbow, pose)
  segment(pen, elbow, left, lift, false)
  head(() => band(pen, arms, lift))
  paw(pen, right, curl, lift, true)
  paw(pen, left, curl, lift, false)
}
