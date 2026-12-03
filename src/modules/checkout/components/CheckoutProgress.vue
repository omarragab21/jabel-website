<template>
  <div v-if="currentStep < 5 || failure" class="checkout-progress-wrapper" :data-testid="failure ? `checkout-progress-${failure}` : 'checkout-progress'">
    <div class="checkout-progress">
      <div
        v-for="(step, index) in steps"
        :key="step.id"
        class="step-item"
        :class="stepClass(step, index)"
      >
        <div class="step-circle">
          <!-- A failed payment / order: every step before the last one is done, the last one shows what went wrong. -->
          <svg v-if="failure === 'error' && isLast(index)" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          <svg v-else-if="failure === 'warning' && isLast(index)" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>
          <i v-else-if="isDone(step, index)" class="fas fa-check"></i>
          <span v-else>{{ step.id }}</span>
        </div>
        <span class="step-label">{{ step.label }}</span>
      </div>
      <div class="progress-line"></div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  currentStep: { type: Number, required: true },
  steps: { type: Array, required: true },
  // '' (normal), 'error' (the payment failed) or 'warning' (the order could not be completed).
  failure: { type: String, default: '' },
});

const isLast = (index) => index === props.steps.length - 1;
const isDone = (step, index) => (props.failure ? !isLast(index) : props.currentStep > step.id);
const stepClass = (step, index) => ({
  active: !props.failure && props.currentStep === step.id,
  completed: isDone(step, index),
  'is-error': props.failure === 'error' && isLast(index),
  'is-warning': props.failure === 'warning' && isLast(index),
});
</script>

<style scoped>
/* A white band across the page with a hairline underneath; the steps follow the page direction. */
.checkout-progress-wrapper { position: relative; margin-bottom: 40px; padding: 24px 0; background: #fff; box-shadow: 0 0 0 100vmax #fff; clip-path: inset(0 -100vmax); }
.checkout-progress-wrapper::after { content: ''; position: absolute; inset-inline: -100vmax; bottom: 0; height: 1px; background: #e2e8f0; }
.checkout-progress { display: flex; justify-content: space-between; position: relative; max-width: 576px; margin: 0 auto; }
.progress-line { position: absolute; top: 16px; inset-inline: 40px; height: 2px; background: #e2e8f0; z-index: 1; }
.step-item { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 4px; width: 80px; }
.step-circle { width: 32px; height: 32px; border-radius: 50%; background: #fff; border: 2px solid #e2e8f0; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #94a3b8; transition: all 0.3s; }
.step-label { font-size: 14px; font-weight: 400; color: #94a3b8; }
.step-item.active .step-circle { background: var(--color-brand-primary, #000); border-color: var(--color-brand-primary); color: var(--color-brand-contrast, #ffffff); }
.step-item.active .step-label { color: #000; font-weight: 500; }
.step-item.completed .step-circle { background: var(--color-brand-primary, #000); border-color: var(--color-brand-primary); color: var(--color-brand-contrast, #ffffff); }
.step-item.completed .step-label { color: #000; }
.step-item.is-error .step-circle { background: #e53333; border-color: #e53333; color: #fff; }
.step-item.is-warning .step-circle { background: #f59e1f; border-color: #f59e1f; color: #fff; }
.step-item.is-error .step-label, .step-item.is-warning .step-label { color: #000; }
/* On a failure page the band sits right above the result card, which brings its own spacing. */
.checkout-progress-wrapper[data-testid^='checkout-progress-'] { margin-bottom: 0; }
@media (max-width: 768px) { .checkout-progress-wrapper { margin-bottom: 24px; } }
</style>
