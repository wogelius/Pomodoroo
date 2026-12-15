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

// Sample from the start of the loop, so a late callback never lengthens it.
// The break holds at both ends of the pull, including across the repeat.
const loops = {
  sitting: { frames: 60, delay: 60 },
  standing: { frames: 80, delay: 65 },
  break: { frames: 72, delay: 60 },
}

export function loopAt(scene, elapsed) {
  const { frames, delay } = loops[scene]
  function sample(index) {
    const phase = (index % frames) / frames
    return scene === 'break' ? ease(.07, .44, phase) - ease(.55, .92, phase) : phase
  }
  const index = Math.floor(elapsed / delay)
  const value = sample(index)
  let next = index + 1
  while (sample(next) === value) next++
  const pose = value ? { ...poses[scene], loop: { scene, value, weight: 1 } } : poses[scene]
  return { pose, next: next * delay }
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
  // Reach as the hips start up. On return let the band lead, bring in
  // the stool under the descending hips, then open the paws over the keys.
  const sitDown = scene === 'sitting'
  const seatStart = sitDown ? .225 * overlap : 0
  const seatEnd = scene === 'break' ? 1 - .30 * overlap : 1
  const reachStart = scene === 'break' ? .18 * overlap : 0
  const reachEnd = sitDown ? 1 - .175 * overlap : 1
  return {
    duration,
    at(ms) {
      if (ms <= 0) return from
      if (ms >= duration) return to
      const t = ms / duration
      const position = {
        seat: lerp(from.seat, to.seat, ease(seatStart, seatEnd, t)),
        stretch: lerp(from.stretch, to.stretch, ease(reachStart, reachEnd, t)),
      }
      // Move the offsets of the last displayed print back to their first
      // frame during the weight shift. A second click inherits what's left.
      if (from.loop && ms < 200) {
        position.loop = { ...from.loop, weight: from.loop.weight * (1 - ease(0, 200, ms)) }
      }
      return position
    },
  }
}
