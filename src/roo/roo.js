import { ease, lerp } from './motion.js'
import { aroundCollar } from './settle.js'
import { drawArms, drawHead } from './stretch.js'

function tail({ ctx, path, gradient, swatch }, { seat, step, lean }, x, y) {
  // Land both edges of the tail on the printed silhouette. The tip follows
  // a different arc from the hips as it curls around the stool.
  const curl = ease(.15, .95, seat)
  const tip = 24 + 215*curl + 2*step
  const end = 681 + 8*curl - 11*step - 9*lean
  const bend = 151 - 127*seat + 39*step - 27*lean
  const low = 555 + 14*seat
  const side = (up, down, out) => lerp(up, down, curl) + (out-up)*step
  const sweep = ease(.04, .30, curl) * (1 - ease(.45, .90, curl))
  const turn = Math.atan2(low-end, bend+33-tip)
  const arc = (rest, moving) => lerp(rest, moving, sweep)
  const innerX = arc(side(179,86,216), tip+46*Math.cos(turn)-16*Math.sin(turn))
  const outerX = arc(side(38,113,53), tip+46*Math.cos(turn)+16*Math.sin(turn))
  const edge = `C${innerX} ${arc(side(701,672,731),end-52)}
    ${bend+36+13*sweep} ${low+51+9*step-10*sweep} ${bend+71-6*seat} ${low-23+27*seat}`
  ctx.save()
  const outline = `M${x+3} ${y-3+9*step}
    C${x-73-9*step} ${y+54} ${bend+17-17*seat+18*step} ${low-87} ${bend} ${low}
    C${bend-30+30*seat-33*step+14*sweep} ${low+132-32*lean-37*sweep}
     ${outerX} ${arc(side(642,715,608),end-36)} ${tip} ${end}
    Q${tip+3-9*curl} ${end+2-8*curl} ${tip+25-37*curl} ${end-2-5*curl}
    ${edge}
    Q${bend+85} ${low-55} ${x+36} ${y+106-33*lean}Z`
  path(outline, swatch('sitting', 43, 532, 37, 55))
  ctx.clip(new Path2D(outline))
  path(outline, gradient(bend, 457, 144, 130, '#8f2f08ad', '#e5690800', '#91240180'))
  path(outline, null, '#95300242', 11)
  path(outline, null, '#8d2b03a6', 3)
  path(`M${tip+25-37*curl} ${end-2-5*curl} ${edge}`, null, '#6d260aba', 6)
  ctx.restore()
}

function foot({ ctx, path, gradient, print, swatch }, x, y, angle, scale, rear) {
  ctx.save()
  ctx.translate(x, y)
  const heel = -94 * Math.sin(angle) - 2
  const shin = `M7 0L${heel+3} 82L${heel+32} 75L45 2Z`
  path(shin, swatch('grip', 397, 630, 20, 27), '#702c11')
  path(shin, gradient(0, 0, 0, 85, '#892605d9', '#cb400219', '#fc9a2466'))
  path(`M6 4L43 5L39 21Q27 26 4 19Z`, '#86250377')
  ctx.translate(heel, 94)
  ctx.scale(scale, 1)
  if (rear) {
    ctx.translate(-391, -691)
    print('break', 'M393 660Q405 663 419 664Q531 637 553 692H398Q389 692 393 660')
  } else {
    ctx.translate(-261, -692)
    print('sitting', 'M265 678Q285 657 330 657C392 648 418 663 433 695L264 692Q260 692 265 678')
  }
  ctx.restore()
}

function cuff({ ctx, print }, x, y, angle, width) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle - .18)
  ctx.scale(width / 75, 1)
  ctx.translate(-259, -592)
  print('break', 'M264 580Q286 586 333 593L320 615Q291 615 256 604Z')
  ctx.restore()
}

