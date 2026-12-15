import { ease, lerp } from './motion.js'
import { aroundCollar } from './settle.js'
import { drawHead, headPose } from './head.js'
import { drawArms, stretchPose } from './stretch.js'
import { furniturePose } from './room.js'
import { coat, denim } from './materials.js'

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
  // The tip thins out as it sweeps across the floor. Use the same two
  // tangents through the moving curl, then open out into each print's arc.
  const innerX = arc(side(154,161,220), tip+48*Math.cos(turn)-22*Math.sin(turn))
  const innerY = arc(side(701,680,730)-48*clear,end-33)
  const outerX = arc(side(30,143,54), tip+48*Math.cos(turn)+22*Math.sin(turn))
  const edge = `C${innerX} ${innerY}
    ${bend+arc(side(45,42,36),43)} ${low+arc(side(59,95,25),41)-4*clear}
    ${bend+71-6*seat+20*step} ${low-23+27*seat}`
  const underside = `C${bend+arc(side(-26,3,-53),-16+30*seat-33*step)} ${low+arc(side(140,128,167),104)-40*clear}
    ${outerX} ${arc(side(650,719,607)-51*clear,end-27)} ${tip} ${end}`
  // Follow the turn of the inner edge. Interpolating the two printed
  // tips directly cuts the end flat halfway through the sweep.
  const taper = (dx, dy, t) =>
    `${arc(tip+dx,lerp(tip,innerX,t))} ${arc(end+dy,lerp(end,innerY,t))}`
  const point = `C${taper(-1,5-6*curl,0)} ${taper(7-12*curl,-2-5*curl,.14)}
    ${taper(25-37*curl,-1-6*curl-step,.34)}`
  const back = `M${x+3} ${y-3+9*step}
    C${x-69-6*seat-step} ${y+65-43*seat-15*step}
    ${bend+20-16*seat+10*step} ${low-103+22*seat+25*step} ${bend} ${low}`
  // Keep the cut end under the thigh as the back of the knee opens.
  const root = `Q${bend+85+30*step-16*seat} ${low-55+2*seat} ${x+36} ${y+106-14*clear-21*Math.sin(Math.PI*seat)}`
  const outline = `${back} ${underside} ${point} ${edge} ${root}Z`
  ctx.save()
  path(outline, swatch('sitting', 43, 532, 37, 55))
  ctx.clip(new Path2D(outline))
  // When the tip curls back under the hip, both standing gradients reach
  // it. Bring the light back around the bend and bound the trouser shadow.
  const cast = ['#7b21019c', '#9d28003d', '#a8380100']
  if (seat < 1) {
    // Both extended tails darken at the tip. Their light follows the
    // length of the tail, with a warmer, deeper orange in the stretch.
    const fill = (scene, sample, light) => {
      const grain = swatch(scene, ...sample)
      grain.setTransform({ e: bend, f: low })
      path(outline, grain)
      path(outline, gradient(tip, end, x-tip, y-end, ...light))
    }
    ctx.globalAlpha = 1 - seat
    fill('standing', [184, 483, 31, 44, [233, 112, 18]],
      ['#cc39008b', '#d2480051', '#de5f0005', '#bc430049', '#e8640000'])
    if (step) {
      ctx.globalAlpha = (1 - seat) * step
      fill('break', [212, 550, 22, 38, [226, 94, 5]],
        ['#a63400b3', '#c3370024', '#c0400000', '#fa851235', '#cb4a0380'])
    }
    ctx.globalAlpha = 1 - seat
    path(outline, gradient(x, y+94, -39, -12, ...cast))
  }
  if (seat) {
    ctx.globalAlpha = seat
    const light = gradient(bend, 457, 216, 195, '#8f2f08ad', '#e5690800', '#9c32043c', '#d058052a')
    light.addColorStop(.86, '#ff801c40')
    path(outline, light)
    const shadow = ctx.createRadialGradient(x+64, y+80, 70, x+64, y+80, 136)
    cast.forEach((color, i) => shadow.addColorStop(i / 2, color))
    path(outline, shadow)
  }
  ctx.globalAlpha = 1
  path(outline, null, '#95300220', 11)
  path(outline, null, '#8d2b033d', 3)
  path(back, null, gradient(bend, low, x-bend, y-low, '#ffb71b00', '#ffad3672'), 14)
  // The dark rim follows the underside of the curl in the seated print.
  if (seat) {
    ctx.globalAlpha = seat
    path(`M${bend} ${low} ${underside}`, null, gradient(bend, low+20, 0, 77, '#6d260a00', '#6d260aba'), 6)
    path(`M${bend+65} ${low+4} ${root}`, null,
      gradient(bend, low, 0, -49, '#73210300', '#732103cb'), 26)
  }
  ctx.globalAlpha = 1 - seat
  path(`M${tip} ${end} ${point} ${edge}`, null,
    gradient(tip, end, x-tip, y-end, '#6d260a8a', '#6d260aba', '#7f2d0100', '#7f2d0100'), 8)
  ctx.restore()
}

