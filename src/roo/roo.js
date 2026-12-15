import { ease, lerp } from './motion.js'
import { aroundCollar } from './settle.js'
import { drawHead, headPose } from './head.js'
import { drawArms, stretchPose } from './stretch.js'
import { furniturePose } from './room.js'

function tailPose(rise, step) {
  // Lift the tip before the wheels move. The curl unwinds behind the
  // hips and only drops its last few inches once the last wheel is clear.
  const clear = ease(.025, .38, rise) * (1 - ease(.71, .955, rise))
  const curl = 1 - ease(.075, .79, rise)
  return { curl, clear, tip: 24 + 215*curl + 2*step, end: 681 + 8*curl - 11*step - 57*clear }
}

function tail({ ctx, path, gradient, swatch }, { seat, step, tail }, x, y) {
  const { curl, clear, tip, end } = tail
  const bend = 151 - 127*seat + 39*step + 4*clear
  const low = 555 + 14*seat - 19*clear
  const side = (up, down, out) => lerp(up, down, curl) + (out-up)*step
  const sweep = Math.sin(Math.PI * curl)
  const turn = Math.atan2(low-end, bend+33-tip)
  const arc = (rest, moving) => lerp(rest, moving, sweep)
  const innerX = arc(side(179,86,216), tip+48*Math.cos(turn)-22*Math.sin(turn))
  const outerX = arc(side(38,113,53), tip+48*Math.cos(turn)+22*Math.sin(turn))
  const edge = `C${innerX} ${arc(side(701,672,731)-48*clear,end-33)}
    ${bend+36+7*sweep} ${low+51+9*step-10*sweep-4*clear} ${bend+71-6*seat} ${low-23+27*seat}`
  const point = `${tip+25-37*curl} ${end-2-5*curl-5*sweep}`
  ctx.save()
  const outline = `M${x+3} ${y-3+9*step}
    C${x-73-9*step} ${y+54} ${bend+17-17*seat+18*step} ${low-87} ${bend} ${low}
    C${bend-30+30*seat-33*step+14*sweep} ${low+132-40*clear-28*sweep}
     ${outerX} ${arc(side(642,715,608)-51*clear,end-27)} ${tip} ${end}
    Q${tip+3-9*curl} ${end+2-8*curl} ${point}
    ${edge}
    Q${bend+85} ${low-55} ${x+36} ${y+106-14*clear}Z`
  path(outline, swatch('sitting', 43, 532, 37, 55))
  ctx.clip(new Path2D(outline))
  path(outline, gradient(bend, 457, 144, 130, '#8f2f08ad', '#e5690800', '#91240180'))
  // The cast shadow travels with the trousers at the base of the tail.
  path(outline, gradient(x, y+94, -65, -12, '#7b21019c', '#9d28003d', '#a8380100'))
  path(outline, null, '#9530022a', 11)
  path(outline, null, '#8d2b0359', 3)
  path(`M${point} ${edge}`, null, '#6d260aba', 6)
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

// The prints put each seated heel about a foot-width farther out. Tuck
// one foot at a time with the weight still on the stool. From push-off
// to standing the shins, cuffs and soles all share fixed ground contacts.
function feetPose(rise, step) {
  const far = 1 - ease(.005, .135, rise)
  const near = 1 - ease(.135, .30, rise)
  const lift = t => 4*t*(1-t)
  return {
    forward: near,
    rear: 266 + 39*far + 115*step,
    rearY: 598 - 15*lift(far) - 30*Math.sin(Math.PI*step),
    rearAngle: .02 + .12*far - .14*step,
    ankle: 229 + 50*near + 35*step,
    hem: 598 - 16*lift(near),
    angle: .06 + .12*near + .27*step,
    width: 68 - 4*near,
    scale: .96 + .04*near - .1*step,
  }
}

function legs(pen, { seat, step, lean, joint, feet }, x, y, waist) {
  const { ctx, path, gradient, swatch } = pen
  const { rear, rearY, rearAngle, ankle, hem, angle, width, scale } = feet
  const tuck = seat*(1-feet.forward)
  const knee = 236 + 45*step + (75*seat - 23*tuck)*ease(0, .61, seat)
  const cloth = swatch('standing', 251, 430, 52, 77)
  foot(pen, rear, rearY, rearAngle, .93 + .07 * step, true)
  const back = `M${waist-4} ${y-7+56*seat}
    C${waist+112*seat} ${y+82*seat} ${rear+77+14*seat} 510 ${rear+45} ${rearY}
    h-43 L${rear+12-31*step+34*seat} ${joint-38} L${x+15} ${y+37}Z`
  path(back, cloth)
  path(back, gradient(x, y, 147, 87, '#141d23ad', '#20272b36', '#0a0f16a8'))
  cuff(pen, rear-9, rearY+2, .02-.08*step, 59)

  // Match the near sole's lower perspective line in the wide stance.
  foot(pen, ankle, hem + 5*step, angle, scale, false)
  const front = ankle + width
  // Round the crease behind the knee into the back seam as it straightens.
  const round = Math.sin(Math.PI*seat)
  const thigh = knee - (164*seat - 23*tuck)*ease(0, .79, seat)
  const fold = joint - 30*round
  const trousers = `M${x} ${y-2}
    C${x-51} ${y+70-22*round} ${thigh-52*seat} ${fold-42+42*seat} ${thigh} ${fold}
    C${thigh+52*seat*seat} ${fold+42*(1-seat)*seat}
      ${knee} ${joint-15*round-3*seat} ${knee-4*seat-8*tuck} ${joint+12*seat}
    Q${knee-6*seat-24*tuck} ${joint+19+16*seat} ${ankle} ${hem-2}
    L${front-8} ${hem-2}
    C${336+70*seat+42*step-28*tuck} ${503-11*seat+42*step}
    ${362+34*seat+88*step+6*lean} ${452-7*seat+6*step}
    ${waist} ${y+49*seat} L${waist-27} ${y}Z`
  path(trousers, cloth)
  ctx.save()
  ctx.clip(new Path2D(trousers))
  path(trousers, gradient(x-35, y, 115, 158, '#0f171da6', '#3c434725', '#040b1580'))
  path(trousers, null, '#0e121c3d', 19)
  const seam = '#b7b28bcc'
  path(`M${x+66+6*seat} ${y+5+50*seat}Q${x+54} ${y+55-17*seat} ${x+2} ${y+63-8*seat}`, null, seam)
  path(`M${waist-8} ${y+22+28*seat} C${waist+103*seat-10} ${y+78-24*seat}
    ${front+33+12*seat+5*tuck} ${527-30*seat} ${front-6-12*seat} ${hem}`, null, '#98997a')
  if (seat > 0) {
    ctx.globalAlpha = seat
    const rim = ctx.createRadialGradient(waist, y+30, 0, waist, y+30, 96)
    rim.addColorStop(0, '#fcdeae6b')
    rim.addColorStop(.55, '#c2a88317')
    rim.addColorStop(1, '#be946400')
    path(trousers, rim)
    path(`M${x+72} ${y+55}Q${x+86} ${y+49} ${waist-8} ${y+50}
      M${knee-7} ${joint+4}q2 -23 27 -35m-19 20q10 -11 29 -15`, null, '#c0b488df')
    path(`M${x+11} ${y+69}q23 -21 61 -21q-36 4 -61 21`, '#959373c2')
  }
  ctx.restore()
  cuff(pen, ankle-5, hem-2, angle * .46, width+4)
}

function drawNeck({ ctx, path, gradient, swatch }, { seat, lift }, { x, y, waist, shoulder, top, head, bib, button, side }) {
  const { x: headX, y: headY, neckX, neckY } = head
  const jaw = headX - 18 - 12*seat + 35*lift
  const chin = headY + 24 + 11*lift
  const collar = top - 35 - 4*lift
  const throat = shoulder + 21 + 4*seat + 16*lift
  const edge = throat + 18 + 4*seat + 18*lift
  const back = shoulder - 26 - 5*seat + 28*lift
  const nape = `M${neckX} ${neckY}
    C${neckX-12+22*lift-8*seat} ${neckY+23} ${back} ${top-64} ${back} ${top-18}`
  const fur = `${nape}
    Q${shoulder-26+43*lift} ${top+50} ${x+9*lift} ${y}
    L${waist-4} ${y} Q${side+13} ${button} ${side-9} ${button}
    L${throat} ${collar} L${jaw+8} ${chin-6}L${headX-8} ${headY}Z`
  ctx.save()
  ctx.clip(new Path2D(fur))
  ctx.save()
  ctx.translate(headX, headY)
  ctx.rotate(head.angle)
  ctx.scale(head.scale, head.scale)
  ctx.fillStyle = swatch('sitting', 43, 532, 37, 55)
  ctx.fillRect(-240, -100, 440, 500)
  ctx.restore()
  path(fur, gradient(back, neckY, 0, top-neckY, '#ac340800', '#be40057a', '#f0820a59'))
  path(nape, null, '#80250183', 7)
  path(fur, gradient(jaw-34, chin, 46, 3, '#9e340100', '#ac33026e'))
  ctx.restore()

  // Follow the underside of the muzzle down to the bib. Use the actual
  // golden fur from each neck, including the warmer tint when Roo sits.
  const chest = `M${jaw+6} ${chin-13}
    C${jaw-19+9*lift} ${chin+15} ${throat-7-6*lift} ${collar-25} ${throat} ${collar}
    L${bib-7} ${button-4} H${side-4}
    Q${edge+15} ${collar+21} ${edge} ${collar}
    C${edge-9} ${collar-19} ${jaw-2+7*lift} ${chin+22} ${jaw+28+5*lift} ${chin+7-15*lift}Z`
  ctx.save()
  ctx.clip(new Path2D(chest))
  path(chest, swatch('standing', 313, 201, 10, 22))
  if (seat) {
    ctx.globalAlpha = seat
    path(chest, swatch('sitting', 254, 248, 13, 32))
  }
  if (lift) {
    ctx.globalAlpha = lift
    path(chest, swatch('break', 367, 197, 11, 15))
  }
  ctx.globalAlpha = 1
  path(chest, gradient(jaw, chin-3, 0, 31, '#a33809be', '#dd68072e', '#e9830a00'))
  const shade = jaw - 5 + 16*lift
  path(`M${shade} ${chin-3} l26 6 q-16 6 -18 33Z`,
    gradient(shade, chin, 0, 36 - 12*lift, '#4e1803', '#943407a3', '#b7490800'))
  ctx.restore()
}

function overalls(pen, pose, x, y, waist, shoulder, top, head) {
  const { ctx, path, gradient, swatch, print } = pen
  const { seat, lift } = pose
  const bib = shoulder + 44 + 6*seat + 25*lift
  const button = top + 8 + 4*seat + 14*lift
  const side = bib + 31 + 32*lift
  drawNeck(pen, pose, { x, y, waist, shoulder, top, head, bib, button, side })

  const cloth = swatch('standing', 251, 430, 52, 77)
  // As the strap rises, reveal the short denim seam just below the fold.
  const strap = shoulder - 28 - 10*seat + 30*lift
  const rim = top - 4 + 11*seat - 32*lift
  const armhole = strap + 9*(1-lift)
  const upright = (1-seat) * (1-lift)
  const pit = shoulder - 12 - 24*seat + 26*lift + 4*upright
  const low = top + 78 + 19*lift
  const edgeY = button - 6
  const arch = top - 44 - 14*seat
  const inset = bib - 17 + 7*lift
  const inner = `C${shoulder+16+22*lift} ${arch+13+11*lift} ${armhole+5} ${arch+12} ${armhole} ${rim+1}`
  const raised = ease(.12, .58, lift)
  const seamX = lerp(strap, pit-3, raised)
  const seamY = lerp(rim, low-22, raised)
  const opening = `L${seamX+9*(1-raised)} ${seamY}
    C${lerp(armhole-3+7*upright, pit-2, raised)} ${lerp(top+24, low-21, raised)}
    ${lerp(pit-11+6*upright, pit-2, raised)} ${low} ${pit+15*(1-lift)} ${low}
    C${shoulder+23+39*lift} ${low+5} ${bib-22+17*lift} ${top+41} ${inset} ${edgeY}`
  const lining = `M${armhole} ${rim}${opening}${inner}Z`
  path(lining, gradient(pit, low, 26, -8, '#ffa831ad', '#ba4004ab', '#8d2b03a6'))
  ctx.save()
  ctx.clip(new Path2D(lining))
  ctx.globalAlpha = 1 - lift
  path(`M${shoulder-19} ${top+7}l30 76h-15Z`,
    gradient(shoulder-3, low, 12, -4, '#67250300', '#67250394', '#672503b0'))
  ctx.globalAlpha = seat
  path(`M${shoulder-30} ${low}l15 -25l6 27Z`,
    gradient(pit, low, 0, -25, '#ffb733bb', '#ffb73373', '#ffb73300'))
  ctx.globalAlpha = ease(.15, .81, lift)
  path(lining, gradient(pit, low, 38, -40, '#f89b25', '#ffb333d9', '#ffcc51ea'))
  path(`M${armhole} ${rim}Q${pit+17} ${low-61} ${pit+2} ${low}L${pit-17} ${low}Z`, '#ffdc72a6')
  ctx.restore()

  const denim = `M${x-3} ${y+4}
    C${x+13*(1-raised)} ${y-34} ${seamX-7*raised} ${seamY+32-26*raised} ${seamX} ${seamY}
    ${opening}
    L${side} ${button-9}Q${side+11} ${button+33} ${waist} ${y+54*seat}
    L${waist-50} ${y+39*seat}L${x} ${y+3}Z`
  path(denim, cloth)
  path(denim, gradient(x, y, 152, -40, '#1e2b3044', '#08121c7d', '#14232a4a'))
  ctx.save()
  ctx.clip(new Path2D(denim))
  ctx.globalAlpha = lift
  path(`M${x+64} ${y+9}Q${x+76} ${y-21} ${bib+11} ${button+18}`, null, '#b7b28b88', 1.5)
  ctx.restore()
  path(`M${x+2} ${y}Q${x+25} ${y+10} ${x+64} ${y+9}`, null, '#a49f76')
  ctx.save()
  ctx.translate(x + 43 + 10*seat - 6*lift, y + 22*seat - 6*lift)
  ctx.translate(-369, -362)
  print('grip', 'M360 362a9 9 0 1 1 18 0a9 9 0 1 1 -18 0')
  ctx.restore()

  const suspender = `M${strap} ${rim}
    C${strap+4+21*lift} ${arch+13*lift} ${shoulder+18+23*lift} ${arch+16*lift} ${bib+6} ${edgeY}
    L${bib-10} ${button+3} Q${inset+1} ${button+2} ${inset} ${edgeY} ${inner}Z`
  path(suspender, cloth)
  path(suspender, gradient(strap, rim, 77, 0, '#0f182cc0', '#aa80302b', '#101f2a58'))
  ctx.save()
  ctx.translate(bib, button)
  ctx.scale(.54 + .46*lift, .72 + .28*lift)
  ctx.translate(-397, -271)
  print('grip', 'M390 210Q434 227 450 257Q470 318 461 340L406 346L396 283Q380 269 389 259L437 256Q421 230 390 210')
  ctx.restore()
}

// Solve joint positions from the two tracks alone. A reversal can start
// on this exact drawing without carrying a second clock for the expression.
export function bodyPose(keys) {
  const { stretch } = keys
  // The rise includes the preparation and follow-through. Only unfold
  // the seated silhouette once the second foot has taken the weight.
  const rise = 1 - keys.seat
  const seat = 1 - ease(.30, .855, rise)
  const pressure = 1 - ease(.30, .415, rise)
  // Keep the rear sole down through the push off the seat, or plant it
  // before the hips drop back. The standing stretch keeps its full stride.
  const step = ease(.04 + .14*ease(0, .35, keys.seat), .69, stretch)
  const lift = ease(.24, .90, stretch)
  const lean = ease(.005, .36, rise) * (1 - ease(.36, .90, rise))
  const dip = Math.sin(Math.PI * ease(0, .54, stretch))
  const shoulder = 291 - 66 * seat + 37 * step + 30 * lean
  const top = 264 + 60 * seat - 15 * lift + 8 * lean + 14 * dip
  const hip = 258 - 98 * seat + 74 * step + 11 * lean
  const waist = 364 - 83 * seat + 98 * step + 11 * lean
  const belt = 354 + 45 * seat + 13 * step + 3 * lean + 10 * dip
  const joint = 485 + 38*seat + 31*step - 15*Math.sin(Math.PI*seat)
  const pose = { rise, seat, stretch, step, lift, lean, dip, shoulder, top, hip, waist, belt,
    joint, pressure, feet: feetPose(rise, step), tail: tailPose(rise, step), ...furniturePose(rise, stretch), keys }
  return { ...pose, head: headPose(pose), arms: stretchPose(pose) }
}

export function drawRoo(pen, pose) {
  const { hip, waist, belt, shoulder, top, head } = pose
  tail(pen, pose, hip, belt)
  legs(pen, pose, hip, belt, waist)
  pen.ctx.save()
  if (pose.keys.scene === 'break') aroundCollar(pen.ctx, pose.keys)
  drawArms(pen, pose,
    () => overalls(pen, pose, hip, belt, waist, shoulder, top, head),
    insertBand => {
      pen.ctx.save()
      if (pose.keys.follow && pose.keys.scene !== 'break') aroundCollar(pen.ctx, pose.keys)
      drawHead(pen, pose, insertBand)
      pen.ctx.restore()
    })
  pen.ctx.restore()
}
