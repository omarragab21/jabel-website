<template>
  <div class="tab-content images-tab-content" data-testid="product-images-tab" :dir="dir">
    <ul class="images-grid">
      <li v-for="(image, index) in images" :key="image.src">
        <button
          type="button"
          class="images-grid-item"
          :class="{ 'is-selected': isSelected(image) }"
          :aria-label="labelOf(image, index)"
          data-testid="product-images-item"
          @click="open(index)"
        >
          <img :src="image.src" :alt="labelOf(image, index)" loading="lazy" @error="handleImageError($event, index)" />
          <span v-if="image.label" class="images-grid-label">{{ image.label }}</span>
          <span v-if="isSelected(image)" class="images-grid-badge">{{ tx('المختار', 'Selected') }}</span>
        </button>
      </li>
    </ul>

    <!-- Popup: the picture, its variant and «Select», which chooses that variant on the page -->
    <Teleport to="body">
      <transition name="fade">
        <div
          v-if="current"
          class="variant-popup-overlay"
          role="dialog"
          aria-modal="true"
          :aria-label="labelOf(current, openIndex)"
          :dir="dir"
          data-testid="product-images-popup"
          @click.self="close"
        >
          <div class="variant-popup">
            <button type="button" class="variant-popup-close" :aria-label="tx('إغلاق', 'Close')" @click="close">✕</button>

            <div class="variant-popup-media">
              <button v-if="images.length > 1" type="button" class="variant-popup-nav prev" :aria-label="tx('السابق', 'Previous')" @click="step(-1)">
                <i :class="dir === 'rtl' ? 'fas fa-chevron-right' : 'fas fa-chevron-left'"></i>
              </button>
              <img :src="current.src" :alt="labelOf(current, openIndex)" class="variant-popup-img" @error="handleImageError($event, openIndex)" />
              <button v-if="images.length > 1" type="button" class="variant-popup-nav next" :aria-label="tx('التالي', 'Next')" @click="step(1)">
                <i :class="dir === 'rtl' ? 'fas fa-chevron-left' : 'fas fa-chevron-right'"></i>
              </button>
            </div>

            <div class="variant-popup-footer">
              <div class="variant-popup-info">
                <span class="variant-popup-name">{{ alt }}</span>
                <span v-if="current.label" class="variant-popup-variant">{{ current.label }}</span>
              </div>
              <button
                type="button"
                class="variant-popup-select"
                :disabled="isSelected(current)"
                data-testid="product-images-select"
                @click="select"
              >
                {{ isSelected(current) ? tx('مختار حاليًا', 'Already selected') : tx('اختيار', 'Select') }}
              </button>
            </div>
          </div>
        </div>
      </transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps({
  locale: { type: String, required: true },
  // [{ src, variantId, label }]: every picture of every variant.
  images: { type: Array, default: () => [] },
  selectedVariantId: { type: [Number, String], default: null },
  alt: { type: String, default: '' },
  handleImageError: { type: Function, default: () => {} },
});

const emit = defineEmits(['select-variant']);

const dir = computed(() => (props.locale === 'ar' ? 'rtl' : 'ltr'));
const tx = (ar, en) => (props.locale === 'ar' ? ar : en);
const isSelected = (image) => image && props.selectedVariantId !== null && String(image.variantId) === String(props.selectedVariantId);
const labelOf = (image, index) => [props.alt, image?.label].filter(Boolean).join(' - ') || `${index + 1}`;

const openIndex = ref(-1);
const current = computed(() => props.images[openIndex.value] || null);

const onKey = (event) => {
  if (event.key === 'Escape') close();
  else if (event.key === 'ArrowLeft') step(dir.value === 'rtl' ? 1 : -1);
  else if (event.key === 'ArrowRight') step(dir.value === 'rtl' ? -1 : 1);
};

const open = (index) => {
  openIndex.value = index;
  document.body.style.overflow = 'hidden';
  window.addEventListener('keydown', onKey);
};

function close() {
  if (openIndex.value === -1) return;
  openIndex.value = -1;
  document.body.style.overflow = '';
  window.removeEventListener('keydown', onKey);
}

function step(by) {
  const count = props.images.length;
  if (count < 2) return;
  openIndex.value = (openIndex.value + by + count) % count;
}

const select = () => {
  if (!current.value) return;
  emit('select-variant', current.value.variantId);
  close();
};

// The pictures change with the product: a popup left open on a picture that no longer exists closes.
watch(() => props.images, () => { if (openIndex.value >= props.images.length) close(); });
onBeforeUnmount(close);
</script>

<style scoped>
.images-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 1rem;
}
.images-grid-item {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  padding: 0;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fff;
  overflow: hidden;
  cursor: zoom-in;
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}
.images-grid-item:hover,
.images-grid-item:focus-visible {
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}
.images-grid-item.is-selected { border: 2px solid var(--color-brand-primary, #3d7a2a); }
.images-grid-item img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.images-grid-label {
  position: absolute;
  inset-inline-start: 0.5rem;
  bottom: 0.5rem;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: rgba(17, 24, 39, 0.75);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
}
.images-grid-badge {
  position: absolute;
  inset-inline-end: 0.5rem;
  top: 0.5rem;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: var(--color-brand-primary, #3d7a2a);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
}

.variant-popup-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.7);
}
.variant-popup {
  position: relative;
  width: min(640px, 100%);
  max-height: calc(100vh - 2rem);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3);
}
.variant-popup-close {
  position: absolute;
  top: 0.6rem;
  inset-inline-end: 0.6rem;
  z-index: 2;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: #111827;
  font-size: 1rem;
  cursor: pointer;
}
.variant-popup-media {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8fafc;
  min-height: 0;
}
.variant-popup-img {
  display: block;
  width: 100%;
  max-height: 65vh;
  object-fit: contain;
}
.variant-popup-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: #111827;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}
.variant-popup-nav.prev { inset-inline-start: 0.6rem; }
.variant-popup-nav.next { inset-inline-end: 0.6rem; }
.variant-popup-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.2rem;
  border-top: 1px solid #e5e7eb;
}
.variant-popup-info { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
.variant-popup-name { font-weight: 700; color: #111827; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.variant-popup-variant { color: #6b7280; font-size: 0.9rem; }
.variant-popup-select {
  flex-shrink: 0;
  min-width: 120px;
  height: 44px;
  padding: 0 1.2rem;
  border: none;
  border-radius: 10px;
  background: var(--color-brand-primary, #3d7a2a);
  color: #fff;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
}
.variant-popup-select:disabled { opacity: 0.6; cursor: default; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 600px) {
  .images-grid { grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }
  .variant-popup-footer { flex-direction: column; align-items: stretch; }
  .variant-popup-select { width: 100%; }
}
</style>
