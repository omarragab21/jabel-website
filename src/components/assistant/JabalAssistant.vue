<template>
  <div class="jb-assistant" :class="{ 'is-open': open }" :dir="dir" data-testid="assistant">
    <!-- Chat window: opens above the button, on the right of the screen -->
    <transition name="jb-pop">
      <section
        v-if="open"
        id="jb-assistant-panel"
        class="jb-panel"
        role="dialog"
        aria-modal="false"
        :aria-label="tx('جبل - مساعد ذكي', 'Jabal - smart assistant')"
        data-testid="assistant-panel"
        @keydown.esc="close"
      >
        <header class="jb-head">
          <img class="jb-avatar" src="/brand/jabel-icon.png" alt="" />
          <div class="jb-head-text">
            <strong>{{ tx('جبل', 'Jabal') }}</strong>
            <span>
              <i class="jb-dot" aria-hidden="true"></i>
              {{ tx('مساعد ذكي', 'Smart assistant') }}
              <em v-if="isMock" class="jb-badge" data-testid="assistant-mock-badge">{{ tx('تجريبي', 'Preview') }}</em>
            </span>
          </div>
          <button type="button" class="jb-icon-btn" :title="tx('محادثة جديدة', 'New chat')" :aria-label="tx('محادثة جديدة', 'New chat')" data-testid="assistant-reset" @click="reset">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
          </button>
          <button type="button" class="jb-icon-btn" :aria-label="tx('إغلاق', 'Close')" data-testid="assistant-close" @click="close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </header>

        <div ref="listEl" class="jb-messages" aria-live="polite" data-testid="assistant-messages">
          <div
            v-for="(message, index) in messages"
            :key="index"
            class="jb-row"
            :class="message.from === 'user' ? 'is-user' : 'is-bot'"
            :dir="message.lang ? (message.lang === 'ar' ? 'rtl' : 'ltr') : dir"
            :data-testid="message.from === 'user' ? 'assistant-user-message' : 'assistant-bot-message'"
          >
            <img v-if="message.from === 'bot'" class="jb-avatar sm" src="/brand/jabel-icon.png" alt="" />
            <div class="jb-bubble-wrap">
              <div class="jb-bubble">{{ message.text }}</div>
              <div v-if="message.links?.length" class="jb-links">
                <template v-for="link in message.links" :key="link.label">
                  <router-link v-if="link.to" :to="link.to" class="jb-link" data-testid="assistant-link" @click="onInternalLink">{{ link.label }}</router-link>
                  <a v-else :href="link.href" target="_blank" rel="noopener noreferrer" class="jb-link is-external" data-testid="assistant-link">{{ link.label }}</a>
                </template>
              </div>
              <div v-if="message.suggestions?.length && index === messages.length - 1 && !typing" class="jb-chips">
                <button v-for="chip in message.suggestions" :key="chip" type="button" class="jb-chip" data-testid="assistant-chip" @click="send(chip)">{{ chip }}</button>
              </div>
            </div>
          </div>

          <div v-if="typing" class="jb-row is-bot" data-testid="assistant-typing">
            <img class="jb-avatar sm" src="/brand/jabel-icon.png" alt="" />
            <div class="jb-bubble jb-typing" :aria-label="tx('جبل يكتب…', 'Jabal is typing…')"><i></i><i></i><i></i></div>
          </div>
        </div>

        <form class="jb-input" data-testid="assistant-form" @submit.prevent="send()">
          <input
            ref="inputEl"
            v-model="draft"
            type="text"
            :maxlength="MAX_LENGTH"
            :placeholder="tx('اكتب سؤالك هنا…', 'Type your question…')"
            :aria-label="tx('رسالتك', 'Your message')"
            autocomplete="off"
            dir="auto"
            data-testid="assistant-input"
          />
          <button type="submit" class="jb-send" :disabled="!canSend" :aria-label="tx('إرسال', 'Send')" data-testid="assistant-send">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>
          </button>
        </form>
        <p v-if="isMock" class="jb-note">{{ tx('نسخة تجريبية مؤقتة: الردود آلية ولا تغني عن استشارة الصيدلي.', 'Temporary preview: replies are automatic and do not replace a pharmacist.') }}</p>
      </section>
    </transition>

    <!-- Floating button (bottom right) with its label on its left -->
    <button
      type="button"
      class="jb-fab"
      :aria-expanded="open ? 'true' : 'false'"
      aria-controls="jb-assistant-panel"
      :aria-label="open ? tx('إغلاق المساعد', 'Close the assistant') : tx('افتح جبل - مساعد ذكي', 'Open Jabal - smart assistant')"
      :title="open ? '' : tx('جبل - مساعد ذكي', 'Jabal - smart assistant')"
      data-testid="assistant-toggle"
      @click="toggle"
    >
      <!-- A chat-bot icon (a message bubble holding a small robot face: antenna, eyes, a smiling mouth). -->
      <svg v-if="!open" width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="2.6" r="1" fill="currentColor"/>
        <line x1="12" y1="3.6" x2="12" y2="5.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M4 6.6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6.6v7.8a2.5 2.5 0 0 1-2.5 2.5H9.9l-3.95 3.2a.6.6 0 0 1-.98-.47V17H6.5A2.5 2.5 0 0 1 4 14.5V6.6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
        <circle cx="9.3" cy="10.4" r="1.25" fill="currentColor"/>
        <circle cx="14.7" cy="10.4" r="1.25" fill="currentColor"/>
        <path d="M9 13.2c.9.7 1.9 1.05 3 1.05s2.1-.35 3-1.05" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      </svg>
      <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ASSISTANT_IS_MOCK, replyTo, welcomeMessage } from '../../domain/assistant/mockAssistant';