function legs(pen, { seat, step, lean }, x, y, waist) {
  const { ctx, path, gradient, swatch } = pen
  const stride = 30 * Math.sin(Math.PI * step)
  const rear = 266 + 39 * seat + 115 * step
  const ankle = 229 + 50 * seat + 35 * step - 7 * lean
  const knee = 236 + 75 * seat + 45 * step + 14 * lean
  const joint = 485 + 38 * seat + 31 * step - 9 * lean
  const width = 68 - 4*seat
  const angle = .06 + .12 * seat + .27 * step
  const cloth = swatch('standing', 251, 430, 52, 77)
  foot(pen, rear, 598 - stride, .02 + .12 * seat - .14 * step, .93 + .07 * step, true)
  const back = `M${waist-4} ${y-7+56*seat}
    C${waist+112*seat} ${y+82*seat} ${rear+77+14*seat} 510 ${rear+45} ${598-stride}
    h-43 L${rear+12-31*step} ${joint-38} L${x+15} ${y+37}Z`
  path(back, cloth)
  path(back, gradient(x, y, 147, 87, '#141d23ad', '#20272b36', '#0a0f16a8'))
  cuff(pen, rear-9, 600-stride, .02-.08*step, 59)

  foot(pen, ankle, 598, angle, .96 + .04 * seat - .1 * step, false)
  const front = ankle + width
  const hem = 598
  const thigh = knee - 158 * ease(.07, 1, seat)
  const trousers = `M${x} ${y-2}
    C${x-51} ${y+70} ${thigh-38*seat-14*lean} ${joint-42+45*seat+18*lean} ${thigh} ${joint+4*seat}
    Q${thigh+20*seat} ${joint+4*seat} ${knee} ${joint}
    Q${knee-4*seat} ${joint+19} ${ankle} ${hem-2}
    L${front-8} ${hem-2}
    C${336+70*seat+42*step+35*lean} ${503-11*seat+42*step}
    ${362+34*seat+88*step+50*lean} ${452-7*seat+6*step}
    ${waist} ${y+49*seat} L${waist-27} ${y}Z`
  path(trousers, cloth)
  ctx.save()
  ctx.clip(new Path2D(trousers))
  path(trousers, gradient(x-35, y, 115, 158, '#0f171da6', '#3c434725', '#040b1580'))
  path(trousers, null, '#0e121c3d', 19)
  const seam = '#b7b28bcc'
  path(`M${x+66} ${y+5}Q${x+54} ${y+55} ${x+2} ${y+63}`, null, seam)
  path(`M${waist-8} ${y+22+28*seat} C${waist+75*seat-10} ${y+78}
    ${front+33+13*seat+24*lean} 527 ${front-6} ${hem}`, null, '#98997a')
  if (seat > 0) {
    ctx.globalAlpha = seat
    const rim = ctx.createRadialGradient(waist, y+30, 0, waist, y+30, 96)
    rim.addColorStop(0, '#fcdeae6b')
    rim.addColorStop(.55, '#c2a88317')
    rim.addColorStop(1, '#be946400')
    path(trousers, rim)
    path(`M${x+9} ${y+58}Q${x+46} ${y+38} ${waist-5} ${y+50}
      M${knee-7} ${joint+4}q2 -23 27 -35m-19 20q10 -11 29 -15`, null, '#c0b488df')
    path(`M${x-15} ${y+51}q42 -19 82 1q-56 -10 -82 -1M${x+11} ${y+69}q23 -21 61 -21q-36 4 -61 21`, '#959373c2')
  }
  ctx.restore()
  cuff(pen, ankle-5, hem-2, angle * .46, width+4)
}

