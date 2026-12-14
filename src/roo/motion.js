// Two independent tracks let Roo start reaching for the band before he
// finishes standing up. A new click can pick up either track in mid-motion.
export const poses = {
  sitting: { seat: 1, stretch: 0 },
  standing: { seat: 0, stretch: 0 },
  break: { seat: 0, stretch: 1 },
}

export const lerp = (a, b, t) => a + (b - a) * t

export function ease(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// The feet settle before the shoulders. The final nod (or the pull on the
// band) continues to the end of the move. Key this to pose, not wall time,
// so a click in the middle can reuse the same drawing in either direction.
export function closingKeys({ seat, stretch }) {
  const upright = 1 - seat - stretch
  const weight = Math.max(seat, stretch, upright)
  const scene = weight === seat ? 'sitting' : weight === stretch ? 'break' : 'standing'
  const to = poses[scene]
  const lock = ease(.79, .955, weight)
  return {
    scene,
    seat: lerp(seat, to.seat, lock),
    stretch: lerp(stretch, to.stretch, lock),
    legs: ease(.886, .952, weight),
    chest: ease(.914, .965, weight),
    head: ease(.89, .954, weight),
    follow: ease(.78, .925, weight) * (1 - ease(.92, 1, weight)),
  }
}

export function transition(from, scene) {
  const to = poses[scene]
  const rise = Math.abs(to.seat - from.seat)
  const reach = Math.abs(to.stretch - from.stretch)
  const overlap = Math.min(rise, reach)
  const duration = Math.max(250, 960 * rise + 1160 * reach - 700 * overlap)
  const delay = .27 * overlap
  const goingOnBreak = scene === 'break'
  return {
    duration,
    at(ms) {
      const t = ms / duration
      const early = ease(0, 1 - delay, t)
      const late = ease(delay, 1, t)
      return {
        seat: lerp(from.seat, to.seat, goingOnBreak ? early : late),
        stretch: lerp(from.stretch, to.stretch, goingOnBreak ? late : early),
      }
    },
  }
}
