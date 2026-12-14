import { ease, lerp } from './motion.js'

export function drawHead({ ctx, print, path, swatch }, { seat, lift, lean }, x, y, dip, insertBand) {
  // Put the band between the two ears. Each ear turns about its own root,
  // so looking up doesn't push the tips out of the picture.
  const tilt = lean * .085 + dip * .14
  const flick = Math.sin(lift * Math.PI) * .1 - lean * .07
  if (seat > .75) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    ctx.translate(-302, -192)
    print('sitting', 'M236 192L261 156Q194 132 190 84L184 26Q233 50 266 90L271 24Q324 78 306 141Q338 142 349 170Q356 194 383 207Q405 208 395 223Q372 253 289 228Q243 219 236 192')
    ctx.restore()
    return
  }
  if (seat < .38 && lift === 0) {
    insertBand()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    ctx.translate(-343, -146)
    print('standing', 'M281 174Q295 138 309 124C244 109 247 83 232 21Q277 36 306 68L308 18Q356 53 346 109Q379 104 391 133Q396 145 423 154Q444 155 425 173Q396 199 342 181Q316 170 281 174Z')
    ctx.restore()
    return
  }
  function ear(far) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    if (far) {
      ctx.translate(-13 - 27*lift, -35 - 11*seat + 17*lift)
      ctx.rotate(-.08 - .1*lift + flick)
      const scale = .75 + .25*seat - .05*lift
      ctx.scale(scale, scale)
      ctx.translate(-289, -146)
      print('sitting', 'M271 24Q325 73 306 145L280 158Q254 94 271 24')
    } else {
      ctx.translate(-21 - 2*seat - 17*lift, -26 - 13*seat + 28*lift)
      ctx.rotate(-.1 + .1*seat - .25*lift + flick*.6)
      const scale = .825 + .175*seat + .12*lift
      ctx.scale(scale, scale)
      ctx.translate(-279, -153)
      print('sitting', 'M184 26Q278 74 291 153L278 160C192 135 193 106 184 26')
    }
    ctx.restore()
  }

  ear(true)
  insertBand()
  // The head turn reveals the actual smiling face, including the lock
  // of fur under the ear and the closed eye from the stretch illustration.
  if (lift < .46) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt - .09*(1-seat) - .61*lift)
    const scale = .942 + .058*seat + .045*lift
    ctx.scale(scale, scale)
    ctx.translate(-302, -192)
    print('sitting', 'M235 196Q254 136 304 141Q338 142 349 170Q356 194 383 207Q405 208 395 223Q372 253 289 228Q243 219 235 196')
    if (lift > .24) {
      ctx.globalAlpha = ease(.24, .4, lift)
      path('M299 171Q324 169 348 188Q333 204 312 185Z', swatch('sitting', 43, 532, 37, 55))
      path('M304 175Q333 193 343 181Q334 202 304 175', '#2b1b16')
    }
    ctx.restore()
  } else {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt + .61*(1-lift))
    ctx.translate(-334, -125)
    print('grip', 'M225 116L297 107Q333 76 364 95Q390 94 403 84Q423 68 423 89Q422 120 378 160L369 171L343 176Q319 183 309 182Q290 179 289 171Q279 170 272 157L279 151Q252 161 225 116')
    ctx.restore()
  }
  ear(false)
}

// Attach each printed upper arm and forearm to its two joints. Keep the
// outlines, highlights and elbow creases that were painted on the sleeve.
function arm({ ctx, path, oval, print, swatch }, root, elbow, hand, lift, far) {
  const fur = swatch('sitting', 43, 532, 37, 55)
  const radius = far ? 14 : 18 - 3*lift
  const [ex, ey] = elbow
  const [hx, hy] = hand
  const [sx, sy] = root
  path(`M${sx} ${sy}L${ex} ${ey}L${hx} ${hy}`, null, fur, 21)
  oval(ex, ey, radius-1, radius-1, fur)
  if (!far) oval(sx, sy, 25, 28, fur)

  function segment(panel, from, to, start, end, mask) {
    const dx = end[0] - start[0], dy = end[1] - start[1]
    const axis = Math.atan2(to[1]-from[1], to[0]-from[0])
    const length = Math.hypot(to[0]-from[0], to[1]-from[1])
    ctx.save()
    // Both pieces meet in the same round elbow, regardless of the bend.
    ctx.translate(ex, ey)
    const reverse = from === elbow ? 0 : Math.PI
    ctx.rotate(axis + reverse)
    ctx.clip(new Path2D(`M0 ${-radius}A${radius} ${radius} 0 0 0 0 ${radius}L200 140V-140Z`))
    if (reverse) {
      ctx.rotate(-reverse)
      ctx.translate(-length, 0)
      const reach = 25 + ease(.58, .92, lift)*46
      ctx.clip(new Path2D(`M0 -43H210V43H0Q${-reach*1.35} 18 ${-reach} 0Q${-reach} -23 0 -43`))
    }
    ctx.scale(length / Math.hypot(dx, dy), 1)
    ctx.rotate(-Math.atan2(dy, dx))
    ctx.translate(-start[0], -start[1])
    print(panel, mask)
    ctx.restore()
  }

  if (far) {
    segment('grip', root, elbow, [413,225], [443,150],
      'M393 209L436 135L456 151L434 233Q403 233 393 209Z')
    segment('grip', elbow, hand, [443,150], [473,57],
      'M426 154L458 75L479 71L453 161Q437 153 426 161')
    return
  }

  if (lift < .55) {
    segment('sitting', root, elbow, [225,322], [248,418],
      'M199 319C207 286 232 284 250 306Q263 324 269 401L249 435Q237 438 231 417Q215 370 204 328L199 335Z')
    segment('sitting', elbow, hand, [248,418], [382,397],
      'M235 423Q243 395 270 398Q315 399 369 386L383 406C327 421 277 438 246 438Q236 437 235 423')
  } else {
    segment('grip', root, elbow, [328,249], [220,179],
      'M209 190L227 167L327 213Q369 259 351 310Q327 275 209 190')
    segment('grip', elbow, hand, [220,179], [118,121],
      'M224 197L131 144L142 122Q192 151 232 168Z')
  }
}

