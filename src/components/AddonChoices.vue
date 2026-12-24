<template>
  <!-- Product add-ons (e.g. «تغليف كهدية»): a tick per add-on, its price per unit, and the text some of them take
       (a gift message). Used on the product page before adding to the cart, and on each cart line. -->
  <div v-if="options.length" class="addon-choices" :class="{ compact }" data-testid="addon-choices">
    <p v-if="!compact" class="addon-choices-title">{{ isAr ? 'إضافات اختيارية' : 'Optional extras' }}</p>
    <div v-for="option in options" :key="option.id" class="addon-choice" :class="{ checked: isChecked(option) }" data-testid="addon-choice">
      <label class="addon-choice-row">
        <input
          type="checkbox"
          class="addon-choice-check"
          :checked="isChecked(option)"
          :disabled="disabled"
          :data-testid="`addon-check-${option.id}`"
          @change="toggle(option, $event.target.checked)"
        />
        <span class="addon-choice-name">{{ option.name }}</span>
        <span class="addon-choice-price" data-testid="addon-price">
          <template v-if="option.unitPrice">
            <bdi dir="ltr">{{ option.unitPrice > 0 ? '+' : '−' }}{{ formatPrice(Math.abs(option.unitPrice), { fraction: 'fixed' }) }}</bdi>
            {{ currency }}
            <span class="addon-choice-unit">{{ isAr ? 'للقطعة' : 'each' }}</span>
          </template>
          <template v-else>{{ isAr ? 'مجانًا' : 'Free' }}</template>
        </span>
      </label>
      <p v-if="option.description && !compact" class="addon-choice-desc">{{ option.description }}</p>
      <div v-if="isChecked(option) && option.inputType !== 'none'" class="addon-choice-input">
        <select
          v-if="option.inputType === 'select'"
          class="addon-choice-field"
          :value="valueOf(option)"
          :disabled="disabled"
          :data-testid="`addon-input-${option.id}`"
          @change="setValue(option, $event.target.value)"
        >
          <option value="">{{ option.placeholder || (isAr ? 'اختر' : 'Choose') }}</option>
          <option v-for="choice in option.inputOptions" :key="choice" :value="choice">{{ choice }}</option>
        </select>
        <textarea
          v-else-if="option.inputType === 'textarea'"
          class="addon-choice-field"
          rows="2"
          :maxlength="option.inputMax || undefined"
          :placeholder="option.placeholder"
          :value="valueOf(option)"
          :disabled="disabled"
          :data-testid="`addon-input-${option.id}`"
          @input="setValue(option, $event.target.value)"
        ></textarea>
        <input
          v-else
          class="addon-choice-field"
          :type="['number', 'date', 'color'].includes(option.inputType) ? option.inputType : 'text'"
          :maxlength="option.inputMax || undefined"
          :placeholder="option.placeholder"
          :value="valueOf(option)"
          :disabled="disabled"
          :data-testid="`addon-input-${option.id}`"
          @input="setValue(option, $event.target.value)"
        />
        <div class="addon-choice-foot">
          <span v-if="problemOf(option)" class="addon-choice-error" role="alert" data-testid="addon-input-error">{{ problemOf(option) }}</span>
          <span v-if="option.inputMax && ['text', 'textarea'].includes(option.inputType)" class="addon-choice-count">{{ valueOf(option).length }}/{{ option.inputMax }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { formatPrice } from '../utils/price';
import { addonInputProblem, toCartAddon } from '../domain/cart/cartAddons';

const props = defineProps({
  // productAddonOptions(product): what the variant offers.
  options: { type: Array, default: () => [] },
  // The chosen ones, as a cart line keeps them (toCartAddon).
  modelValue: { type: Array, default: () => [] },
  lang: { type: String, default: 'ar' },
  currency: { type: String, default: '' },
  compact: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  // Show the input errors (after the customer tried to add to the cart).
  showErrors: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue']);

const isAr = computed(() => props.lang !== 'en');
const chosen = (option) => props.modelValue.find((addon) => Number(addon.id) === Number(option.id));
const isChecked = (option) => Boolean(chosen(option));
// While typing, the text is kept exactly as typed (`draft`, spaces included); input_value is the trimmed one sent.
const valueOf = (option) => String(chosen(option)?.draft ?? chosen(option)?.input_value ?? '');
const withDraft = (option, value) => ({ ...toCartAddon(option, value), draft: value });

const toggle = (option, checked) => {
  const others = props.modelValue.filter((addon) => Number(addon.id) !== Number(option.id));
  emit('update:modelValue', checked ? [...others, withDraft(option, '')] : others);
};
const setValue = (option, value) => {
  emit('update:modelValue', props.modelValue.map((addon) => (Number(addon.id) === Number(option.id) ? withDraft(option, value) : addon)));
};
const problemOf = (option) => {
  if (!props.showErrors && !(option.inputMax && valueOf(option).length > option.inputMax)) return '';
  return addonInputProblem(option, valueOf(option), isAr.value ? 'ar' : 'en');
};
</script>

<style scoped>
.addon-choices { display: flex; flex-direction: column; gap: 10px; width: 100%; font-family: 'IBM Plex Sans Arabic', sans-serif; }
.addon-choices-title { margin: 0; font-size: 14px; font-weight: 600; color: #000; }
.addon-choice { border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 12px; background: #fff; transition: border-color 0.15s, background 0.15s; }
.addon-choice.checked { border-color: var(--brand-primary, #3E7E2C); background: #F7FBF5; }
.compact .addon-choice { padding: 8px 10px; }
.addon-choice-row { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.addon-choice-check { width: 18px; height: 18px; accent-color: var(--brand-primary, #3E7E2C); flex: none; cursor: pointer; }
.addon-choice-name { flex: 1; font-size: 14px; font-weight: 600; color: #0F172A; }
.addon-choice-price { font-size: 13px; font-weight: 600; color: var(--brand-primary, #3E7E2C); white-space: nowrap; }
.addon-choice-unit { font-weight: 400; color: #64748B; font-size: 12px; }
.addon-choice-desc { margin: 6px 28px 0 0; font-size: 12px; line-height: 18px; color: #64748B; }
[dir='ltr'] .addon-choice-desc, .addon-choices:dir(ltr) .addon-choice-desc { margin: 6px 0 0 28px; }
.addon-choice-input { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
.addon-choice-field { box-sizing: border-box; width: 100%; padding: 8px 10px; border: 1px solid #E2E8F0; border-radius: 8px; font-family: inherit; font-size: 14px; line-height: 21px; color: #000; background: #fff; resize: vertical; outline: none; }
.addon-choice-field:focus { border-color: #000; }
.addon-choice-field::placeholder { color: #94A3B8; }
.addon-choice-foot { display: flex; justify-content: space-between; gap: 8px; min-height: 16px; }
.addon-choice-error { font-size: 12px; color: #DC2626; }
.addon-choice-count { font-size: 12px; color: #94A3B8; margin-inline-start: auto; }
</style>