function overalls({ ctx, path, gradient, swatch, print }, pose, x, y, waist, shoulder, top, headX, headY) {
  const { seat, lift } = pose
  const bib = shoulder + 44 + 6*seat + 25*lift
  const button = top + 8 + 4*seat + 14*lift
  const side = bib + 31 + 32*lift
  const throat = headX - 28 + lift*56
  const neck = headY + 25
  const back = shoulder - 30 + 39*lift
  const fur = `M${headX-32-13*lift} ${headY-33}
    Q${headX-76+41*lift} ${headY+19} ${back} ${top-18}
    Q${shoulder-26+43*lift} ${top+50} ${x+9*lift} ${y}
    L${waist-4} ${y} Q${side+13} ${button} ${side-9} ${button}
    Q${throat-21} ${neck+32} ${throat+15} ${neck}Z`
  path(fur, swatch('sitting', 43, 532, 37, 55))
  path(fur, gradient(shoulder-32, 0, 112, 0, '#9d2907a6', '#fb870d33', '#ffbc52ad'))
  const chest = `M${throat-8} ${neck-16} Q${throat-42} ${top-61} ${bib-17-17*lift} ${button+38+47*lift}
    Q${side+6} ${button+57} ${side-36} ${top-32}
    Q${throat-10} ${neck+26} ${throat+28} ${neck-11}Z`
  path(chest, swatch('sitting', 484, 200, 145, 95))
  path(chest, gradient(throat-8, neck-8, 24, 64, '#9e340ae6', '#ffcd65ad', '#ffe299af'))
  path(`M${throat-5} ${neck-1}l18 9q-11 0 -12 15Z`, '#7b270a78')

  const cloth = swatch('standing', 251, 430, 52, 77)
  const armhole = shoulder - 27 + 40*lift
  const denim = `M${x-3} ${y+4}Q${x+8} ${y-29} ${armhole} ${top+2+69*lift}
    C${armhole-8} ${top+107} ${bib+7} ${top+119} ${bib-1} ${button-6}
    L${side} ${button-9}Q${side+11} ${button+33} ${waist} ${y+54*seat}
    L${waist-50} ${y+39*seat}L${x} ${y+3}Z`
  path(denim, cloth)
  path(denim, gradient(x, y, 152, -40, '#1e2b3044', '#08121c7d', '#14232a4a'))
  path(`M${x+64} ${y+9}Q${x+76} ${y-21} ${bib+11} ${button+18}`, null, '#b7b28b88', 1.5)
  path(`M${x+2} ${y}Q${x+25} ${y+10} ${x+64} ${y+9}`, null, '#a49f76')
  ctx.save()
  ctx.translate(x + 43 + 10*seat - 6*lift, y + 22*seat - 6*lift)
  ctx.translate(-369, -362)
  print('grip', 'M360 362a9 9 0 1 1 18 0a9 9 0 1 1 -18 0')
  ctx.restore()

  // Anchor the straps, rivets, pocket and tomato to the same brass button.
  ctx.save()
  ctx.translate(bib, button)
  if (lift < 1) {
    ctx.save()
    ctx.globalAlpha = 1 - ease(.45, .8, lift)
    ctx.scale(.92 + .08*seat, .87 + .13*seat)
    ctx.translate(-275, -336)
    print('sitting', 'M187 332Q196 263 240 284Q265 297 277 330L268 341Q248 284 219 293Q198 296 196 333Z')
    ctx.restore()
  }
  ctx.save()
  ctx.globalAlpha = ease(.3, .65, lift)
  ctx.translate(-397, -271)
  print('grip', 'M330 214Q365 214 397 257L397 272L385 280Q373 240 330 214')
  ctx.restore()
  ctx.scale(.54 + .46*lift, .72 + .28*lift)
  ctx.translate(-397, -271)
  print('grip', 'M390 210Q434 227 450 257Q470 318 461 340L406 346L396 283Q380 269 389 259L437 256Q421 230 390 210')
  ctx.restore()
}

export function drawRoo(pen, pose) {
  const { seat, step, lift, lean, stretch } = pose
  const reach = Math.sin(lift * Math.PI)
  const dip = Math.sin(Math.PI * ease(0, .54, stretch))
  const hip = 258 - 98 * seat + 74 * step
  const waist = 364 - 83 * seat + 98 * step
  const belt = 354 + 45 * seat + 13 * step + 24 * lean + 10 * dip
  const shoulder = 291 - 66 * seat + 37 * step + 18 * lean
  const top = 264 + 60 * seat - 15 * lift + 17 * lean + 20 * dip
  const headX = 343 - 41 * seat - 9 * lift + 31 * lean + 20 * dip + 12 * reach
  const headY = 146 + 46 * seat - 21 * lift + 22 * lean + 23 * dip + 12 * reach
  tail(pen, pose, hip, belt)
  legs(pen, pose, hip, belt, waist)
  pen.ctx.save()
  if (pose.keys.scene === 'break') aroundCollar(pen.ctx, pose.keys)
  drawArms(pen, pose, shoulder, top,
    () => overalls(pen, pose, hip, belt, waist, shoulder, top, headX, headY),
    insertBand => {
      pen.ctx.save()
      if (pose.keys.follow && pose.keys.scene !== 'break') aroundCollar(pen.ctx, pose.keys)
      drawHead(pen, pose, headX, headY, dip, insertBand)
      pen.ctx.restore()
    })
  pen.ctx.restore()
}