function band({ ctx, path, print }, [x, y], [u, v], lift) {
  const width = Math.hypot(u-x, v-y)
  const drop = Math.sin((1-lift) * Math.PI * .83) * 112
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(v-y, u-x))
  if (lift > .975) {
    // Both bights and the thin highlight line up with the grips in the print.
    ctx.scale(width / Math.hypot(355, 64), 1)
    ctx.rotate(Math.atan2(64, 355))
    ctx.translate(-118, -121)
    print('break', 'M76 129Q76 120 103 120L111 129Q89 163 82 143Z M134 106L199 92L209 107L135 122Z M271 80Q395 52 453 45L451 60L283 96Z M490 51Q517 32 520 51Q532 80 490 65Z')
    ctx.restore()
    return
  }
  const line = `M0 0Q${width*.5} ${drop} ${width} 0`
  path(line, null, '#093539', 16)
  path(line, null, '#12635c', 13)
  path(`M0 -6Q${width*.5} ${drop-6} ${width} -6`, null, '#7bc6ac', 3)
  for (const end of [0, width]) {
    ctx.save()
    ctx.translate(end, 0)
    ctx.scale(end ? 1 : -1, 1)
    ctx.rotate(.15 * Math.sin(lift * 10) + (end ? .09 : -.24) * lift)
    path('M7 -5C28 -6 44 -21 44 2S29 9 10 5Z', '#094447', '#50a798')
    path('M13 1Q38 -6 43 2', null, '#68bbaa')
    ctx.restore()
  }
  ctx.restore()
}

function paw({ ctx, print }, [x, y], grip, lift, far) {
  ctx.save()
  ctx.translate(x, y)
  if (grip < 1) {
    ctx.save()
    ctx.globalAlpha = 1 - grip
    ctx.rotate(-.22 * grip)
    ctx.scale(far ? .77 : .92, .91)
    ctx.translate(far ? -409 : -382, -396)
    print('sitting', far
      ? 'M382 388Q427 371 446 409H393L382 397Z'
      : 'M350 390Q403 368 427 409H384L363 409Z')
    ctx.restore()
  }
  if (grip > 0) {
    ctx.globalAlpha = grip
    ctx.rotate((far ? .65 : -.9) * (1 - lift))
    if (far) {
      ctx.translate(-473, -57)
      print('break', 'M454 73Q442 47 458 46Q464 33 478 39Q494 41 496 53Q499 69 479 79L465 82Z')
    } else {
      ctx.translate(-118, -121)
      print('break', 'M98 121Q95 110 104 110Q105 98 116 99Q137 93 141 117L146 133L128 143Q96 146 98 121')
    }
  }
  ctx.restore()
}

export function drawArms(pen, { seat, stretch, lean, lift }, shoulder, top, torso, head) {
  const fetch = ease(0, .28, stretch)
  const grip = ease(.16, .27, stretch)
  const sweep = Math.sin(lift * Math.PI)
  const tug = Math.sin(Math.PI * ease(.73, .94, stretch))
  const reach = 30 * Math.sin(Math.PI * fetch) + 22 * lean
  const joint = (x, y, grabX, grabY, endX, endY, arcX, arcY) => [
    lerp(lerp(x, grabX, fetch), endX, lift) + sweep * arcX,
    lerp(lerp(y, grabY, fetch), endY, lift) + sweep * arcY,
  ]
  const keys = 302 + 97 * ease(.02, .98, seat) - reach
  const left = joint(438-56*seat, keys, shoulder+42, top+71, 118-10*tug,121-5*tug, -35,-18)
  const right = joint(462-52*seat, keys-1, shoulder+107,top+63, 473+9*tug,57-6*tug, 57,-17)
  const elbow = joint(315-67*seat, 334+84*seat-lean*12, shoulder-25,top+93, 220,179, -41,28)
  const farElbow = joint(373-65*seat, 320+79*seat-reach, shoulder+82,top+105, 443,148, 67,11)
  arm(pen, [shoulder+53+32*lift, top+20-44*lift], farElbow, right, lift, true)
  torso()
  arm(pen, [shoulder,top], elbow, left, lift, false)
  // The band passes behind the muzzle and in front of the far ear.
  head(() => {
    if (grip === 0) return
    pen.ctx.save()
    pen.ctx.globalAlpha = grip
    band(pen, left, right, lift)
    pen.ctx.restore()
  })
  paw(pen, right, grip, lift, true)
  paw(pen, left, grip, lift, false)
}
