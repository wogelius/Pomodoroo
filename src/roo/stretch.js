import { ease, lerp } from './motion.js'
import { coat } from './materials.js'

// Keep one continuous colour through the joints. Each bone carries its
// own grain, with the turn of the arm controlling which side is lit.
const armFur = {
  sitting: [226, 339, 19, 35, [231, 103, 12]],
  standing: [290, 259, 22, 32, [227, 102, 11]],
  break: [294, 221, 24, 18, [237, 110, 9]],
}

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

function shoulderCap(pen, root, elbow, pose) {
  const { ctx, path, gradient } = pen
  const { seat, lift } = pose
  const length = bone(ctx, root, elbow)
  const roll = ease(.1, .9, lift)
  const width = 1 + .08*seat
  const dx = (elbow[0] - root[0]) / length
  const dy = (elbow[1] - root[1]) / length

  // The grain follows the upper arm. As the fold opens, project its control
  // points from the rib cage back into the rotating arm's coordinates.
  const open = ease(.02, .44, lift)
  const pin = (x, y, ribX, ribY) =>
    `${lerp(x, ribX*dx + ribY*dy, open)} ${lerp(y, (ribY*dx - ribX*dy)/width, open)}`
  const elbowTop = 16 - 2*roll
  const underarm = `${pin(-17, -18, 17+3*lift, 57+13*lift)}
    C${pin(-6, -28, 4, 33)} ${length*.46} ${-21-3*roll} ${length} -21`
  const cap = `M${length} ${elbowTop} Q${length*.55} ${20+2*roll} 17 ${21+9*roll}
    C${-12-5*roll} ${28-3*roll} ${pin(-34-9*seat, 1, 43, lerp(-63, 31, lift))} ${underarm}
    A19 19 0 0 1 ${length} ${elbowTop}Z`
  ctx.scale(1, width)
  ctx.clip(new Path2D(cap))
  coat(pen, cap, pose, armFur)
  ctx.globalAlpha = 1 - roll
  path(cap, gradient(0,-24,0,47, '#ffa23665', '#ce48041a', '#93240386'))
  path(`M0 18Q28 22 ${length} 15Q29 14 0 18`, '#531803')
  ctx.globalAlpha = 1 - ease(.025, .21, lift)
  path(cap, gradient(0,-26,0,9, '#ffe086', '#ffbc48c9', '#ff932000'))
  ctx.globalAlpha = roll
  path(cap, gradient(0,-20,0,44, '#a435003a', '#dc570000', '#ff9f214c'))
  path(`M${underarm}`, null, gradient(length, 0, -length*1.35, 0, '#802300de', '#802300b0', '#80230000'), 8)

  // Keep the crease on the chest as the elbow swings past shoulder height.
  ctx.scale(1, 1/width)
  ctx.rotate(-Math.atan2(dy, dx))
  ctx.globalAlpha = ease(.4, .88, lift)
  path('M-9 -1Q11 10 20 31 Q7 13 -9 -1 M-8 0Q5 16 13 29 Q1 16 -8 0', '#641d04')
  path(`M${elbow[0]-root[0]+7} ${elbow[1]-root[1]+14} l30 32 l-14 -12Z`, '#792001c9')
  ctx.restore()
}