const props = defineProps({
  // The store's WhatsApp link, offered when a visitor wants a pharmacist.
  whatsappUrl: { type: String, default: '' },
  // How long «typing…» shows before a reply (ms). Tests set 0.
  replyDelay: { type: Number, default: 700 },
});

const STORAGE_KEY = 'jb:assistant:v1';
const MAX_MESSAGES = 60;
const MAX_LENGTH = 300;
const isMock = ASSISTANT_IS_MOCK;

const { locale } = useI18n();
const lang = computed(() => (locale.value === 'en' ? 'en' : 'ar'));
const dir = computed(() => (lang.value === 'ar' ? 'rtl' : 'ltr'));
const tx = (ar, en) => (lang.value === 'ar' ? ar : en);

const open = ref(false);
const draft = ref('');
const typing = ref(false);
const messages = ref([]);
const listEl = ref(null);
const inputEl = ref(null);
let replyTimer = null;

const canSend = computed(() => draft.value.trim().length > 0 && !typing.value);

// The conversation survives moving between pages and reloads, for this browser tab only.
const restore = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length) return saved.filter((m) => m && typeof m.text === 'string' && (m.from === 'user' || m.from === 'bot'));
  } catch { /* storage blocked or corrupt: start again */ }
  return [];
};
const persist = () => {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value.slice(-MAX_MESSAGES))); } catch { /* ignore */ }
};

const ensureWelcome = () => {
  if (!messages.value.length) messages.value = [welcomeMessage(lang.value)];
};

const scrollToEnd = async () => {
  await nextTick();
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
};

const send = (text = draft.value) => {
  const message = String(text ?? '').trim().slice(0, MAX_LENGTH);
  if (!message || typing.value) return;
  ensureWelcome();
  messages.value.push({ from: 'user', text: message });
  draft.value = '';
  typing.value = true;
  persist();
  scrollToEnd();
  clearTimeout(replyTimer);
  replyTimer = setTimeout(() => {
    messages.value.push(replyTo(message, { lang: lang.value, whatsappUrl: props.whatsappUrl }));
    messages.value = messages.value.slice(-MAX_MESSAGES);
    typing.value = false;
    persist();
    scrollToEnd();
    nextTick(() => inputEl.value?.focus());
  }, Math.max(0, props.replyDelay));
};

const toggle = () => { open.value = !open.value; };
const close = () => { open.value = false; };
const reset = () => {
  clearTimeout(replyTimer);
  typing.value = false;
  messages.value = [welcomeMessage(lang.value)];
  persist();
  nextTick(() => inputEl.value?.focus());
};
// On a phone the window covers the page: close it when a link inside takes the visitor somewhere.
const onInternalLink = () => {
  if (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches) close();
};

watch(open, async (isOpen) => {
  if (!isOpen) return;
  ensureWelcome();
  await scrollToEnd();
  inputEl.value?.focus();
});

// A new language before the visitor said anything: the welcome follows the site language.
watch(lang, (next) => {
  if (messages.value.length === 1 && messages.value[0].from === 'bot' && !messages.value[0].lang) {
    messages.value = [welcomeMessage(next)];
    persist();
  }
});

onMounted(() => { messages.value = restore(); });
onBeforeUnmount(() => clearTimeout(replyTimer));

defineExpose({ open, messages, send, reset, toggle });
</script>

