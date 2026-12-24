<template>
  <!-- The customer's note on one cart line: a link to add it, the saved note, or the field to write it. -->
  <div class="line-note" :dir="isRtl ? 'rtl' : 'ltr'" data-testid="cart-line-note">
    <template v-if="editing">
      <label class="line-note-label" :for="fieldId">{{ L('ملاحظة على هذا المنتج', 'Note for this product') }}</label>
      <textarea
        :id="fieldId"
        ref="field"
        v-model="draft"
        class="line-note-input"
        rows="2"
        :maxlength="max"
        :placeholder="L('مثال: أرجو التغليف كهدية', 'e.g. Please gift-wrap this one')"
        data-testid="cart-line-note-input"
        @keydown.esc.prevent="cancel"
      ></textarea>
      <div class="line-note-actions">
        <span class="line-note-count" aria-live="polite">{{ draft.length }}/{{ max }}</span>
        <button type="button" class="line-note-btn is-primary" data-testid="cart-line-note-save" @click="save">{{ L('حفظ', 'Save') }}</button>
        <button type="button" class="line-note-btn" @click="cancel">{{ L('إلغاء', 'Cancel') }}</button>
      </div>
    </template>
    <div v-else-if="note" class="line-note-saved">
      <span class="line-note-text" data-testid="cart-line-note-text"><strong>{{ L('ملاحظتك:', 'Your note:') }}</strong> {{ note }}</span>
      <button type="button" class="line-note-link" data-testid="cart-line-note-edit" @click="open">{{ L('تعديل', 'Edit') }}</button>
      <button type="button" class="line-note-link is-danger" data-testid="cart-line-note-remove" @click="$emit('save', '')">{{ L('حذف', 'Remove') }}</button>
    </div>
    <button v-else type="button" class="line-note-link" :disabled="disabled" data-testid="cart-line-note-add" @click="open">
      + {{ L('إضافة ملاحظة للمنتج', 'Add a note for this product') }}
    </button>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue';
import { ITEM_NOTE_MAX } from '../../../domain/cart/cartNotes.js';

const props = defineProps({
  note: { type: String, default: '' },
  lineId: { type: [String, Number], required: true },
  isRtl: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(['save']);

const max = ITEM_NOTE_MAX;
const editing = ref(false);
const draft = ref('');
const field = ref(null);
const fieldId = computed(() => `line-note-${String(props.lineId).replace(/[^\w-]/g, '_')}`);
const L = (ar, en) => (props.isRtl ? ar : en);

const open = async () => {
  draft.value = props.note || '';
  editing.value = true;
  await nextTick();
  field.value?.focus();
};
const cancel = () => { editing.value = false; };
const save = () => {
  emit('save', draft.value);
  editing.value = false;
};
</script>

<style scoped>
.line-note {
  width: 100%;
  padding: 0 0 14px;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  text-align: start;
}
.line-note-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #000000;
  margin-bottom: 6px;
}
.line-note-input {
  box-sizing: border-box;
  width: 100%;
  min-height: 64px;
  padding: 10px 12px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
  line-height: 21px;
  color: #000000;
  resize: vertical;
  outline: none;
}
.line-note-input:focus { border-color: #000000; }
.line-note-input::placeholder { color: #64748B; }
.line-note-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}
.line-note-count {
  margin-inline-end: auto;
  font-size: 12px;
  color: #64748B;
  direction: ltr;
}
.line-note-btn {
  min-height: 36px;
  padding: 6px 16px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  background: #FFFFFF;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: #000000;
  cursor: pointer;
}
.line-note-btn.is-primary {
  background: var(--color-brand-primary, #000000);
  border-color: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #FFFFFF);
}
.line-note-saved {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  padding: 8px 12px;
  background: #F8FAFC;
  border-radius: 8px;
}
.line-note-text {
  flex: 1 1 200px;
  min-width: 0;
  font-size: 13px;
  line-height: 20px;
  color: #334155;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
.line-note-text strong { color: #000000; font-weight: 600; }
.line-note-link {
  min-height: 32px;
  padding: 4px 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-brand-primary, #000000);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.line-note-link.is-danger { color: #B91C1C; }
.line-note-link:disabled { color: #B6C0CF; cursor: default; text-decoration: none; }
</style>
