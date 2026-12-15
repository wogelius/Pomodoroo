<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import workPosters from './assets/roo.webp'
import bandPoster from './assets/roo-break.webp'
import { loopAt, transition } from './roo/motion.js'
import { createPainter } from './roo/draw.js'
import { loopSize } from './roo/loop.js'

const props = defineProps({ scene: String, visible: Boolean, poster: Object })
const canvas = ref(null)
const phase = ref('poster')
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
const reduced = ref(reduce.matches)
const ready = ref(false)
const work = new Image()
const band = new Image()
work.src = workPosters
band.src = bandPoster

let paint
let pose
let frame
let timer

function stop() {
  cancelAnimationFrame(frame)
  clearTimeout(timer)
}

// Wake only for the next distinct print. Keep the pose actually painted,
// even if a click arrives after the next beat but before its callback.
function playLoop(scene) {
  const start = performance.now()
  function draw() {
    const sample = loopAt(scene, performance.now() - start)
    pose = sample.pose
    paint(pose)
    timer = setTimeout(draw, Math.ceil(start + sample.next - performance.now()))
  }
  draw()
  phase.value = 'idle'
}

watch([() => props.scene, () => props.visible && ready.value && !reduced.value], ([scene, active]) => {
  stop()
  if (!active) {
    phase.value = 'poster'
    pose = null
    return
  }

  paint ??= createPainter(canvas.value, work, band)
  if (!pose) return playLoop(scene)
  const motion = transition(pose, scene)
  const start = performance.now()
  function draw(now) {
    if (now - start >= motion.duration) return playLoop(scene)
    pose = motion.at(now - start)
    paint(pose)
    frame = requestAnimationFrame(draw)
  }
  phase.value = 'moving'
  // The exact starting pose is already on screen.
  frame = requestAnimationFrame(draw)
})

function onReduce() {
  reduced.value = reduce.matches
}

onMounted(async () => {
  reduce.addEventListener('change', onReduce)
  try {
    await Promise.all([work.decode(), band.decode()])
    ready.value = true
  } catch {
    // Leave the matching still visible if either print can't be decoded.
  }
})

onUnmounted(() => {
  stop()
  reduce.removeEventListener('change', onReduce)
})
</script>

<template>
  <img :src="poster.still" :alt="poster.alt" width="724" height="724" draggable="false">
  <canvas ref="canvas" :hidden="phase === 'poster'" :class="{ moving: phase === 'moving' }"
    :width="loopSize" :height="loopSize" aria-hidden="true"></canvas>
  <slot />
</template>

<style scoped>
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
