import { ease } from './motion.js'

// Reuse the printed window light and leaves. Only the space behind Roo and
// the furniture needs filling in, using blank paper from the same panel.
export function drawBackdrop({ ctx, path, oval, print, swatch }, panel) {
  const paper = panel === 'break' ? [530, 2, 190, 340] : [8, 2, 155, 362]
  ctx.fillStyle = swatch(panel, ...paper)
  ctx.fillRect(0, 0, 724, 690)
  if (panel === 'break') {
    print(panel, 'M0 300H208V437L165 539L120 626L69 647H0Z M460 640L477 505L590 343H724V689H560L525 647Z')
    path('M17 689L25 647L31 647L27 689M42 689L53 647L62 647L50 689M77 689L92 638L101 635L87 689M471 689L470 641L478 642L480 689M489 689L495 644L503 645L498 689M515 689L521 647L527 647L524 689', '#ffec9c77')
  }
  ctx.save()
  ctx.translate(0, 689)
  ctx.fillStyle = swatch(panel, 680, 689, 42, 35)
  ctx.fillRect(0, 0, 724, 35)
  ctx.restore()
  print(panel, 'M0 704H724V724H0Z')
  oval(349, 694, 314, 4, '#631c15ac')
  oval(panel === 'break' ? 343 : 257, 692, 191, 6, '#471a1680')
}

// A single patch of sunlight moves up with the worktop. Use paper from
// the two sunlit areas, so the arch never splits into a double exposure.
export function light({ ctx, path, swatch, radial }, seat, stretch) {
  const opacity = 1 - ease(.04, .85, stretch)
  if (opacity === 0) return
  const arch = 'M352 388Q391 263 433 184L690 109V329Z M435 168L690 94V60Q685 19 625 25Q508 31 435 168Z'
  ctx.save()
  ctx.translate(-28*seat, 0)
  ctx.scale(1, 1 + .21*seat)
  const green = swatch('standing', 594, 172, 88, 123)
  const peach = swatch('sitting', 484, 200, 145, 95)
  ctx.globalAlpha = opacity * (1 - .09*seat)
  path(arch, green)
  // The green paper shows through more strongly behind the muzzle.
  ctx.globalAlpha = opacity * (1 - seat)
  path(arch, radial(457, 234, 162, '#a0c68c54', '#a0c68c40', '#a0c68c00'))
  ctx.globalAlpha = opacity * seat * .98
  path(arch, peach)
  ctx.globalAlpha = opacity * .2 * (1 - seat)
  path(arch, null, green, 7)
  ctx.globalAlpha = opacity * .2 * seat
  path(arch, null, peach, 7)
  ctx.globalAlpha = opacity * .08
  path(arch, null, '#fff3b7', 14)
  ctx.restore()
}

// The cushion takes the weight until both feet have found the floor.
// On the way down this same clearance brings it back under the thigh.
export function furniturePose(rise, stretch) {
  const low = 1 - ease(.22, .84, rise)
  // Clear the folded band while the desk is still at sitting height.
  const leave = ease(0, .27, 1-rise) * ease(.025, .16, stretch)
  const slide = ease(.09, .61, stretch)
  return {
    stoolX: -326 * ease(.415, .89, rise),
    desk: { low, y: 321 + 99*low + 22*leave*(1-low), slide: slide + .10*leave*(1-slide) },
  }
}

function stool({ ctx, path, oval, print, swatch, gradient }, offset, pressure) {
  if (offset <= -326) return
  ctx.save()
  ctx.translate(offset, 0)
  path('M110 662L206 634H220L306 661V671L216 651L115 671Z', '#302722')
  for (const [x, y] of [[115,674], [213,681], [306,674]]) oval(x, y, 11, 10, '#241e1b')
  print('sitting', 'M145 554H280Q280 568 261 566H225L223 575L221 576V602H224V634L268 649L265 662L220 652L218 678L209 678V653L148 666L128 660L204 632V603H207V579L181 591L154 605Q145 601 155 594L179 584L205 573H198V566H157Q145 566 145 554')
  path('M128 519H282Q302 519 302 537Q302 556 282 556H128Q108 556 108 537Q108 519 128 519', swatch('sitting', 183, 534, 77, 19))
  print('sitting', 'M112 531L137 522L154 529L289 532V555H129Q110 554 112 531')
  ctx.globalAlpha = pressure
  path('M122 522Q153 516 276 520L296 527Q243 545 122 531Z',
    gradient(0, 523, 0, 13, '#371911bd', '#55251600'))
  ctx.restore()
}

export function drawFurniture(pen, { stoolX, pressure, desk }) {
  stool(pen, stoolX, pressure)
  const { low: seat, y, slide } = desk
  if (slide >= 1) return
  const { ctx, path, print, swatch } = pen
  ctx.save()
  ctx.translate(534 - 28*seat + 398*slide, 0)
  // Keep the wheels on the floor while the inner column travels with the desk.
  ctx.save()
  ctx.scale(1 + .055*seat, 1)
  ctx.translate(-534, 0)
  print('standing', 'M517 480H551V629L651 663Q656 664 655 677C673 699 634 705 647 678L542 654L541 677C558 704 517 703 531 678L527 653L435 675L436 680C450 701 410 704 431 679L430 668Q430 662 439 660L517 629Z')
  ctx.restore()

  ctx.translate(0, y)
  ctx.save()
  ctx.translate(6*(1-seat), 0)
  ctx.scale(.85 + .15*seat, .92 + .08*seat)
  ctx.translate(-506, -420)
  print('sitting', 'M366 439H594Q595 454 583 453L525 459V464H518V506H493V464H486V459L373 453Q366 453 366 439')
  print('sitting', 'M332 420H634Q643 420 643 430Q643 440 634 440H331Q322 440 323 430Q322 420 332 420')
  ctx.restore()
  path(`M-12 77H12V${Math.max(85, 480-y)}H-12Z`, swatch('standing', 524, 417, 18, 54))
  ctx.translate(-534 + 2*seat, -321 - 4*seat)
  print('standing', 'M545 386L571 397L575 397L602 409C610 419 601 426 593 420L570 409L568 404L545 392Z')
  ctx.restore()

  ctx.save()
  ctx.translate(548 - 29*seat + 398*slide, y)
  ctx.scale(.83 + .17*seat, .865 + .135*seat)
  ctx.translate(-519, -420)
  print('sitting', 'M370 410H475L515 316L559 307Q563 307 560 313L522 417Q519 420 516 420H376Q370 420 370 410')
  ctx.restore()
}
