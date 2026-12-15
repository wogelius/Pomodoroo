import { ease, lerp } from './motion.js'
import { coat } from './materials.js'

// Draw through the middle expression in head space. In particular, the
// nose swings out on its arc while the near cheek rolls over the muzzle.
function turn(t, seat) {
  return (a, mid, b, sitting = a) =>
    lerp(a, b, t) + 4*t*(1-t)*(mid - (a+b)/2) + (sitting-a)*seat*(1-t)
}

export function headPose({ rise, seat, lift, dip }) {
  // The head follows the weight shift. The ear tips catch up last.
  const lean = ease(.035, .405, rise) * (1 - ease(.405, .945, rise))
  const ears = ease(.1, .49, rise) * (1 - ease(.49, .99, rise))
  const reach = Math.sin(lift * Math.PI)
  const x = 343 - 41 * seat - 9 * lift + 31 * lean + 20 * dip + 12 * reach
  const y = 146 + 46 * seat - 21 * lift + 11 * lean + 23 * dip + 12 * reach
  const arc = turn(lift, seat)
  const angle = lean*.085 + dip*.14 + seat*.087
  const scale = 1+.08*seat
  // Both pieces of the drawing use the same three points. Keep the local
  // coordinates for the face and project them onto the moving neck.
  const c = scale*Math.cos(angle), s = scale*Math.sin(angle)
  const mark = (u, v) => ({ u, v, x: x + c*u - s*v, y: y + s*u + c*v })
  const cheek = mark(arc(-56, -43, -16, -64), arc(17, 34, 56, 17))
  const muzzle = mark(arc(-22, -19, 6, -29), arc(26, 34, 48, 23))
  const jaw = mark(arc(-3, 10, 46, -7), arc(37, 43, 34, 35))
  const smile = mark(arc(18, 26, 34, 16), arc(14, 10, 1, 10.5))
  const flick = reach*.085 - ears*.10
  const near = {
    x: arc(-22,-30,-38)-3*seat, y: arc(-25,-14,0)-4*seat,
    angle: .27*(1-lift) + flick*.6 - .025*seat,
    width: .9+.1*lift+.077*seat, height: .9+.1*lift+.195*seat,
  }
  const far = {
    x: -12-20*lift-4*seat, y: -31+15*lift-4*seat,
    angle: -.13*lift + flick, width: 1+.28*seat, height: 1+.33*seat-.02*lift,
  }
  return {
    x, y, angle, scale, near, far, cheek, muzzle, jaw, smile,
    noseX: arc(82, 86, 80), noseY: arc(15, -11, -36),
    eyeX: arc(25, 16, 6), eyeY: arc(-3, -8, -10)-4*seat,
    close: ease(.15, .55, lift),
    neckX: cheek.x, neckY: cheek.y,
  }
}

function eye({ ctx, path, oval }, { eyeX, eyeY, close }, lift) {
  ctx.save()
  ctx.translate(eyeX, eyeY)
  ctx.rotate(-.44*lift)
  const black = '#221611'
  // The upper lid covers the pupil. The same stroke becomes the closed eye.
  const start = `${-22+5*close} ${-9+9*close}`
  const inner = -8+3*close, outer = -6+16*close
  const lid = `M${start} C-13 ${inner} 5 ${outer} 14 ${-2+close}`
  if (close < 1) {
    ctx.save()
    const gap = (1-close)**1.55
    const white = `${lid} C5 ${outer+22*gap} -13 ${inner+10*gap} ${start}Z`
    ctx.clip(new Path2D(white))
    path(white, '#ffdf9a')
    oval(2, 0, 6.2, 7, black)
    ctx.restore()
  }
  path(`${lid} l${1+2*close} 2 C4 ${-2+17*close} -14 ${-5+5*close} ${start}`, black)
  path(`M13 0q1 ${-4*close} ${-4*close} ${-9*close}q5 ${6*close} ${9*close} ${9*close}l-4 3`, black)
  path(`M${-20+4*lift} ${-15+3*lift} C-11 ${-28+4*lift} 5 ${-28+2*lift} ${6+2*lift} ${-18+lift}
    Q-5 -22 ${-20+4*lift} ${-15+3*lift}`, black)
  ctx.restore()
}

