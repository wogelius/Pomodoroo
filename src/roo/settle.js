// Boundaries run through the collar and waistband. The small final arc
// around the collar keeps the keyboard, stool, feet and desk anchored.
const frames = {
  sitting: { waist: 442, collar: 264, pivot: 238, turn: .040,
    mask: 'M159 9H323L373 157L409 203V240L303 253V267H177Z' },
  standing: { waist: 354, collar: 211, pivot: 298, turn: .028,
    mask: 'M206 6H365L452 128V195H362V213H240Z' },
  break: { waist: 363, collar: 331, pivot: 398, turn: -.014,
    mask: 'M54 8H550V337H270L54 171Z' },
}

export function aroundCollar(ctx, keys) {
  const { pivot, collar, turn } = frames[keys.scene]
  ctx.translate(pivot, collar)
  ctx.rotate(turn * keys.follow)
  ctx.translate(-pivot, -collar)
}

export function settle({ ctx, print }, keys, first) {
  const { waist, collar, mask } = frames[keys.scene]
  function drawFrame() {
    if (first) ctx.drawImage(first, 0, 0, 724, 724)
    else print(keys.scene)
  }
  function panel(top, bottom, amount) {
    if (!amount) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, top, 724, bottom - top + 1)
    ctx.clip()
    ctx.globalAlpha = amount
    drawFrame()
    ctx.restore()
  }

  if (keys.chest === 1) {
    drawFrame()
  } else {
    panel(waist, 724, keys.legs)
    panel(collar, waist, keys.chest)
    if (keys.head) {
      ctx.save()
      ctx.clip(new Path2D(`M0 0H724V${collar+1}H0Z ${mask}`), 'evenodd')
      ctx.globalAlpha = keys.head
      drawFrame()
      ctx.restore()
    }
  }
  if (keys.head && keys.follow) {
    ctx.save()
    ctx.globalAlpha = keys.head
    ctx.clip(new Path2D(mask))
    aroundCollar(ctx, keys)
    drawFrame()
    ctx.restore()
  }
}