// Align each piece of grain with its bone. Round the elbow in joint space
// so it stays the same size even when the forearm points towards us.
function segment(pen, start, end, pose, far, upper = false) {
  const { ctx, path, gradient } = pen
  const { lift, seat, stretch } = pose
  const length = bone(ctx, start, end)
  // The straightened elbow lies above the middle of the forearm. At
  // the keys the weight sits below it, with a dip along the upper edge.
  const turn = ease(.23, .79, lift)
  // The far forearm shows just above the near one on the keyboard.
  // Let that arch flatten as the wrists lift clear of the desk.
  const arch = far && !upper ? (8-6*seat) * (1 - ease(0, .1, stretch)) : 0
  const radius = far ? (upper ? 17+6*lift : 11+4*lift) : 13+4*seat+8*turn
  const underside = far ? radius-arch : 19+2*seat-6*turn
  const wrist = far ? (upper ? 11+4*lift : 7+lift) : 13-3*turn
  const bend = far ? radius-2+arch : 1+13*turn
  const curve = far ? radius-arch : 15+4*seat-7*turn
  const round = (radius + arch + underside) / 2
  const edge = `M0 ${-radius-arch} Q${length*.55} ${-bend} ${length} ${-wrist-.5*arch}`
  const outline = `${edge}
    L${length} ${far ? wrist : 3+2*turn} Q${length*.5} ${curve} 0 ${underside}
    A${round} ${round} 0 0 1 0 ${-radius-arch}Z`
  ctx.clip(new Path2D(outline))
  coat(pen, outline, pose, armFur)
  if (far) {
    // The far arm leaves the shadow of the bib as the band rises.
    ctx.globalAlpha = 1 - lift
    path(outline, gradient(0, -radius, 0, 2*radius, '#9d320050', '#a5380044', '#67140092'))
    path(outline, gradient(0, 0, length, 0, upper ? '#651a0080' : '#49150196', '#84220075'))
    ctx.globalAlpha = lift
    path(outline, gradient(0, -radius, 0, 2*radius, '#ab37004c', '#af3d001a', '#af3d0013', '#af3d0013', '#721d0099'))
    if (upper) {
      path(`M-8 22Q${length*.5} 14 ${length} 14L0 29Z M-5 21Q8 14 19 5 Q6 12 0 14`, '#682103bf')
    }
  } else {
    ctx.globalAlpha = 1 - turn
    path(outline, gradient(0,-16,0,12, '#ffd568', '#ffad307c', '#ee690000'))
    path(edge, null, gradient(0,0,length,0, '#ffb240bc', '#ffd565', '#ffb24000'), 5)
    path(`M-13 0Q-12 ${-radius-2} 7 ${-radius+1}Q-8 ${-radius+3} -13 0`, '#6c2102')
    ctx.globalAlpha = turn
    path(outline, gradient(0,-22,0,21, '#6d1801', '#bd42027c', '#da54041a', '#f2811300'))
    path(edge, null, '#842101bc', 6)
  }
  ctx.restore()
}

function band({ ctx, path, print }, { left, right, unfold }, lift) {
  if (!unfold) return
  const width = bone(ctx, left, right)
  // A short hanging loop opens below the fists and gradually pulls taut.
  // Even at full extension the original print has a slight upward bow.
  const drop = (1-lift) * (44 + 54*Math.sin(Math.PI*lift))
  // The raised band runs high across the brow, then turns down inside
  // the far paw. Keep the end of that turn pinned to the original grip.
  const edge = y => `M0 ${y} C${width*.24} ${y+drop-9*lift}
    ${width*(.76-.1*lift)} ${y+drop-6*lift} ${width*(1-.066*lift)} ${y-9*lift}
    Q${width*(1-.03*lift)} ${y-9*lift} ${width} ${y}`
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

function paw(pen, [x,y], curl, pose, far) {
  const { ctx, path, gradient, print } = pen
  const { lift } = pose
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((far ? .5 : -.54)*curl*(1-lift))
  // Match corresponding points on the palm, knuckles and fingertips.
  // Once tucked, keep the same outline and restore the printed creases.
  const grip = Math.min(1, curl/.76)
  if (far) {
    // The typing print has one raised paw. Round its knuckles above
    // the same fingertip line, eleven pixels below the wrist.
    const arch = (.2 + .15*pose.seat) * (1-grip)
    ctx.translate(0, -11*arch)
    ctx.scale(1, 1+arch)
  }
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
  coat(pen, palm, pose, armFur)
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
  if (!far) {
    ctx.globalAlpha = 1 - grip
    path('M7 -12Q28 -10 35 11L31 11Q28 -5 7 -12', '#ffcc66b5')
    ctx.globalAlpha = 1
  }
  const shadow = ease(.2, 1, grip) * (1 - ease(.76, 1, curl))
  if (shadow) {
    // Model the thumb as the fingers close so the printed fist can
    // settle over the same shadows on both sides of the band.
    ctx.globalAlpha = shadow
    const thumb = far
      ? 'M-17 -9Q0 -15 2 -4Q4 5 -12 1Q1 5 -1 14Q2 8 1 7Q5 9 10 8Q3 7 2 3Q9 -5 0 -11Q-8 -16 -17 -9'
      : 'M-21 0Q-5 16 0 4L-1 -1Q8 1 6 -9Q14 -8 12 -18Q17 -12 10 -7Q7 0 13 7L7 3Q-7 21 -21 0'
    ctx.save()
    ctx.translate(21*(1-grip), 10*(1-grip))
    path(thumb, '#642204e3')
    ctx.restore()
    path(fingers, null, '#8a2800a6', 3)
    ctx.globalAlpha = 1
  }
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
  segment(pen, far, farElbow, pose, true, true)
  segment(pen, farElbow, right, pose, true)
  torso()
  shoulderCap(pen, near, elbow, pose)
  segment(pen, elbow, left, pose, false)
  head(() => band(pen, arms, lift))
  paw(pen, right, curl, pose, true)
  paw(pen, left, curl, pose, false)
}
