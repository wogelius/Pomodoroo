<script setup>
import { onUnmounted, ref, watch } from 'vue'
import workPosters from './assets/roo.webp'
import bandPoster from './assets/roo-break.webp'
import { poses, transition } from './roo/motion.js'
import { createPainter } from './roo/draw.js'

const props = defineProps({ scene: String, visible: Boolean, poster: Object })
const canvas = ref(null)
const phase = ref('idle')
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
const work = new Image()
const band = new Image()
work.src = workPosters
band.src = bandPoster

let paint
let pose
let frame
const firstFrames = new Map()

// Decode the default frame without starting playback. In the keyboard
// loops the paws are already a few pixels away from the original drawing.
async function prepareLoop(scene, url) {
  if (firstFrames.has(scene)) return
  firstFrames.set(scene, null)
  try {
    const response = await fetch(url)
    const first = await createImageBitmap(await response.blob())
    if (firstFrames.has(scene)) firstFrames.set(scene, first)
    else first.close()
  } catch {
    // The full-resolution poster remains usable if bitmap decoding fails.
    firstFrames.delete(scene)
  }
}

function stop() {
  cancelAnimationFrame(frame)
  phase.value = 'idle'
  pose = null
}

// Keep the finished canvas over the poster until WebKit has decoded the
// loop. A late load event for the still must not uncover it too early.
function showLoop(event) {
  if (phase.value !== 'landing') return
  if (event.type === 'error' || event.target.currentSrc === new URL(props.poster.loop, document.baseURI).href) stop()
}

// Only a visible scene change starts a transition, never a timer tick.
watch([() => props.scene, () => props.visible], ([scene, visible], [previous, wasVisible]) => {
  // Don't cache empty fabric or background patterns while an image is
  // still loading. Its dimensions can be available before its pixels.
  const ready = work.complete && work.naturalWidth && band.complete && band.naturalWidth
  if (!visible || !wasVisible || reduce.matches || !ready) {
    stop()
    return
  }

  cancelAnimationFrame(frame)
  prepareLoop(scene, props.poster.loop)
  paint ??= createPainter(canvas.value, work, band)
  const motion = transition(pose ?? poses[previous], scene)
  const start = performance.now()
  function draw(now) {
    if (now - start >= motion.duration) {
      pose = poses[scene]
      paint(pose, firstFrames)
      phase.value = 'landing'
      return
    }
    pose = motion.at(now - start)
    paint(pose, firstFrames)
    frame = requestAnimationFrame(draw)
  }
  phase.value = 'moving'
  draw(start)
})

reduce.addEventListener('change', stop)
onUnmounted(() => {
  stop()
  for (const first of firstFrames.values()) first?.close()
  firstFrames.clear()
  reduce.removeEventListener('change', stop)
})
</script>

<template>
  <!-- Load the idle loop only after the landing. Otherwise the WebP is
       already a second into its next movement when the canvas disappears. -->
  <picture :key="scene">
    <source v-if="visible && phase !== 'moving'" media="(prefers-reduced-motion: no-preference)" :srcset="poster.loop">
    <img :src="poster.still" :alt="poster.alt" width="608" height="608" draggable="false"
      @load="showLoop" @error="showLoop">
  </picture>
  <slot />
  <canvas ref="canvas" :hidden="phase === 'idle'" width="608" height="608" aria-hidden="true"></canvas>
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
