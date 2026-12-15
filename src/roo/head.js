import { ease, lerp } from './motion.js'

// Draw through the middle expression in head space. In particular, the
// nose swings out on its arc while the near cheek rolls over the muzzle.
function turn(t) {
  return (a, mid, b) => lerp(a, b, t) + 4*t*(1-t)*(mid - (a+b)/2)
}

export function headPose({ rise, seat, lift, dip }) {
  // The head follows the weight shift. The ear tips catch up last.
  const lean = ease(.035, .405, rise) * (1 - ease(.405, .945, rise))
  const ears = ease(.1, .49, rise) * (1 - ease(.49, .99, rise))
  const reach = Math.sin(lift * Math.PI)
  const x = 343 - 41 * seat - 9 * lift + 31 * lean + 20 * dip + 12 * reach
  const y = 146 + 46 * seat - 21 * lift + 11 * lean + 23 * dip + 12 * reach
  const arc = turn(lift)
  const angle = lean*.085 + dip*.14 + seat*.087
  const scale = 1+.08*seat
  const cheekX = arc(-55, -43, -16)
  const cheekY = arc(19, 34, 57)
  // Register the end of the cheek on the moving neck, even during the nod.
  return {
    x, y, angle, scale, cheekX, cheekY, ears,
    noseX: arc(82, 86, 80), noseY: arc(15, -11, -36),
    eyeX: arc(25, 16, 6), eyeY: arc(-3, -8, -10)-4*seat,
    close: ease(.15, .55, lift),
    neckX: x + scale*(cheekX*Math.cos(angle) - cheekY*Math.sin(angle)),
    neckY: y + scale*(cheekX*Math.sin(angle) + cheekY*Math.cos(angle)),
  }
}

function eye({ ctx, path, oval }, { eyeX, eyeY, close }, lift) {
  ctx.save()
  ctx.translate(eyeX, eyeY)
  ctx.rotate(-.44*lift)
  const black = '#221611'
  // The upper lid covers the pupil. The same stroke becomes the closed eye.
  const start = `${-22+5*close} ${-9+8*close}`
  const inner = -8+5*close, outer = -6+15*close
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
  path(`${lid} l1 2 C4 ${-2+17*close} -14 ${-5+4*close} ${start}`, black)
  path(`M13 0q1 ${-4*close} ${-4*close} ${-8*close}q5 ${6*close} ${8*close} ${7*close}l-4 3`, black)
  path(`M${-20+4*lift} ${-15+3*lift} Q-8 -31 ${6+2*lift} ${-18+lift}
    Q-5 -21 ${-20+4*lift} ${-15+3*lift}`, black)
  ctx.restore()
}

function face(pen, head, lift, arc) {
  const { ctx, print, path, swatch, gradient } = pen
  const { cheekX, cheekY, noseX: nx, noseY: ny } = head
  const points = (a, m, b) => a.map((n, i) => arc(n, m[i], b[i])).join(' ')
  const cheek = `M${points([-33,-23], [-42,-13], [-48,5])}
    C${points([-43,-7,-49,5], [-52,6,-48,20], [-49,34,-38,46])} ${cheekX} ${cheekY}`
  const chin = `C${points([42,49,69,34,83,23], [50,41,75,27,85,-2], [63,29,81,-9,86,-30])}`
  const jaw = points([-6,38], [8,43], [9,47])
  const fur = `${cheek} Q${points([-26,30], [-19,45], [3,55])} ${jaw}
    ${chin} L${nx} ${ny-6}
    C${points([43,-2,53,-21,28,-33], [49,-14,54,-32,23,-39], [43,-24,36,-32,17,-36])}
    Q${points([-8,-46,-33,-23], [-12,-46,-42,-13], [-27,-45,-48,5])}Z`
  ctx.save()
  ctx.clip(new Path2D(fur))
  path(fur, swatch('sitting', 43, 532, 37, 55))
  path(fur, gradient(0, cheekY-2, 2, -54, '#ec690500', '#da4b0080', '#fb831698'))
  ctx.globalAlpha = 1 - ease(.02,.35,lift)
  path('M-32 15q6 19 23 19q-17 -5 -23 -19', '#8b2600b0')
  ctx.globalAlpha = 1
  path(cheek, null, '#93330986', 9)
  path(cheek, null, '#7421029c', 4)
  const muzzle = `M${nx-4} ${ny+3}
    C${points([37,20,21,0,-5,3], [40,6,26,-4,1,7], [57,-16,29,-11,24,7])}
    Q${points([-23,6,-22,27], [-18,14,-20,32], [17,27,6,42])}
    Q${points([-13,37], [-9,42], [4,47])} ${jaw} ${chin}Z`
  path(muzzle, swatch('standing', 313, 201, 10, 22))
  path(muzzle, gradient(25, 0, 8, 38, '#ffbb4099', '#ffdb7599'))
  path(`M${arc(30,34,28)} ${arc(-32,-34,-31)}q4 -1 9 2l-5 1Z`, '#5b2708')
  const smileX = arc(19, 26, 34), smileY = arc(14, 10, 1)
  path(`M${smileX} ${smileY} Q${points([35,36,64,36], [47,32,71,20], [54,13,80,-7])}`, null, '#331b0a', 1.8)
  path(`M${smileX-5} ${smileY+1}q4 -6 10 -2q-6 0 -10 2`, '#331b0a')
  eye(pen, head, lift)
  ctx.restore()
  ctx.save()
  ctx.translate(nx, ny)
  ctx.rotate(.58*(1-lift))
  ctx.scale(.86+.14*lift, .86+.14*lift)
  ctx.translate(-414, -89)
  print('break', 'M401 93Q402 82 415 78Q426 80 420 100Q400 96 401 93Z')
  ctx.restore()
}

export function drawHead(pen, { seat, lift, head }, insertBand) {
  const { ctx, print } = pen
  const { x, y, angle } = head
  const arc = turn(lift)
  const flick = Math.sin(lift*Math.PI)*.085 - head.ears*.10
  function pivot() {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
  }

  // The far ear goes behind the elastic. Both ears pivot at the roots.
  pivot()
  ctx.translate(-12-20*lift-4*seat, -31+15*lift-4*seat)
  ctx.rotate(-.13*lift + flick)
  ctx.scale(1+.28*seat, 1+.35*seat)
  ctx.translate(-331, -114)
  print('standing', 'M308 18C342 41 355 79 345 110L325 115Q297 78 308 18')
  ctx.restore()
  insertBand()
  pivot()
  ctx.scale(head.scale, head.scale)
  face(pen, head, lift, arc)
  ctx.translate(arc(-22,-30,-38)-3*seat, arc(-25,-14,0)-4*seat)
  ctx.rotate(.27*(1-lift) + flick*.6 - .025*seat)
  const scale = .9+.1*lift+.17*seat
  ctx.scale(scale, scale)
  ctx.translate(-296, -125)
  print('break', 'M171 45Q247 38 305 121L290 134C213 129 193 110 171 45Z')
  ctx.restore()
}
