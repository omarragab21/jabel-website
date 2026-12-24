<template>
  <section class="otp-step" :dir="dir" data-testid="otp-step">
    <button type="button" class="otp-back" @click="$emit('back')" :aria-label="t('common.back')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :style="{ transform: dir === 'rtl' ? 'scaleX(-1)' : 'none' }" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
    </button>

    <header class="otp-header">
      <h2>{{ t('auth.otp.title') }}</h2>
      <p>{{ channel === 'mobile' ? t('auth.otp.sent_phone', { target }) : t('auth.otp.sent_email', { target }) }}</p>
    </header>

    <!-- One real input drives the boxes: paste, autofill (one-time-code) and the keyboard all work. -->
    <div class="otp-boxes" dir="ltr" @click="focusInput">
      <input
        ref="input"
        v-model="code"
        class="otp-hidden-input"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        :aria-describedby="notice ? 'otp-notice' : undefined"
        :disabled="state === 'verifying' || state === 'success'"
        :aria-label="t('auth.otp.title')"
        data-testid="otp-input"
        @input="onInput"
        @keydown="onKeydown"
        @paste="resetAfterError"
        @focus="focused = true"
        @blur="focused = false"
      />
      <div
        v-for="i in LENGTH"
        :key="i"
        class="otp-box"
        :class="{ focused: focused && activeIndex === i - 1, error: state === 'error', success: state === 'success' }"
        aria-hidden="true"
      >{{ code[i - 1] || '' }}</div>
    </div>

    <p v-if="state === 'error'" class="otp-error" role="alert" data-testid="otp-error">{{ t('auth.otp.wrong') }}</p>
    <p v-else-if="state === 'verifying'" class="otp-status" role="status">{{ t('auth.otp.verifying') }}</p>
    <p v-else-if="state === 'success'" class="otp-ok" role="status">{{ t('auth.otp.success') }}</p>

    <p class="otp-resend">
      {{ t('auth.otp.didnt_receive') }}
      <button v-if="secondsLeft === 0" type="button" class="otp-resend-btn" :disabled="resending" data-testid="otp-resend" @click="resend">{{ t('auth.otp.resend') }}</button>
      <span v-else class="otp-timer" data-testid="otp-timer">{{ t('auth.otp.resend_in', { time: clock }) }}</span>
    </p>
    <p v-if="notice" id="otp-notice" class="otp-notice" role="status">{{ notice }}</p>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { authActions } from '../store/auth'

const props = defineProps({
  target: { type: String, required: true },
  purpose: { type: String, default: 'register' },
  channel: { type: String, default: 'email' },
  resendIn: { type: Number, default: 60 },
  dir: { type: String, default: 'rtl' }
})
const emit = defineEmits(['back', 'verified'])

const { t } = useI18n()
const LENGTH = 6
const input = ref(null)
const code = ref('')
const focused = ref(false)
const state = ref('idle') // idle | verifying | error | success
const secondsLeft = ref(props.resendIn)
const resending = ref(false)
const notice = ref('')
let timer = null

const activeIndex = computed(() => Math.min(code.value.length, LENGTH - 1))
const clock = computed(() => `${String(Math.floor(secondsLeft.value / 60)).padStart(2, '0')}:${String(secondsLeft.value % 60).padStart(2, '0')}`)

// Arabic-Indic (٠-٩) and Persian (۰-۹) digits become 0-9; spaces, dashes and anything else are dropped, so a pasted
// "12 34 56", "12-34-56" or "12345678" gives the first six digits. (The input has no maxlength: the browser would cut
// the raw paste before this runs.)
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
const normalize = (value) => String(value || '')
  .replace(/[٠-٩۰-۹]/g, (d) => String(Math.max(AR_DIGITS.indexOf(d), FA_DIGITS.indexOf(d))))
  .replace(/\D/g, '')
  .slice(0, LENGTH)

// The countdown is read from a deadline, not decremented: a background tab throttles timers to once a minute or
// less, so counting ticks would stall. Coming back to the tab re-reads the clock at once.
let deadline = 0
const syncTimer = () => {
  secondsLeft.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  if (!secondsLeft.value) { clearInterval(timer); timer = null }
}
const startTimer = (seconds) => {
  clearInterval(timer)
  timer = null
  deadline = Date.now() + Math.max(0, Number(seconds) || 0) * 1000
  syncTimer()
  if (secondsLeft.value) timer = setInterval(syncTimer, 250)
}
const onVisibility = () => { if (!document.hidden && deadline) syncTimer() }

const focusInput = () => input.value?.focus()

