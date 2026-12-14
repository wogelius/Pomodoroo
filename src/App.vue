<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import workPosters from './assets/roo.webp'
import bandPoster from './assets/roo-band.webp'
import sittingLoop from './assets/roo-sitting-loop.webp'
import standingLoop from './assets/roo-standing-loop.webp'
import breakLoop from './assets/roo-break-loop.webp'

const day = ref(null)
const now = ref(Date.now() / 1000)
const settings = ref(false)
const draft = ref(null)
const busy = ref(false)
const error = ref('')
const visible = ref(!document.hidden)
let timer
let unlisten

const scenes = {
  sitting: { loop: sittingLoop, still: workPosters, status: 'Sidder ned', alt: 'Roo sidder ved bordet og taster med poterne.' },
  standing: { loop: standingLoop, still: workPosters, status: 'Står op', alt: 'Roo flytter vægten, mens han arbejder ved sit hævede bord.' },
  break: { loop: breakLoop, still: bandPoster, status: 'På pause', alt: 'Roo strækker en grøn træningselastik mellem sine løftede poter. Tomaten på smækken tæller pausen ned.' },
}
const remaining = computed(() => Math.max(0, Math.ceil((day.value?.breakEndsAt ?? 0) - now.value)))
const breakFraction = computed(() => {
  const duration = (day.value?.breakEndsAt ?? 0) - (day.value?.breakStartedAt ?? 0)
  return duration > 0 ? Math.min(1, remaining.value / duration) : 0
})
const scene = computed(() => remaining.value > 0 ? 'break' : (day.value?.posture ?? 'sitting'))
const pose = computed(() => scenes[scene.value])
const clockText = computed(() => Math.floor(remaining.value / 60) + ':' + String(remaining.value % 60).padStart(2, '0'))
const breakDue = computed(() => !!day.value?.enabled && !remaining.value && day.value.nextBreak.at <= now.value)
const postureDue = computed(() => !!day.value?.enabled && day.value.nextPosture.at <= now.value)
const postureAction = computed(() => {
  const standing = day.value?.posture === 'standing'
  return {
    label: standing ? 'Jeg sætter mig' : 'Jeg rejser mig',
    glyph: standing ? '↓' : '↑',
    command: { type: 'set_posture', posture: standing ? 'sitting' : 'standing' },
  }
})
const actions = computed(() => {
  const pause = { label: 'Start mikropause', glyph: 'Ⅱ', command: { type: 'start_break' } }
  return postureDue.value && !breakDue.value ? [postureAction.value, pause] : [pause, postureAction.value]
})
const schedules = computed(() => {
  if (!day.value) return []
  const { intervals, posture, nextBreak, nextPosture } = day.value
  return [
    { name: 'Mikropause', at: nextBreak.at, minutes: intervals.breakMinutes },
    { name: 'Stillingsskift', at: nextPosture.at, minutes: posture === 'standing' ? intervals.standingMinutes : intervals.sittingMinutes },
  ].map(item => {
    const seconds = Math.max(0, item.at - now.value)
    return {
      ...item,
      when: seconds === 0 ? 'Nu' : 'Om ' + Math.ceil(seconds / 60) + ' min.',
      progress: Math.max(0, Math.min(1, 1 - seconds / (item.minutes * 60))),
    }
  })
})

function accept(snapshot) {
  if (!day.value || snapshot.revision >= day.value.revision) {
    day.value = snapshot
    now.value = Date.now() / 1000
  }
}

async function request(action = null) {
  if (busy.value) return false
  busy.value = true
  error.value = ''
  try {
    accept(await invoke('workday', { action }))
    return true
  } catch (reason) {
    error.value = typeof reason === 'string' ? reason : 'Kunne ikke få forbindelse til pauseuret.'
    return false
  } finally {
    busy.value = false
  }
}

function toggleSettings() {
  if (!settings.value) draft.value = { ...day.value.intervals }
  settings.value = !settings.value
  error.value = ''
}

async function saveIntervals() {
  if (await request({ type: 'set_intervals', intervals: { ...draft.value } })) settings.value = false
}

async function openNotificationSettings() {
  try {
    await invoke('open_notification_settings')
  } catch {
    error.value = 'Kunne ikke åbne Notifikationer i macOS.'
  }
}

async function refreshOnFocus() {
  visible.value = !document.hidden
  if (visible.value) {
    now.value = Date.now() / 1000
    await request()
  }
}

onMounted(async () => {
  timer = setInterval(() => { if (!document.hidden) now.value = Date.now() / 1000 }, 500)
  document.addEventListener('visibilitychange', refreshOnFocus)
  window.addEventListener('focus', refreshOnFocus)
  try {
    unlisten = await listen('workday-changed', event => accept(event.payload))
  } catch {
    error.value = 'Åbn Pomodoroo som Mac-app for at bruge pauseuret.'
    return
  }
  await request()
})
onUnmounted(() => {
  clearInterval(timer)
  unlisten?.()
  document.removeEventListener('visibilitychange', refreshOnFocus)
  window.removeEventListener('focus', refreshOnFocus)
})
</script>

