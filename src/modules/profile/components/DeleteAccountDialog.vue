<template>
  <!-- QA V4 2026-12-18 (item 12): the customer can delete their account from «معلومات الحساب».
       The password confirms it, and a tick box makes clear the deletion cannot be undone. -->
  <div class="delete-account-overlay" @click.self="close">
    <div class="delete-account-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-account-title" data-testid="delete-account-dialog">
      <div class="dialog-head">
        <h3 id="delete-account-title">{{ text.title }}</h3>
        <button type="button" class="close-btn" :aria-label="text.close" :disabled="busy" @click="close">×</button>
      </div>

      <form class="dialog-body" novalidate @submit.prevent="submit">
        <p class="warning">{{ text.warning }}</p>
        <ul class="consequences">
          <li>{{ text.lose1 }}</li>
          <li>{{ text.lose2 }}</li>
        </ul>

        <p v-if="social" class="social-note" data-testid="delete-account-social-note">{{ text.social }}</p>
        <label v-if="!social" class="field-label" for="delete-account-password">{{ text.password }}</label>
        <input
          v-if="!social"
          id="delete-account-password"
          ref="passwordInput"
          v-model="password"
          type="password"
          class="field-input"
          :class="{ 'has-error': error }"
          autocomplete="current-password"
          dir="ltr"
          data-testid="delete-account-password"
          :aria-invalid="Boolean(error)"
        />
        <span v-if="error && !social" class="field-error" role="alert" data-testid="delete-account-error">{{ error }}</span>

        <span v-if="error && social" class="field-error" role="alert" data-testid="delete-account-error">{{ error }}</span>

        <label class="confirm-row">
          <input v-model="confirmed" type="checkbox" data-testid="delete-account-confirm" />
          <span>{{ text.confirm }}</span>
        </label>

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" :disabled="busy" @click="close">{{ text.cancel }}</button>
          <button type="submit" class="btn-danger" :disabled="!canSubmit" data-testid="delete-account-submit">{{ busy ? text.deleting : text.submit }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { authActions } from '../../../store/auth';

// Signed in with Google / Apple: the account has no password, so none is asked for.
const social = authActions.isSocialAccount();

const emit = defineEmits(['close']);
const { locale } = useI18n();

const password = ref('');
const confirmed = ref(false);
const busy = ref(false);
const error = ref('');
const passwordInput = ref(null);

const text = computed(() => (locale.value === 'en'
  ? {
      title: 'Delete account', close: 'Close', cancel: 'Cancel', submit: 'Delete my account', deleting: 'Deleting...',
      warning: 'Deleting your account is permanent and cannot be undone.',
      lose1: 'Your personal details and saved addresses are removed.',
      lose2: 'You can no longer follow your orders or returns from this account.',
      password: 'Enter your password to confirm', confirm: 'I understand that my account is deleted permanently.',
      wrong: 'The password is incorrect.', needPassword: 'Enter your password.',
      social: 'You signed in with Google or Apple, so your account has no password. Tick the box below to delete it.',
      socialRefused: 'The server asks for more than your sign-in to delete this account. Contact support and we will delete it for you.',
      failed: 'The account could not be deleted. Please try again.', offline: 'No internet connection. Try again when you are back online.',
    }
  : {
      title: 'حذف الحساب', close: 'إغلاق', cancel: 'إلغاء', submit: 'حذف حسابي', deleting: 'جارٍ الحذف...',
      warning: 'حذف الحساب نهائي ولا يمكن التراجع عنه.',
      lose1: 'ستُحذف بياناتك الشخصية وعناوينك المحفوظة.',
      lose2: 'لن تتمكن من متابعة طلباتك ومرتجعاتك من هذا الحساب.',
      password: 'أدخل كلمة المرور للتأكيد', confirm: 'أفهم أن حسابي سيُحذف نهائياً.',
      wrong: 'كلمة المرور غير صحيحة.', needPassword: 'أدخل كلمة المرور.',
      social: 'سجّلت الدخول بحساب جوجل أو أبل، لذلك ليس لحسابك كلمة مرور. اختر المربع أدناه لحذفه.',
      socialRefused: 'الخادم يطلب تأكيدًا إضافيًا لحذف هذا الحساب. تواصل مع الدعم وسنحذفه لك.',
      failed: 'تعذّر حذف الحساب، حاول مرة أخرى.', offline: 'لا يوجد اتصال بالإنترنت. حاول مرة أخرى عند عودة الاتصال.',
    }));

const canSubmit = computed(() => confirmed.value && !busy.value);

const close = () => { if (!busy.value) emit('close'); };

const submit = async () => {
  error.value = '';
  if (!social && !password.value) {
    error.value = text.value.needPassword;
    passwordInput.value?.focus();
    return;
  }
  busy.value = true;
  try {
    await authActions.deleteAccount(social ? '' : password.value);
    window.location.href = '/';
  } catch (err) {
    const status = Number(err?.response?.status) || 0;
    if (!err?.response) error.value = text.value.offline;
    else if (status === 422 || status === 403) error.value = social ? text.value.socialRefused : text.value.wrong;
    else error.value = text.value.failed;
    busy.value = false;
  }
};

const onKey = (event) => { if (event.key === 'Escape') close(); };
onMounted(() => {
  window.addEventListener('keydown', onKey);
  nextTick(() => passwordInput.value?.focus());
});
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped>
.delete-account-overlay { position: fixed; inset: 0; z-index: 10050; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.55); }
.delete-account-dialog { width: 100%; max-width: 460px; border-radius: 16px; background: #fff; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18); font-family: 'IBM Plex Sans Arabic', sans-serif; color: #0f172a; }
.dialog-head { display: flex; align-items: center; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid #f1f5f9; }
.dialog-head h3 { margin: 0; font-size: 18px; font-weight: 700; color: #b91c1c; }
.close-btn { width: 36px; height: 36px; border: 0; border-radius: 8px; background: transparent; font-size: 22px; line-height: 1; color: #334155; cursor: pointer; }
.close-btn:hover { background: #f1f5f9; }
.dialog-body { display: flex; flex-direction: column; gap: 10px; padding: 20px; }
.social-note { margin: 0; padding: 10px 12px; border-radius: 8px; background: #f8fafc; color: #334155; font-size: 14px; line-height: 1.6; }
.warning { margin: 0; padding: 10px 12px; border-radius: 8px; background: #fef2f2; color: #991b1b; font-weight: 600; font-size: 14px; }
.consequences { margin: 0; padding-inline-start: 20px; color: #475569; font-size: 14px; line-height: 1.7; }
.field-label { margin-top: 6px; font-size: 14px; font-weight: 600; }
.field-input { box-sizing: border-box; width: 100%; height: 44px; padding: 0 12px; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; font-size: 15px; }
.field-input:focus { outline: none; border-color: #b91c1c; box-shadow: 0 0 0 3px rgba(185, 28, 28, 0.15); }
.field-input.has-error { border-color: #dc2626; }
.field-error { color: #dc2626; font-size: 13px; }
.confirm-row { display: flex; align-items: flex-start; gap: 8px; margin-top: 4px; font-size: 14px; color: #334155; cursor: pointer; }
.confirm-row input { width: 18px; height: 18px; margin-top: 2px; accent-color: #b91c1c; }
.dialog-actions { display: flex; gap: 10px; margin-top: 10px; }
.dialog-actions button { flex: 1; min-height: 44px; border-radius: 8px; font: 700 14px 'IBM Plex Sans Arabic', sans-serif; cursor: pointer; }
.btn-secondary { border: 1px solid #cbd5e1; background: #fff; color: #0f172a; }
.btn-danger { border: 0; background: #b91c1c; color: #fff; }
.btn-danger:hover:not(:disabled) { background: #991b1b; }
.dialog-actions button:disabled { opacity: 0.55; cursor: not-allowed; }
</style>