function face(pen, pose, arc) {
  const { ctx, print, path, gradient } = pen
  const { head, lift } = pose
  const { cheek, muzzle, jaw, noseX: nx, noseY: ny } = head
  const points = (a, m, b, s = a) => a.map((n, i) => arc(n, m[i], b[i], s[i])).join(' ')
  const root = points([-33,-23], [-42,-13], [-48,5], [-42,-31])
  const profile = `M${root}
    C${points([-43,-10,-50,4], [-52,6,-48,20], [-49,42,-30,49], [-53,-17,-58,4])} ${cheek.u} ${cheek.v}`
  const chin = `C${points([-17,31,-10,35], [-13,41,1,44], [19,47,36,41], [-22,30,-15,33])} ${jaw.u} ${jaw.v}
    C${points([37,46,66,42,83,24], [51,45,75,27,85,-2], [68,17,81,-4,84,-30], [30,45,67,44,80,26])}`
  const fur = `${profile} Q${points([-38,19], [-30,37], [-7,50], [-42,15])} ${muzzle.u} ${muzzle.v}
    ${chin} L${nx} ${ny-6}
    C${points([43,-2,53,-21,28,-33], [49,-14,54,-32,23,-39], [43,-24,33,-29,17,-35], [39,-2,58,-26,29,-41])}
    Q${points([-8,-46], [-12,-46], [-21,-47], [-10,-56])} ${root}Z`
  ctx.save()
  ctx.clip(new Path2D(fur))
  coat(pen, fur, pose, {
    sitting: [265, 171, 27, 16, [225, 96, 8]],
    standing: [325, 136, 12, 12, [224, 99, 9]],
    break: [317, 142, 22, 22, [246, 122, 12]],
  })
  path(fur, gradient(0, -41, 0, 58, '#ff912e68', '#ec6c0000', '#b8400007'))
  path(fur, gradient(nx-65, 0, 57-22*lift, 0, '#c1390000', '#a636022b'))
  ctx.globalAlpha = 1 - ease(.02,.35,lift)
  path(`M${muzzle.u-10} ${muzzle.v-13}q5 18 24 20q-16 -5 -24 -20`, '#8b2600b0')
  path(`M${root} L${cheek.u} ${cheek.v} Q${cheek.u+10} -4 ${-19-7*pose.seat} ${-19-8*pose.seat}Z`,
    gradient(-38,-19,7,23,'#531402d1','#8b260000'))
  ctx.globalAlpha = 1
  path(profile, null, '#93330986', 9)
  path(profile, null, '#7421029c', 4+3*lift)
  const pale = `M${nx-4} ${ny+3}
    C${points([37,20,21,0,-5,3], [40,6,26,-4,1,7], [55,-15,29,-11,24,7], [39,19,17,-2,-9,-2])}
    C${points([-19,4,-23,14], [-15,15,-18,25], [19,26,6,34], [-23,-2,-30,9])} ${muzzle.u} ${muzzle.v}
    ${chin}Z`
  coat(pen, pale, pose, {
    sitting: [283, 196, 24, 22], standing: [333, 157, 20, 17], break: [359, 141, 16, 16],
  })
  ctx.globalAlpha = 1 - lift
  path(pale, gradient(25, 4, 0, 32, '#ffb23434', '#ffe68a38'))
  ctx.globalAlpha = 1
  const brow = points([28,-33], [34,-34], [28,-29], [30,-42])
  path(`M${brow} q${6+2*pose.seat} ${-2+4*pose.seat} ${8+7*pose.seat} ${2+10*pose.seat}
    Q${points([31,-30], [37,-31], [29,-25], [35,-35])} ${brow}`, '#391d0c')
  const { u: smileX, v: smileY } = head.smile
  path(`M${smileX} ${smileY} Q${points([35,36,62,36], [47,32,71,20], [57,12,79,-6], [29,35,58,37])}`, null, '#331b0a', 1.8)
  const corner = `${smileX-5+2*lift} ${smileY+1+2*lift}`
  path(`M${corner} q${4-lift} -7 ${10-3*lift} ${-2-5*lift} Q${smileX} ${smileY-1} ${corner}`, '#331b0a')
  eye(pen, head, lift)
  ctx.restore()
  ctx.save()
  ctx.translate(nx, ny)
  ctx.rotate((.5-.09*pose.seat)*(1-lift))
  ctx.scale(.86+.14*lift, .86+.14*lift)
  ctx.translate(-414, -89)
  print('break', 'M401 93Q402 82 415 78Q426 80 420 100Q400 96 401 93Z')
  ctx.restore()
}

function ear(ctx, { x, y, angle, width, height }) {
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(width, height)
}

function nearEar({ ctx, print, path, gradient, swatch }, { lift, seat }) {
  // Only the inside of this ear is reusable. The edges of the source
  // print include the elastic, which must be free to pass behind the ear.
  const tip = '171 45'
  const top = `M${tip} C${225+lift} ${44-6*lift} ${278+4*lift-4*seat} ${71+3*seat} 305 ${117+4*lift}`
  const rim = `C${231+3*lift} ${134-7*seat} ${193-6*lift} ${119-7*lift-7*seat} ${tip}`
  const base = `${296-10*lift-4*seat} ${132+2*lift-4*seat}`
  const outline = `${top} L${base} ${rim}Z`
  ctx.clip(new Path2D(outline))
  path(outline, swatch('standing', 325, 136, 12, 12, [224, 99, 9]))
  path(outline, gradient(231, 110, 31, -52, '#bc34018a', '#f7750600', '#ffa732aa'))
  print('break', 'M180 50C225 52 271 80 298 124C223 122 205 106 180 50')
  path(`M${base} ${rim}`, null, '#6d2003e3', 7)
  path(top, null, gradient(218, 48, 69, 48, '#993200af', '#ed7d0880', '#ffcf58b0'), 3)
}

export function drawHead(pen, pose, insertBand) {
  const { seat, lift, head } = pose
  const { ctx, print, path, gradient } = pen
  const { x, y, angle } = head
  function pivot() {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
  }

  // The far ear goes behind the elastic. Both ears pivot at the roots.
  pivot()
  ear(ctx, head.far)
  ctx.translate(-331, -114)
  const farEar = 'M308 18C342 40 355 79 346 111L325 115C306 99 301 78 308 18'
  path(farEar, gradient(305, 62, 42, -7, '#882400', '#c34104', '#ea6006'))
  print('standing', 'M308 19C342 41 354 79 345 109L332 112Q306 63 306 61Z')
  ctx.restore()
  insertBand()
  pivot()
  ctx.scale(head.scale, head.scale)
  face(pen, pose, turn(lift, seat))
  // The seated ear is taller and narrower. Keep its root on the same
  // pivot, with the printed inner fold and the outer rim travelling together.
  ear(ctx, head.near)
  ctx.translate(-296, -125)
  nearEar(pen, pose)
  ctx.restore()
}