<template>
  <div class="shell" :data-scene="scene">
    <header class="titlebar" data-tauri-drag-region>
      <span class="wordmark" data-tauri-drag-region>pomodo<span data-tauri-drag-region>roo</span></span>
      <button v-if="day" class="settings-link" :aria-expanded="settings"
        :aria-label="settings ? 'Tilbage til Roo' : 'Indstillinger'" :title="settings ? 'Tilbage til Roo' : 'Indstillinger'" @click="toggleSettings">
        <span aria-hidden="true">{{ settings ? '←' : '⚙︎' }}</span>
      </button>
    </header>

    <main v-if="day && !settings" class="workday" aria-label="Pomodoroo">
      <div class="hero">
        <figure>
          <div class="poster">
            <picture :key="scene">
              <source v-if="visible" media="(prefers-reduced-motion: no-preference)" :srcset="pose.loop">
              <img :src="pose.still" :alt="pose.alt" width="608" height="608" draggable="false">
            </picture>
            <span v-if="remaining" class="tomato-clock" :style="{ '--left': breakFraction * 100 + '%' }" aria-hidden="true"></span>
          </div>
          <figcaption class="sr-only" role="status">{{ pose.status }}.
            <span v-if="breakDue">Tid til en mikropause.</span>
            <span v-if="postureDue">Tid til at skifte arbejdsstilling.</span>
          </figcaption>
        </figure>

        <section class="controls" aria-label="Handlinger">
          <template v-if="remaining">
            <strong class="countdown" role="timer" aria-label="Resterende pausetid">{{ clockText }}</strong>
            <button class="action primary" :disabled="busy" @click="request({ type: 'finish_break' })">
              <span class="action-glyph stop" aria-hidden="true">■</span>Afslut pausen
            </button>
            <button v-if="postureDue" class="action secondary" :disabled="busy" @click="request(postureAction.command)">
              <span class="action-glyph" aria-hidden="true">{{ postureAction.glyph }}</span>{{ postureAction.label }}
            </button>
          </template>
          <div v-else class="actions">
            <button v-for="(action, index) in actions" :key="action.command.type" class="action" :class="index === 0 ? 'primary' : 'secondary'"
              :disabled="busy" @click="request(action.command)">
              <span class="action-glyph" aria-hidden="true">{{ action.glyph }}</span>{{ action.label }}
            </button>
            <button v-if="breakDue || postureDue" class="text-action" :disabled="busy" @click="request({ type: 'snooze' })">Udskyd 5 minutter</button>
          </div>
        </section>
      </div>

      <div v-if="day.enabled" class="schedule" aria-label="Kommende påmindelser">
        <div v-for="item in schedules" :key="item.name" class="reminder" :class="{ due: item.at <= now }">
          <div class="reminder-label"><span>{{ item.name }}</span><strong>{{ item.when }}</strong></div>
          <div class="track" aria-hidden="true"><span :style="{ transform: 'scaleX(' + item.progress + ')' }"></span></div>
        </div>
      </div>
      <div v-else class="muted-schedule">
        <span>Påmindelserne er sat på pause.</span>
        <button class="text-action" :disabled="busy" @click="request({ type: 'set_enabled', enabled: true })">Genoptag</button>
      </div>
    </main>

    <main v-else-if="day" class="preferences" aria-label="Indstillinger">
      <div class="switch-row">
        <label id="reminder-label">Påmindelser</label>
        <button class="switch" type="button" role="switch" aria-labelledby="reminder-label" :aria-checked="day.enabled" :disabled="busy"
          @click="request({ type: 'set_enabled', enabled: !day.enabled })"><span></span></button>
      </div>
      <form @submit.prevent="saveIntervals">
        <label class="interval"><span>Siddende ad gangen</span><span class="number-field"><input v-model.number="draft.sittingMinutes" type="number" min="1" max="240" required aria-label="Minutter siddende"><span>min.</span></span></label>
        <label class="interval"><span>Stående ad gangen</span><span class="number-field"><input v-model.number="draft.standingMinutes" type="number" min="1" max="240" required aria-label="Minutter stående"><span>min.</span></span></label>
        <label class="interval"><span>Mikropause på 5 min. hver</span><span class="number-field"><input v-model.number="draft.breakMinutes" type="number" min="1" max="240" required aria-label="Minutter mellem mikropauser"><span>min.</span></span></label>
        <button class="primary" :disabled="busy" type="submit">Gem intervaller</button>
      </form>
      <button class="text-action system-settings" @click="openNotificationSettings">Notifikationer i macOS …</button>
    </main>
    <main v-else-if="!error" class="loading" role="status">Roo finder bordet frem …</main>
    <div v-if="error" class="error" role="alert">{{ error }} <button v-if="!day" class="text-action" @click="request()">Prøv igen</button></div>
  </div>
</template>