<style scoped>
.jb-assistant {
  --jb-brand: var(--color-brand-primary, #267b00);
  position: fixed;
  right: 25px;
  bottom: 25px;
  z-index: 2001;
  font-family: inherit;
}
.jb-fab {
  width: 58px;
  height: 58px;
  border: none;
  border-radius: 50%;
  background: var(--jb-brand);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
  flex-shrink: 0;
}
.jb-fab:hover { transform: scale(1.07); }
.jb-fab:focus-visible { outline: 3px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 6px var(--jb-brand); }

.jb-panel {
  position: absolute;
  right: 0;
  bottom: 74px;
  width: 390px;
  height: min(600px, calc(100vh - 140px));
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
  border: 1px solid #e5e7eb;
}

.jb-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: var(--jb-brand);
  color: #fff;
}
.jb-head-text { display: flex; flex-direction: column; flex: 1; min-width: 0; line-height: 1.3; }
.jb-head-text strong { font-size: 1.15rem; }
.jb-head-text span { font-size: 0.85rem; opacity: 0.95; display: flex; align-items: center; gap: 6px; }
.jb-dot { width: 8px; height: 8px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.5); }
.jb-badge { font-style: normal; font-size: 0.75rem; font-weight: 700; background: rgba(255, 255, 255, 0.22); padding: 1px 8px; border-radius: 999px; }
.jb-avatar { width: 38px; height: 38px; border-radius: 50%; background: #fff; object-fit: contain; padding: 3px; flex-shrink: 0; }
.jb-avatar.sm { width: 28px; height: 28px; padding: 2px; border: 1px solid #e5e7eb; }
.jb-icon-btn { width: 34px; height: 34px; border: none; border-radius: 10px; background: rgba(255, 255, 255, 0.16); color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
.jb-icon-btn:hover { background: rgba(255, 255, 255, 0.28); }

.jb-messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; background: #f8fafc; overscroll-behavior: contain; }
.jb-row { display: flex; align-items: flex-end; gap: 8px; max-width: 100%; }
.jb-row.is-user { justify-content: flex-end; }
.jb-bubble-wrap { display: flex; flex-direction: column; gap: 8px; max-width: 82%; min-width: 0; }
.jb-row.is-user .jb-bubble-wrap { align-items: flex-end; }
.jb-bubble { padding: 10px 13px; border-radius: 16px; font-size: 1rem; line-height: 1.7; white-space: pre-line; overflow-wrap: anywhere; background: #fff; color: #111827; border: 1px solid #eef0f3; }
.jb-row.is-user .jb-bubble { background: var(--jb-brand); color: #fff; border-color: transparent; }
.jb-row.is-bot .jb-bubble { border-end-start-radius: 4px; }
.jb-row.is-user .jb-bubble { border-end-end-radius: 4px; }

.jb-links, .jb-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.jb-link { font-size: 0.9rem; font-weight: 700; color: var(--jb-brand); background: #fff; border: 1.5px solid var(--jb-brand); padding: 6px 12px; border-radius: 999px; text-decoration: none; }
.jb-link:hover { background: var(--jb-brand); color: #fff; }
.jb-link.is-external::after { content: ' ↗'; }
.jb-chip { font: inherit; font-size: 0.9rem; font-weight: 600; color: #374151; background: #fff; border: 1px solid #d1d5db; padding: 6px 12px; border-radius: 999px; cursor: pointer; }
.jb-chip:hover { border-color: var(--jb-brand); color: var(--jb-brand); }

.jb-typing { display: inline-flex; gap: 4px; align-items: center; padding: 12px 14px; }
.jb-typing i { width: 7px; height: 7px; border-radius: 50%; background: #9ca3af; animation: jb-blink 1.2s infinite ease-in-out; }
.jb-typing i:nth-child(2) { animation-delay: 0.15s; }
.jb-typing i:nth-child(3) { animation-delay: 0.3s; }
@keyframes jb-blink { 0%, 80%, 100% { opacity: 0.3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }

.jb-input { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid #eef0f3; background: #fff; }
.jb-input input { flex: 1; min-width: 0; height: 44px; border: 1px solid #d1d5db; border-radius: 999px; padding: 0 16px; font: inherit; font-size: 1rem; outline: none; background: #fff; color: #111827; }
.jb-input input:focus { border-color: var(--jb-brand); box-shadow: 0 0 0 3px rgba(38, 123, 0, 0.12); }
.jb-send { width: 44px; height: 44px; border: none; border-radius: 50%; background: var(--jb-brand); color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
.jb-send:disabled { opacity: 0.4; cursor: default; }
[dir="rtl"] .jb-send svg { transform: scaleX(-1); }
.jb-note { margin: 0; padding: 0 12px 10px; font-size: 0.78rem; color: #9ca3af; text-align: center; background: #fff; }

.jb-pop-enter-active, .jb-pop-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; transform-origin: bottom right; }
.jb-pop-enter-from, .jb-pop-leave-to { opacity: 0; transform: translateY(10px) scale(0.97); }

@media (max-width: 768px) {
  .jb-assistant { right: 15px; bottom: 20px; }
  .jb-fab { width: 50px; height: 50px; }
  .jb-fab svg { width: 22px; height: 22px; }
}
@media (max-width: 640px) {
  .jb-panel { position: fixed; left: 10px; right: 10px; bottom: 82px; width: auto; height: min(560px, calc(100dvh - 110px)); }
}
@media (prefers-reduced-motion: reduce) {
  .jb-typing i, .jb-pop-enter-active, .jb-pop-leave-active, .jb-fab { animation: none; transition: none; }
}
</style>