function foot({ ctx, path, gradient, print, swatch }, { step, feet }, rear) {
  const { ankle, hem, rearY, rearAngle, forward, angle, scale } = feet
  const x = rear ? feet.rear : ankle
  const y = rear ? rearY : hem + 5*step
  ctx.save()
  ctx.translate(x, y)
  const heel = -94 * Math.sin(rear ? rearAngle : angle) - 2
  const side = rear ? 7 + 7*feet.rearForward : 7
  const inside = rear ? 41 + 4*step : 45 - 4*forward - 5*step
  const shin = `M${side} 0L${heel+3} 82L${heel+29} 75L${inside} 2Z`
  path(shin, swatch('grip', 397, 630, 20, 27), '#702c11')
  ctx.save()
  ctx.clip(new Path2D(shin))
  path(shin, gradient(0, 0, 0, 85, '#892605d9', '#cb400219', '#fc9a2466'))
  path(`M${side} 0 L${heel+3} 82 L${heel+9} 76 L${side+10} 0Z`, '#87200159')
  path('M0 4H46L39 18Q27 29 0 25Z', '#86250377')
  ctx.restore()
  ctx.translate(heel, 94)
  ctx.scale(rear ? .93+.07*step : scale, 1)
  if (rear) {
    ctx.translate(-391, -691)
    print('break', 'M393 660Q405 663 419 664Q531 637 553 692H398Q389 692 393 660')
  } else {
    ctx.translate(-261, -692)
    print('sitting', 'M265 678Q285 657 330 657C392 648 418 663 433 695L264 692Q260 692 265 678')
    // The stretch print spaces the two toe marks farther apart. Spread
    // just the ink about the tip, leaving the planted sole in place.
    if (step) {
      ctx.globalAlpha = ease(0, .12, step)
      ctx.translate(433, 0)
      ctx.scale(1 + .17*step, 1)
      ctx.translate(-433, 0)
      print('sitting', 'M354 661H391Q419 665 431 694L354 692Z')
    }
  }
  ctx.restore()
}