// The wrong code stays on screen in red (as in the design). Typing a new digit starts over; Backspace edits it.
const resetAfterError = () => {
  notice.value = ''
  if (state.value !== 'error') return
  code.value = ''
  if (input.value) input.value.value = ''
  state.value = 'idle'
}
const onKeydown = (event) => {
  if (state.value !== 'error') return
  if (event.key === 'Backspace') { state.value = 'idle'; return }
  if (/^[0-9٠-٩۰-۹]$/.test(event.key)) resetAfterError()
}

const onInput = async () => {
  notice.value = ''
  code.value = normalize(code.value)
  if (input.value) input.value.value = code.value
  if (state.value === 'error') state.value = 'idle'
  if (code.value.length === LENGTH) await verify()
}

const verify = async () => {
  state.value = 'verifying'
  try {
    const data = await authActions.verifyOtp({ target: props.target, code: code.value, purpose: props.purpose })
    state.value = 'success'
    setTimeout(() => emit('verified', data), 600)
  } catch (error) {
    const status = error?.response?.status
    state.value = status === 422 || status === 400 ? 'error' : 'idle'
    if (state.value === 'idle') notice.value = error?.response?.status === 429 ? t('auth.too_many') : (error?.response?.data?.message || t('auth.otp.failed'))
    if (state.value !== 'error') code.value = ''
    await nextTick()
    focusInput()
  }
}

const resend = async () => {
  resending.value = true
  notice.value = ''
  try {
    const ticket = await authActions.sendOtp({ target: props.target, purpose: props.purpose })
    code.value = ''
    state.value = 'idle'
    startTimer(ticket?.resend_available_in_seconds ?? 60)
    notice.value = t('auth.otp.resent')
    focusInput()
  } catch (error) {
    notice.value = error?.response?.status === 429 ? t('auth.too_many') : (error?.response?.data?.message || t('auth.otp.failed'))
  } finally {
    resending.value = false
  }
}

onMounted(() => {
  startTimer(props.resendIn)
  focusInput()
  document.addEventListener('visibilitychange', onVisibility)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<style scoped>
.otp-step { display: flex; flex-direction: column; align-items: stretch; gap: 16px; padding: 8px 4px 4px; min-width: 0; }
.otp-back { align-self: flex-start; display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border: 1px solid #D0D5DD; border-radius: 8px; background: #fff; color: #161616; cursor: pointer; }
.otp-back:hover { background: #f9fafb; }
.otp-header { text-align: center; }
.otp-header h2 { margin: 0 0 8px; font-size: 22px; font-weight: 800; color: #161616; }
.otp-header p { margin: 0; font-size: 14px; line-height: 1.6; color: #475467; word-break: break-word; }
.otp-boxes { position: relative; display: flex; justify-content: center; gap: 12px; margin-top: 8px; cursor: text; }
.otp-hidden-input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: text; font-size: 16px; }
.otp-box { box-sizing: border-box; flex: 0 1 48px; min-width: 40px; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border: 1px solid #D0D5DD; border-radius: 4px; background: #fff; font-size: 22px; font-weight: 700; color: #161616; transition: border-color .15s, box-shadow .15s; }
.otp-box.focused { border: 2px solid #267B00; box-shadow: 0 0 0 4px rgba(38, 123, 0, .12); }
.otp-box.error { border: 1px solid #E61B1B; color: #E61B1B; }
.otp-box.success { border: 1px solid #1B851B; color: #1B851B; }
.otp-error { margin: 0; text-align: center; font-size: 14px; color: #E61B1B; }
.otp-ok { margin: 0; text-align: center; font-size: 14px; color: #1B851B; font-weight: 600; }
.otp-status { margin: 0; text-align: center; font-size: 14px; color: #475467; }
.otp-resend { margin: 0; text-align: center; font-size: 14px; color: #161616; }
.otp-timer { color: #267B00; font-weight: 700; font-variant-numeric: tabular-nums; }
.otp-resend-btn { border: 0; background: none; padding: 0; font: inherit; font-weight: 700; color: #267B00; cursor: pointer; text-decoration: underline; }
.otp-resend-btn:disabled { opacity: .6; cursor: default; }
.otp-notice { margin: 0; text-align: center; font-size: 13px; color: #475467; }
/* Six boxes of at least 40px must fit a 320px phone with the modal's own padding: the boxes shrink (never below 40px) and
   the gap tightens. */
@media (max-width: 420px) {
  .otp-boxes { gap: 8px; }
  .otp-box { font-size: 20px; }
}
@media (max-width: 360px) {
  .otp-step { padding-left: 0; padding-right: 0; }
  .otp-boxes { gap: 4px; }
}
</style>