function cuff(pen, { seat, step, feet }, rear) {
  const { ctx, path, gradient } = pen
  const { rear: back, rearY, ankle, hem, forward, width } = feet
  // Follow each ankle separately, even before the weight leaves the seat.
  // The left and right ends of a roll have different foreshortening.
  const overlap = ease(23, 0, back-ankle)
  const left = rear ? -9+step+9*overlap : -5+7*forward+4*step
  const top = rear ? -9-step : -11-4*forward-7*step
  const right = rear ? 55+step : width-5+7*step
  const high = rear ? -9-3*seat-5*step : -7-forward+step
  const turn = right - (rear ? 6+3*seat-3*step : 8+2*forward+6*step)
  const low = high + 23 - forward*(rear ? 0 : 2)
  const bottom = left - (rear ? 7*overlap-3*step : 2+4*forward+5*step)
  const roll = `M${left} ${top} Q24 ${-6+3*step} ${right} ${high}
    L${turn} ${low} Q24 ${low+2+4*step} ${bottom} ${top+23}Z`
  ctx.save()
  ctx.translate(rear ? back : ankle, rear ? rearY : hem)
  ctx.clip(new Path2D(roll))
  coat(pen, roll, { seat, lift: step }, {
    standing: [246, 594, 32, 14], sitting: [303, 590, 22, 16], break: [281, 595, 25, 13],
  })
  const shade = rear ? ['#2338328c', '#162d2df5', '#18323168', '#2037332e', '#142d2abc']
    : ['#102e2df5', '#173b3611', '#fff6b100', '#1b3d3811', '#132e2ba6']
  path(roll, gradient(left, top, right-left, 7+8*step, ...shade))
  path(roll, null, '#17312d50', 2)
  if (rear) {
    ctx.globalAlpha = 1-step
    path('M17 -14H42L20 18H9Z', '#122932aa')
    path(roll, gradient(38, -4, 17, 7, '#13282500', '#15342eb5'))
    ctx.globalAlpha = step
    path('M11 -14L13 18', null, '#0f292caf')
  } else {
    ctx.globalAlpha = step
    path('M47 19L70 -6V20Z', '#1d443fc7')
    ctx.globalAlpha = (1-step)*(1-seat)
    path('M14 -15L10 15', null, '#324f4488')
  }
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
    forward: near, rearForward: far,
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

// Sew the front edge to the cuff. The fork follows the knee and the
// short second stitch turns away from it into the rear leg.
function trouserSeam({ seat, step, joint, waist, belt, feet }, tuck) {
  const { ankle, hem, width } = feet
  const start = ankle + width - 10 + 5*step - seat
  const fork = waist - 23 - 34*step + 114*seat - 23*tuck
  const knee = joint - 39 + 15*seat
  const top = waist - 8 - 14*step - 41*seat
  const high = belt + 22 - 11*step + 30*seat
  // When the rear foot tucks, the paper shows behind the front seam.
  // Leave a narrow strip of denim beyond the stitch down to the cuff.
  const edge = allowance => `${start+allowance} ${hem-2}
    C${start+22+10*step-4*seat+allowance} ${hem-48+16*seat}
     ${fork-14-10*step+13*seat+allowance} ${knee+53-7*step-19*seat} ${fork+allowance} ${knee}
    C${fork+8+10*step-10*seat+allowance} ${knee-31-5*seat}
     ${top-2-3*step+110*seat-18*tuck} ${high+24+13*step-26*seat} ${top} ${high}`
  const seam = edge(0)
  const allowance = 5 * seat * ease(1, .7, feet.rearForward)
  const branch = `M${fork} ${knee}
    Q${fork+11+25*step} ${knee-12-9*step} ${waist-4} ${high+27-26*step}`
  return { seam, outside: allowance ? edge(allowance) : seam, branch, high, top }
}

function legs(pen, pose, x, y, waist) {
  const { seat, step, joint, feet } = pose
  const { ctx, path, gradient, radial, wash } = pen
  const { rear, rearY, ankle, hem } = feet
  const tuck = seat*(1-feet.forward)
  const knee = 236 + 45*step + (75*seat - 23*tuck)*ease(0, .61, seat)
  foot(pen, pose, true)
  const back = `M${waist} ${y-2+51*seat}
    C${waist+2+126*seat+2*step} ${y+38+12*seat} ${rear+84+10*seat-5*step} ${510-5*seat} ${rear+48-2*step-4*seat} ${rearY}
    h-46 L${rear+12-35*step+34*seat} ${joint-38} L${x+15} ${y+37}Z`
  denim(pen, back, pose, 'back')
  path(back, gradient(rear+6*step, rearY, 48, 4, '#171414c4', '#18191b00', '#162a301b'))
  ctx.globalAlpha = 1 - step
  path(back, '#0f10145d')
  ctx.globalAlpha = 1
  const { seam, outside, branch, high, top } = trouserSeam(pose, tuck)
  ctx.save()
  ctx.clip(new Path2D(back))
  // The branch disappears behind the turning knee before its end can
  // cross back over the front stitch.
  ctx.globalAlpha = 1 - ease(.02, .22, seat)
  path(branch, null, gradient(waist, high, -28, 57, '#ffebae48', '#928c6b00'), 13)
  path(branch, null, '#a3a47da6', 1.8)
  ctx.restore()
  cuff(pen, pose, true)

  // Match the near sole's lower perspective line in the wide stance.
  foot(pen, pose, false)
  // Round the crease behind the knee into the back seam as it straightens.
  const round = Math.sin(Math.PI*seat)
  const thigh = knee - (164*seat - 23*tuck)*ease(0, .79, seat)
  const fold = joint - 30*round + 16*(1-seat)*(1-step) + 4*seat
  const trousers = `M${x} ${y-2}
    C${x-41-10*seat-5*step} ${y+70-22*round} ${thigh-37*seat-8*(1-seat)*(1-step)} ${fold-42+22*seat} ${thigh} ${fold}
    C${thigh+52*seat*seat} ${fold+42*(1-seat)*seat}
      ${knee-5*seat} ${fold+seat} ${knee-7*seat-8*tuck} ${fold}
    Q${knee-18*seat-14*tuck+3*step} ${fold+27} ${ankle-2*step} ${hem-2}
    L${outside} L${waist} ${y+49*seat} L${waist-27} ${y}Z`
  denim(pen, trousers, pose, 'front')
  ctx.save()
  ctx.clip(new Path2D(trousers))
  // The standing pocket catches the light below the arm. Keep its short
  // cast shadow up at the waist, leaving the broad thigh grain uncovered.
  ctx.globalAlpha = 1 - seat
  path(trousers, gradient(ankle, hem, 104, 8+14*step, '#0d161c65', '#111a2000', '#111a2000', '#0e171c38'))
  path(trousers, gradient(ankle, hem-42, 0, 42, '#14162100', '#0e1218a1'))
  ctx.globalAlpha = (1 - seat) * (1 - .55*step)
  path(trousers, radial(x+32, y+39, 37, '#d7c89b23', '#e3d3a400'))
  ctx.globalAlpha = (1 - seat) * (1 - step)
  wash(x+56, y+3, 54, 25, '#140f10e1', '#16141695', '#15151800')
  ctx.globalAlpha = seat
  path(trousers, radial(knee-16, joint+1, 63, '#0e0b0bc1', '#16171c65', '#100f0e00'))
  path(trousers, gradient(x, y, 0, 93, '#11192062', '#1a1b1b3a', '#15141800'))
  wash(x+94, y+33, 55, 18, '#140e10c2', '#1c161700')
  ctx.globalAlpha = 1
  path(trousers, null, '#0e121c2c', 19)
  const pocket = `M${x+66+6*seat-3*step} ${y+5+47*seat}
    Q${x+52-16*seat-8*step} ${y+53-18*seat-3*step} ${x+2-6*seat-7*step} ${y+63-14*seat-2*step}`
  path(pocket, null, '#1817147c', 5)
  path(pocket, null, gradient(x, y+57, 57, -22, '#ccbc8c', '#b5b28a', '#979672'), 2.3)
  if (seat > 0) {
    ctx.globalAlpha = seat
    wash(waist+22, y+51, 122, 14, '#ffdd9158', '#d2ae7636', '#d5a36300')
    // The folds fan out from the top of the lap as the seat takes the load.
    const fan = `M${top} ${high}`
    path(`${fan} q-40 -1 -70 19 q24 -11 70 -19
      ${fan} q-27 6 -51 28 q27 -21 51 -28
      ${fan} q-12 5 -19 14 q8 -7 19 -14`, '#adad88ed')
    path(`${fan} q-34 2 -57 13 q20 -8 57 -13`, '#efdfb48f')
    path(`M${knee-7-8*tuck} ${fold} q1 -21 22 -35 q-17 15 -22 35
      m0 0 q8 -17 34 -25 q-26 14 -34 25 l-13 1 l13 -3Z`, '#cec194e6')
  }
  ctx.restore()
  path(`M${seam}`, null, gradient(top, high, 0, hem-high, '#9d977396', '#a7ac83ef', '#99996d78'), 2.2)
  cuff(pen, pose, false)
}

function drawNeck(pen, pose, { x, y, waist, shoulder, top, head, bib, button, side }) {
  const { ctx, path, gradient, wash } = pen
  const { seat, lift } = pose
  const { x: headX, y: headY, neckX, neckY, muzzle, jaw } = head
  const collar = top - 35 - 4*lift
  const throat = shoulder + 19 + 5*seat + 9*lift
  const edge = throat + 20 + 4*seat + 14*lift
  const back = shoulder - 26 - 5*seat + 31*lift
  const nape = `M${neckX} ${neckY}
    C${neckX-12+20*lift-3*seat} ${neckY+23-11*lift} ${back+4*lift} ${top-64+21*lift} ${back} ${top-18}`
  const fur = `${nape}
    Q${shoulder-26+43*lift} ${top+50} ${x+9*lift} ${y}
    L${waist-4} ${y} Q${side+13} ${button} ${side-9} ${button}
    L${throat+6} ${collar} L${muzzle.x+10} ${muzzle.y-6}L${headX-8} ${headY}Z`
  ctx.save()
  ctx.clip(new Path2D(fur))
  ctx.save()
  ctx.translate(headX, headY)
  ctx.rotate(head.angle)
  ctx.scale(head.scale, head.scale)
  coat(pen, 'M-240 -100h440v500h-440Z', pose, {
    sitting: [218, 236, 30, 39, [236, 114, 15]],
    standing: [282, 185, 24, 39, [234, 116, 16]],
    break: [313, 138, 26, 24, [245, 124, 10]],
  })
  ctx.restore()
  // The warm side light crosses the neck towards the collar. When the
  // chin rises, carry the pale muzzle light into the exposed throat.
  path(fur, gradient(shoulder-19+2*lift, top-68, 35, 18, '#9324008c', '#e65d0000', '#ffba42a0'))
  ctx.globalAlpha = 1 - lift
  path(fur, gradient(neckX, neckY-7, 0, 37, '#9f2d0037', '#b13d0000'))
  ctx.globalAlpha = 1
  path(nape, null, '#8025019a', 8)
  ctx.restore()

  // Follow the underside of the muzzle down to the bib. Use the actual
  // golden fur from each neck, including the warmer tint when Roo sits.
  const turn = `C${edge-10-10*lift} ${collar-21} ${jaw.x-18} ${jaw.y+4+8*lift} ${jaw.x} ${jaw.y}`
  const chest = `M${muzzle.x+3} ${muzzle.y-10} L${muzzle.x} ${muzzle.y}
    C${muzzle.x-10+10*lift} ${muzzle.y+16} ${throat-4-4*lift} ${collar-21} ${throat} ${collar}
    L${bib-7} ${button-4} H${side-2}
    Q${edge+14+18*lift} ${collar+21} ${edge} ${collar} ${turn} l-3 -8Z`
  ctx.save()
  ctx.clip(new Path2D(chest))
  coat(pen, chest, pose, {
    sitting: [254, 248, 13, 32], standing: [313, 201, 10, 22], break: [367, 197, 11, 15],
  })
  ctx.globalAlpha = 1 - .9*lift
  path(chest, gradient(muzzle.x, muzzle.y-3, 0, 31, '#a33809be', '#dd68072e', '#e9830a00'))
  const shade = muzzle.x + 14*lift
  ctx.globalAlpha = 1 - lift
  path(`M${shade} ${muzzle.y-5} L${jaw.x+6} ${jaw.y-4} v15 l-20 23Z`,
    gradient(shade, jaw.y-8, 0, 34, '#4e1803', '#943407a3', '#b7490800'))
  ctx.globalAlpha = lift
  wash(jaw.x-12, jaw.y+9, 25, 12, '#d44600cc', '#ed850e98', '#ed950a00')
  path(`M${edge} ${collar} ${turn}`, null, gradient(jaw.x, jaw.y, 0, 24, '#752004', '#8e2802cc', '#8e280200'), 5)
  ctx.globalAlpha = seat
  wash(jaw.x-14, jaw.y, 18, 29, '#7d260079', '#be580300')
  ctx.restore()

  // The far strap lies over the throat. Its outer edge comes into view
  // with the raised shoulder, leaving just a sliver at the desk.
  const strap = `M${edge} ${collar}
    Q${edge+20+20*lift} ${collar+14-2*lift} ${side} ${button-7}
    L${side-5-7*lift} ${button-8}
    Q${edge+13+21*lift} ${collar+18+2*lift} ${edge} ${collar}`
  denim(pen, strap, pose, 'bib')
  path(strap, gradient(edge, collar, 34, 24, '#11171dda', '#222e3488', '#141b20af'))
}

function bibPocket({ ctx, print, path, gradient }, { seat, lift }, bib, button, cloth) {
  // Foreshorten the pocket separately from its brass stud. At full reach
  // the complete pocket returns to its source coordinates under the ring.
  ctx.save()
  ctx.clip(new Path2D(cloth))
  ctx.translate(bib, button)
  ctx.transform(.49+.51*lift, .05*(1-lift), -.085*seat, .64+.27*seat+.36*lift, 3*seat, 0)
  ctx.translate(-397, -271)
  print('grip', 'M404 276L455 272Q464 289 462 337L411 340Z')
  ctx.globalAlpha = 1-lift
  path('M430 270H467V340H430Z', gradient(433, 292, 31, 0, '#120f1300', '#170f154f'))
  ctx.restore()
  ctx.save()
  ctx.translate(bib, button)
  ctx.scale(.77+.23*lift, .79+.09*seat+.21*lift)
  ctx.translate(-397, -271)
  print('grip', 'M387 271A10 10 0 1 1 407 271A10 10 0 1 1 387 271')
  ctx.globalAlpha = ease(.2, .95, lift)
  print('grip', 'M443 261Q448 256 452 260L455 270Q445 273 443 261')
  ctx.restore()
}

function overalls(pen, pose, x, y, waist, shoulder, top, head) {
  const { ctx, path, gradient, radial, wash, print, swatch } = pen
  const { seat, lift } = pose
  const bib = shoulder + 44 + 6*seat + 25*lift
  const button = top + 8 + 4*seat + 14*lift
  const side = bib + 26 + 2*seat + 30*lift
  drawNeck(pen, pose, { x, y, waist, shoulder, top, head, bib, button, side })

  // As the strap rises, reveal the short denim seam just below the fold.
  const strap = shoulder - 28 - 10*seat + 30*lift
  const rim = top - 4 + 11*seat - 32*lift
  const armhole = strap + 9*(1-lift)
  const upright = (1-seat) * (1-lift)
  const pit = shoulder - 12 - 24*seat + 26*lift + 4*upright
  const low = top + 78 + 3*seat + 19*lift
  const edgeY = button - 6
  const arch = top - 48 - 14*seat + 4*lift
  const inset = bib - 11 - 6*lift
  const inner = `C${shoulder+16+22*lift} ${arch+13+11*lift} ${armhole+5} ${arch+12} ${armhole} ${rim+1}`
  const raised = ease(.12, .58, lift)
  const seamX = lerp(strap, pit-3, raised)
  const seamY = lerp(rim, low-22, raised)
  const opening = `L${seamX+9*(1-raised)} ${seamY}
    C${lerp(armhole-3+7*upright, pit-2, raised)} ${lerp(top+24, low-21, raised)}
    ${lerp(pit-11+6*upright, pit-2, raised)} ${low} ${pit+15*(1-lift)} ${low}
    C${shoulder+23+39*lift} ${low+5} ${bib-14+9*lift} ${top+41} ${inset} ${edgeY}`
  const lining = `M${armhole} ${rim}${opening}${inner}Z`
  path(lining, gradient(pit, low, 26, -8, '#ffa831ad', '#ba4004ab', '#8d2b03a6'))
  ctx.save()
  ctx.clip(new Path2D(lining))
  ctx.globalAlpha = 1 - lift
  path(`M${shoulder-19} ${top+7}l30 76h-15Z`,
    gradient(shoulder-3, low, 12, -4, '#67250300', '#67250394', '#672503b0'))
  ctx.globalAlpha = seat
  wash(pit+15, low-23, 31, 46, '#eb690091', '#d8530300')
  path(`M${shoulder-30} ${low}l15 -25l6 27Z`,
    gradient(pit, low, 0, -25, '#ffb733bb', '#ffb73373', '#ffb73300'))
  ctx.globalAlpha = ease(.15, .81, lift)
  // Return the printed grain as the underarm opens to the light.
  path(lining, swatch('break', 367, 274, 10, 26, [251, 187, 66]))
  path(lining, gradient(pit, low, 38, -40, '#ed7508df', '#f58a0ca8', '#ffc34b33'))
  path(`M${armhole} ${rim}Q${pit+17} ${low-61} ${pit+2} ${low}L${pit-17} ${low}Z`, '#ffdc72a6')
  ctx.restore()

  const bibCloth = `M${x-2+2*lift} ${y+4}
    C${x+13*(1-raised)+5*raised} ${y-34} ${seamX-5*raised} ${seamY+32-26*raised} ${seamX} ${seamY}
    ${opening}
    L${side} ${button-9-5*lift}Q${side+10+11*lift} ${button+33} ${waist} ${y+49*seat}
    L${waist-50} ${y+45*seat}L${x} ${y+3}Z`
  denim(pen, bibCloth, pose, 'bib')
  path(bibCloth, gradient(x, y, 152, -40, '#18232a74', '#0510195d', '#0f192035'))
  ctx.save()
  ctx.clip(new Path2D(bibCloth))
  ctx.globalAlpha = 1 - lift
  path(bibCloth, radial(bib-6, low+11, 55, '#100f15bf', '#16131700'))
  ctx.globalAlpha = lift
  path(bibCloth, radial(pit+20, low-12, 72, '#99a3852d', '#c2b58800'))
  ctx.restore()
  ctx.save()
  ctx.globalAlpha = lift
  path(`M${x+63} ${y+5}Q${x+76} ${y-21} ${bib+11} ${button+18}`, null, '#b7b28b88', 1.5)
  ctx.restore()
  const beltSeam = `M${x} ${y}Q${x+25-8*seat} ${y+10+12*seat} ${x+64+8*seat-3*lift} ${y+10+35*seat}`
  path(beltSeam, null, '#10141988', 3)
  path(beltSeam, null, '#a49f76', 1.7)
  ctx.save()
  ctx.globalAlpha = 1-lift
  path(beltSeam, null, gradient(x+27, y, 20, 0, '#1a1e1f00', '#1a1e1fef'))
  ctx.globalAlpha = seat
  path(`M${x+30} ${y+32}l14 -28`, null, '#17171d80', 1.5)
  ctx.globalAlpha = 1
  ctx.translate(x + 43 + 10*seat - 6*lift, y + 22*seat - 6*lift)
  ctx.translate(-369, -362)
  const stud = 'M360 362a9 9 0 1 1 18 0a9 9 0 1 1 -18 0'
  print('grip', stud)
  ctx.globalAlpha = (1 - lift) * (1 - .52*seat)
  path(stud, '#0f1f286d')
  ctx.restore()

  const suspender = `M${strap} ${rim}
    C${strap+4+21*lift} ${arch+8*lift} ${shoulder+18+29*lift} ${arch+13*lift} ${bib+6} ${edgeY}
    L${bib-10} ${button+3} Q${inset+1} ${button+2} ${inset} ${edgeY} ${inner}Z`
  denim(pen, suspender, pose, 'bib')
  path(suspender, gradient(strap, rim, 77, 0, '#0f182c74', '#0f1b1f26', '#101f2a58'))
  ctx.save()
  ctx.globalAlpha = (1 - lift) * (.58 + .42*seat)
  path(suspender, radial(shoulder+13, arch+12, 36, '#eed6a53c', '#ecb96400'))
  ctx.restore()
  bibPocket(pen, pose, bib, button, bibCloth)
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
