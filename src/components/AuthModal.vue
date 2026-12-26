<template>
  <transition name="modal-fade">
    <div v-if="isOpen" class="auth-modal-overlay" @click.self="closeModal">
      <div class="auth-modal-content" :class="{ 'success-modal-shell': resetSuccess }" :dir="currentDir" role="dialog" aria-modal="true" :aria-label="t('auth.welcome')" data-testid="auth-modal">
        <template v-if="resetSuccess">
          <section class="reset-success-state" role="status" aria-live="polite">
            <div class="checkmark-circle" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M8.5 16.5L13.5 21.5L24 10.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
            <div class="reset-success-copy">
              <h2>{{ t('auth.reset_done_title') }}</h2>
              <p>{{ t('auth.reset_done_message') }}</p>
            </div>
            <button type="button" class="reset-success-btn" @click="closeModal">
              {{ t('cart.continue_shopping') }}
            </button>
          </section>
        </template>
        <template v-else>
        <div v-if="showHeader" class="modal-header">
          <div class="modal-header-text">
            <h2 class="title" style="font-weight: 800;">{{ t('auth.welcome') }}</h2>
            <p class="subtitle">{{ t('auth.welcome_subtitle') }}</p>
          </div>
          <button class="close-btn" @click="closeModal" type="button" :aria-label="t('common.close') || 'Close'">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div v-if="showHeader" class="tabs">
          <button 
            type="button"
            class="tab-btn"
            data-testid="auth-tab-login"
            :aria-pressed="currentTab === 'login'"
            :class="{ active: currentTab === 'login' }"
            @click="currentTab = 'login'; clearMessages()"
          >
            {{ t('auth.login') }}
          </button>
          <button 
            type="button"
            class="tab-btn"
            data-testid="auth-tab-register"
            :aria-pressed="currentTab === 'register'"
            :class="{ active: currentTab === 'register' }"
            @click="currentTab = 'register'; clearMessages()"
          >
            {{ t('auth.register') }}
          </button>
        </div>

        <!-- Custom Alerts -->
        <div v-if="globalSuccess" class="custom-alert success-alert" :dir="currentDir" role="status" aria-live="polite">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
          <span>{{ globalSuccess }}</span>
        </div>

        <div v-if="globalError" class="custom-alert error-alert" :dir="currentDir" role="alert" aria-live="assertive">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-alert-circle"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
          <span>{{ globalError }}</span>
        </div>

        <!-- Login Form -->
        <form v-if="currentTab === 'login'" @submit.prevent="handleLogin" class="auth-form" :dir="currentDir" novalidate :aria-busy="loading">
          <div class="form-group">
            <label>{{ t('auth.email') }}</label>
            <div class="input-wrapper">
              <input type="email" v-model="loginForm.email" :placeholder="t('auth.email_placeholder')" autocomplete="email" :aria-invalid="Boolean(errors.loginEmail)" :aria-describedby="errors.loginEmail ? 'login-email-error' : undefined" />
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="input-icon"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
            </div>
            <span v-if="errors.loginEmail" id="login-email-error" class="inline-error-msg">{{ errors.loginEmail }}</span>
          </div>

          <div class="form-group">
            <label>{{ t('auth.password') }}</label>
            <div class="input-wrapper">
              <input :type="showLoginPassword ? 'text' : 'password'" v-model="loginForm.password" :placeholder="t('auth.password_placeholder')" autocomplete="current-password" :aria-invalid="Boolean(errors.loginPassword)" :aria-describedby="errors.loginPassword ? 'login-password-error' : undefined" />
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="input-icon"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              <button type="button" class="eye-btn" @click="showLoginPassword = !showLoginPassword" :aria-label="showLoginPassword ? t('auth.hide_password') || 'Hide password' : t('auth.show_password') || 'Show password'">
                <transition name="eye-anim" mode="out-in">
                  <PasswordEyeIcon v-if="showLoginPassword" key="open" class="eye-svg eye-open-svg" />
                  <svg v-else key="closed" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" class="eye-svg eye-closed-svg" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6.57943 11.571C5.44335 11.0866 4.45814 10.4145 3.65023 9.73485L2.10996 11.2751C1.9883 11.3968 1.82831 11.4585 1.66831 11.4585H1.66742C1.50742 11.4585 1.34743 11.3976 1.22577 11.2751C0.981602 11.031 0.981602 10.6352 1.22577 10.391L2.7285 8.88828C1.75823 7.91822 1.20211 7.09769 1.14624 7.01356C0.954573 6.72606 1.032 6.33853 1.3195 6.14686C1.607 5.9552 1.99453 6.0327 2.1862 6.3202C2.21786 6.36687 5.40118 11.0419 9.99951 11.0419C14.5978 11.0419 17.7812 6.36689 17.8129 6.31939C18.0046 6.03272 18.3929 5.9552 18.6795 6.14686C18.9662 6.33853 19.0437 6.72608 18.8529 7.01275C18.797 7.09684 18.2413 7.9167 17.2718 8.88622L18.7766 10.391C19.0208 10.6352 19.0208 11.031 18.7766 11.2751C18.655 11.3968 18.495 11.4585 18.335 11.4585H18.3341C18.1741 11.4585 18.0141 11.3976 17.8924 11.2751L16.3502 9.73289C15.5425 10.4125 14.5574 11.0847 13.4215 11.5694L14.2868 13.0116C14.4643 13.3074 14.3684 13.6916 14.0726 13.8691C13.9718 13.9291 13.861 13.9583 13.7518 13.9583C13.5393 13.9583 13.3326 13.85 13.2151 13.655L12.2164 11.9904C11.5208 12.1801 10.7803 12.2911 9.99951 12.2911C9.21947 12.2911 8.47965 12.1811 7.78474 11.9917L6.78681 13.655C6.66931 13.85 6.4626 13.9583 6.2501 13.9583C6.14094 13.9583 6.03014 13.9299 5.9293 13.8691C5.63347 13.6916 5.53761 13.3074 5.71511 13.0116L6.57943 11.571Z" />
                  </svg>
                </transition>
              </button>
            </div>
            <span v-if="errors.loginPassword" id="login-password-error" class="inline-error-msg">{{ errors.loginPassword }}</span>
          </div>

          <div class="login-options-row">
            <label class="remember-me-label">
              <input
                v-model="rememberMe"
                type="checkbox"
                class="remember-me-checkbox"
                :aria-label="t('auth.remember_me')"
              />
              <span>{{ t('auth.remember_me') }}</span>
            </label>
          </div>

          <!-- Forgot password is back: the backend now has forgot-password -> code -> reset-password (Postman 2026-12-21). -->
          <div class="forgot-password">
            <a href="#" data-testid="forgot-link" @click.prevent="clearMessages(); currentTab = 'forgot-password'">{{ t('auth.forgot_password') }}</a>
          </div>

          <button type="submit" class="submit-btn" :disabled="loading">
            <span v-if="loading" class="loading-content"><span class="button-spinner" aria-hidden="true"></span>{{ t('auth.loading') }}</span>
            <span v-else>{{ t('auth.submit_login') }}</span>
          </button>

          <SocialLoginButtons v-if="socialAllowed" :disabled="loading || socialBusy" :dir="currentDir" @select="handleSocial" />

          <div class="continue-browsing">
            <a href="#" @click.prevent="closeModal">{{ t('auth.continue_browsing') }}</a>
          </div>
        </form>

        <!-- Register Form -->
        <form v-else-if="currentTab === 'register'" @submit.prevent="handleRegister" class="auth-form" :dir="currentDir" novalidate :aria-busy="loading">
          <div class="form-group">
            <label>{{ t('auth.name') }}</label>
            <div class="input-wrapper">
              <input type="text" v-model="registerForm.name" :placeholder="t('auth.name_placeholder')" autocomplete="name" :aria-invalid="Boolean(errors.name)" />
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="input-icon"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </div>
            <span v-if="errors.name" class="inline-error-msg">{{ errors.name }}</span>
          </div>

          <div class="form-group">
            <label>{{ t('auth.email') }}</label>
            <div class="input-wrapper">
              <input type="email" v-model="registerForm.email" :placeholder="t('auth.email_placeholder')" autocomplete="email" :aria-invalid="Boolean(errors.email)" />
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="input-icon"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
            </div>
            <span v-if="errors.email" class="inline-error-msg">{{ errors.email }}</span>
          </div>

          <div class="form-group">
            <label>{{ t('auth.phone') }}</label>
            <PhoneCountryInput
              v-model="registerForm.phone"
              v-model:country="selectedCountry"
              :error="Boolean(errors.phone)"
              :dir="currentDir"
              :country-label="t('auth.country')"
            />
            <span v-if="errors.phone" class="inline-error-msg">{{ errors.phone }}</span>
          </div>

          <div class="form-group">
            <label>{{ t('auth.password') }}</label>
            <div class="input-wrapper">
              <input :type="showRegisterPassword ? 'text' : 'password'" v-model="registerForm.password" :placeholder="t('auth.password_placeholder')" autocomplete="new-password" :aria-invalid="Boolean(errors.password)" />
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="input-icon"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              <button type="button" class="eye-btn" @click="showRegisterPassword = !showRegisterPassword" :aria-label="showRegisterPassword ? t('auth.hide_password') || 'Hide password' : t('auth.show_password') || 'Show password'">
                <transition name="eye-anim" mode="out-in">
                  <PasswordEyeIcon v-if="showRegisterPassword" key="open" class="eye-svg eye-open-svg" />
                  <svg v-else key="closed" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" class="eye-svg eye-closed-svg" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6.57943 11.571C5.44335 11.0866 4.45814 10.4145 3.65023 9.73485L2.10996 11.2751C1.9883 11.3968 1.82831 11.4585 1.66831 11.4585H1.66742C1.50742 11.4585 1.34743 11.3976 1.22577 11.2751C0.981602 11.031 0.981602 10.6352 1.22577 10.391L2.7285 8.88828C1.75823 7.91822 1.20211 7.09769 1.14624 7.01356C0.954573 6.72606 1.032 6.33853 1.3195 6.14686C1.607 5.9552 1.99453 6.0327 2.1862 6.3202C2.21786 6.36687 5.40118 11.0419 9.99951 11.0419C14.5978 11.0419 17.7812 6.36689 17.8129 6.31939C18.0046 6.03272 18.3929 5.9552 18.6795 6.14686C18.9662 6.33853 19.0437 6.72608 18.8529 7.01275C18.797 7.09684 18.2413 7.9167 17.2718 8.88622L18.7766 10.391C19.0208 10.6352 19.0208 11.031 18.7766 11.2751C18.655 11.3968 18.495 11.4585 18.335 11.4585H18.3341C18.1741 11.4585 18.0141 11.3976 17.8924 11.2751L16.3502 9.73289C15.5425 10.4125 14.5574 11.0847 13.4215 11.5694L14.2868 13.0116C14.4643 13.3074 14.3684 13.6916 14.0726 13.8691C13.9718 13.9291 13.861 13.9583 13.7518 13.9583C13.5393 13.9583 13.3326 13.85 13.2151 13.655L12.2164 11.9904C11.5208 12.1801 10.7803 12.2911 9.99951 12.2911C9.21947 12.2911 8.47965 12.1811 7.78474 11.9917L6.78681 13.655C6.66931 13.85 6.4626 13.9583 6.2501 13.9583C6.14094 13.9583 6.03014 13.9299 5.9293 13.8691C5.63347 13.6916 5.53761 13.3074 5.71511 13.0116L6.57943 11.571Z" />
                  </svg>
                </transition>
              </button>
            </div>
            <span v-if="errors.password" class="inline-error-msg">{{ errors.password }}</span>
            <span class="password-hint">{{ t('auth.password_hint') }}</span>
          </div>


          <button type="submit" class="submit-btn" :disabled="loading">
            <span v-if="loading" class="loading-content"><span class="button-spinner" aria-hidden="true"></span>{{ t('auth.loading') }}</span>
            <span v-else>{{ t('auth.submit_register') }}</span>
          </button>

          <SocialLoginButtons v-if="socialAllowed" :disabled="loading || socialBusy" :dir="currentDir" @select="handleSocial" />

          <div class="continue-browsing">
            <a href="#" @click.prevent="closeModal">{{ t('auth.continue_browsing') }}</a>
          </div>
        </form>

        <!-- Forgot Password Form -->
        <form v-else-if="currentTab === 'forgot-password'" @submit.prevent="handleForgotPassword" class="auth-form" :dir="currentDir" novalidate>
          <div class="forgot-password-header">
            <h2>{{ t('auth.forgot_title') }}</h2>
            <p>{{ t('auth.forgot_subtitle') }}</p>
          </div>
          <div class="form-group">
            <label>{{ t('auth.email') }}</label>
            <div class="input-wrapper">
              <input type="email" v-model="forgotPasswordForm.email" :placeholder="t('auth.email_placeholder')" autocomplete="email" :aria-invalid="Boolean(errors.forgotEmail)" />
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="input-icon"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
            </div>
            <span v-if="errors.forgotEmail" class="inline-error-msg">{{ errors.forgotEmail }}</span>
          </div>

          <!-- other_desgin_cases/furniture-auth-forgot-password--validation-error: the send button stays grey until the email is fixed. -->
          <button type="submit" class="submit-btn" :disabled="loading || Boolean(errors.forgotEmail)" data-testid="forgot-submit">
            {{ loading ? t('auth.loading') : t('auth.send_reset_link') }}
          </button>

          <div class="continue-browsing">
            <a href="#" @click.prevent="currentTab = 'login'">{{ t('auth.back_to_login') }}</a>
          </div>
        </form>

        <!-- Verification code (after sign-up, and in the middle of a password reset) -->
        <AuthOtpStep
          v-else-if="currentTab === 'verify'"
          :key="`${verifyState.purpose}:${verifyState.target}`"
          :target="verifyState.target"
          :purpose="verifyState.purpose"
          :channel="verifyState.channel"
          :resend-in="verifyState.resendIn"
          :dir="currentDir"
          @back="leaveVerification"
          @verified="onVerified"
        />

        <!-- New password, after a verified reset code -->
        <form v-else-if="currentTab === 'reset-password'" @submit.prevent="handleResetPassword" class="auth-form" :dir="currentDir" novalidate>
          <div class="forgot-password-header">
            <h2>{{ t('auth.reset_title') }}</h2>
            <p>{{ t('auth.reset_subtitle') }}</p>
          </div>
          <div class="form-group">
            <label>{{ t('auth.new_password') }}</label>
            <div class="input-wrapper">
              <input :type="showResetPassword ? 'text' : 'password'" v-model="resetForm.password" :placeholder="t('auth.password_placeholder')" autocomplete="new-password" :aria-invalid="Boolean(errors.resetPassword)" :aria-describedby="errors.resetPassword ? 'reset-password-error' : undefined" data-testid="reset-password" />
              <button type="button" class="eye-btn" data-testid="reset-password-eye" @click="showResetPassword = !showResetPassword" :aria-label="showResetPassword ? t('auth.hide_password') || 'Hide password' : t('auth.show_password') || 'Show password'">
                <transition name="eye-anim" mode="out-in">
                  <PasswordEyeIcon v-if="showResetPassword" key="open" class="eye-svg eye-open-svg" />
                  <svg v-else key="closed" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" class="eye-svg eye-closed-svg" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6.57943 11.571C5.44335 11.0866 4.45814 10.4145 3.65023 9.73485L2.10996 11.2751C1.9883 11.3968 1.82831 11.4585 1.66831 11.4585H1.66742C1.50742 11.4585 1.34743 11.3976 1.22577 11.2751C0.981602 11.031 0.981602 10.6352 1.22577 10.391L2.7285 8.88828C1.75823 7.91822 1.20211 7.09769 1.14624 7.01356C0.954573 6.72606 1.032 6.33853 1.3195 6.14686C1.607 5.9552 1.99453 6.0327 2.1862 6.3202C2.21786 6.36687 5.40118 11.0419 9.99951 11.0419C14.5978 11.0419 17.7812 6.36689 17.8129 6.31939C18.0046 6.03272 18.3929 5.9552 18.6795 6.14686C18.9662 6.33853 19.0437 6.72608 18.8529 7.01275C18.797 7.09684 18.2413 7.9167 17.2718 8.88622L18.7766 10.391C19.0208 10.6352 19.0208 11.031 18.7766 11.2751C18.655 11.3968 18.495 11.4585 18.335 11.4585H18.3341C18.1741 11.4585 18.0141 11.3976 17.8924 11.2751L16.3502 9.73289C15.5425 10.4125 14.5574 11.0847 13.4215 11.5694L14.2868 13.0116C14.4643 13.3074 14.3684 13.6916 14.0726 13.8691C13.9718 13.9291 13.861 13.9583 13.7518 13.9583C13.5393 13.9583 13.3326 13.85 13.2151 13.655L12.2164 11.9904C11.5208 12.1801 10.7803 12.2911 9.99951 12.2911C9.21947 12.2911 8.47965 12.1811 7.78474 11.9917L6.78681 13.655C6.66931 13.85 6.4626 13.9583 6.2501 13.9583C6.14094 13.9583 6.03014 13.9299 5.9293 13.8691C5.63347 13.6916 5.53761 13.3074 5.71511 13.0116L6.57943 11.571Z" />
                  </svg>
                </transition>
              </button>
            </div>
            <span v-if="errors.resetPassword" id="reset-password-error" class="inline-error-msg">{{ errors.resetPassword }}</span>
            <span class="password-hint">{{ t('auth.password_hint') }}</span>
          </div>
          <button type="submit" class="submit-btn" :disabled="loading || resetBusy" data-testid="reset-submit">
            {{ resetBusy ? t('auth.loading') : t('auth.reset_submit') }}
          </button>
        </form>
        </template>
      </div>

    </div>
  </transition>
</template>

<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import PasswordEyeIcon from './PasswordEyeIcon.vue'
import PhoneCountryInput from './PhoneCountryInput.vue'
import SocialLoginButtons from './SocialLoginButtons.vue'
import AuthOtpStep from './AuthOtpStep.vue'
import { buildSocialLoginPayload } from '../utils/socialLoginPayload'
import { authActions, authState } from '../store/auth'
import api from '../config/axios'
import { validatePhoneByCountry } from '../data/countries'
import { apiErrorText, readableMessage } from '../utils/apiMessages'

const { t, locale } = useI18n()
const route = useRoute()
const isRtl = computed(() => locale.value === 'ar')
const currentDir = computed(() => isRtl.value ? 'rtl' : 'ltr')

const emit = defineEmits(['close'])

defineProps({
  logo: String,
  siteName: String
})

const isOpen = ref(false)
const currentTab = ref('login')
const loading = computed(() => authState.loading)
const globalError = ref('')
const globalSuccess = ref('')
const resetSuccess = ref(false)
const showLoginPassword = ref(false)
const showRegisterPassword = ref(false)
const showResetPassword = ref(false)
const rememberMe = ref(typeof localStorage !== 'undefined' && localStorage.getItem('c_remember') === 'true')

const selectedCountry = ref('JO')


const loginForm = reactive({
  email: '',
  password: ''
})

const registerForm = reactive({
  name: '',
  email: '',
  phone: '',
  password: ''
})

const forgotPasswordForm = reactive({
  email: ''
})

// The verification step: who the code went to, why, and what the server told about resending.
const verifyState = reactive({ target: '', purpose: 'register', channel: 'email', resendIn: 60, resetToken: '' })
const resetForm = reactive({ password: '' })
const resetBusy = ref(false)
const showHeader = computed(() => !['forgot-password', 'verify', 'reset-password'].includes(currentTab.value))

const errors = reactive({
  loginEmail: '',
  loginPassword: '',
  name: '',
  email: '',
  phone: '',
  password: '',
  forgotEmail: '',
  resetPassword: ''
})

// Editing the email clears its error, which also re-enables the send button.
watch(() => forgotPasswordForm.email, () => { errors.forgotEmail = '' })

const clearMessages = () => {
  globalError.value = ''
  globalSuccess.value = ''
  errors.loginEmail = ''
  errors.loginPassword = ''
  errors.name = ''
  errors.email = ''
  errors.phone = ''
  errors.password = ''
  errors.forgotEmail = ''
  errors.resetPassword = ''
}

const validatePhone = (phone, country) => {
  return validatePhoneByCountry(phone, country, locale.value)
}

const validateLoginForm = () => {
  clearMessages();
  let isValid = true;
  
  if (!loginForm.email) {
    errors.loginEmail = t('auth.email_required');
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginForm.email)) {
    errors.loginEmail = t('auth.email_invalid');
    isValid = false;
  }
  
  if (!loginForm.password) {
    errors.loginPassword = t('auth.password_required');
    isValid = false;
  } else if (loginForm.password.length < 6) {
    errors.loginPassword = t('auth.password_min');
    isValid = false;
  }
  
  return isValid;
}

const validateRegisterForm = () => {
  clearMessages();
  let isValid = true;
  
  if (!registerForm.name) {
    errors.name = t('auth.name_required');
    isValid = false;
  } else if (registerForm.name.trim().length < 3) {
    errors.name = t('auth.name_min');
    isValid = false;
  }
  
  if (!registerForm.email) {
    errors.email = t('auth.email_required');
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
    errors.email = t('auth.email_invalid');
    isValid = false;
  }
  
  const phoneError = validatePhone(registerForm.phone, selectedCountry.value);
  if (phoneError) {
    errors.phone = phoneError;
    isValid = false;
  }
  
  if (!registerForm.password) {
    errors.password = t('auth.password_required');
    isValid = false;
  } else if (registerForm.password.length < 6) {
    errors.password = t('auth.password_min');
    isValid = false;
  }
  
  return isValid;
}

const validateForgotPasswordForm = () => {
  clearMessages();
  let isValid = true;
  
  if (!forgotPasswordForm.email) {
    errors.forgotEmail = t('auth.email_required');
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotPasswordForm.email)) {
    errors.forgotEmail = t('auth.email_invalid');
    isValid = false;
  }
  
  return isValid;
}

// The modal opens on the login tab (QA 2026-12-02: ?openAuth=true opened the register tab). A caller may ask for
// the register tab explicitly: openModal({ tab: 'register' }).
const DEFAULT_TAB = 'login'
const OPENABLE_TABS = ['login', 'register']

// Escape closes the modal, like the close button and a click outside it.
const onKeydown = (event) => {
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault()
    closeModal()
  }
}

// Firebase is fetched when the window opens (not on the click): browsers, Safari first, block a sign-in pop-up that
// opens after waiting for a download, so the click must reach signInWithPopup at once.
let socialModule = null
// Hidden when Firebase does not accept this address of the site: the buttons could only end in an error.
const socialAllowed = ref(true)
const preloadSocial = async () => {
  try {
    socialModule ||= await import('../firebase/socialAuth')
    socialAllowed.value = await socialModule.isSocialAuthAllowedHere()
  } catch { /* the click loads it again and shows its own message */ }
  return socialModule
}

const openModal = (options = {}) => {
  isOpen.value = true
  preloadSocial()
  currentTab.value = OPENABLE_TABS.includes(options?.tab) ? options.tab : DEFAULT_TAB
  resetSuccess.value = false
  rememberMe.value = typeof localStorage !== 'undefined' && localStorage.getItem('c_remember') === 'true'
  document.body.style.overflow = 'hidden'
  // The cookie banner is hidden while the window is open, so it never covers the bottom of it on a small phone.
  document.body.classList.add('auth-modal-open')
  clearMessages()
  document.removeEventListener('keydown', onKeydown)
  document.addEventListener('keydown', onKeydown)
}

const closeModal = () => {
  isOpen.value = false
  currentTab.value = DEFAULT_TAB
  resetSuccess.value = false
  clearResetSecrets()
  forgotPasswordForm.email = ''
  document.body.style.overflow = ''
  document.body.classList.remove('auth-modal-open')
  document.removeEventListener('keydown', onKeydown)
  emit('close')
}

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.classList.remove('auth-modal-open')
})

const getPostAuthRedirect = () => {
  const redirect = route.query.redirect
  if (
    typeof redirect !== 'string' ||
    !redirect.startsWith('/') ||
    redirect.startsWith('//') ||
    redirect.startsWith('/\\') ||
    [...redirect].some((char) => {
      const code = char.charCodeAt(0);
      return code <= 31 || code === 127 || char === '\\';
    })
  ) {
    return ''
  }
  return redirect
}

const finishAuthentication = () => {
  const redirect = getPostAuthRedirect()
  closeModal()

  if (redirect) {
    window.location.assign(redirect)
    return
  }

  cleanAuthQuery()
  window.location.reload()
}

const cleanAuthQuery = () => {
  if (typeof window === 'undefined') return
  const cleanUrlObject = new URL(window.location.href)
  cleanUrlObject.searchParams.delete('openAuth')
  cleanUrlObject.searchParams.delete('redirect')
  const cleanUrl = cleanUrlObject.pathname + cleanUrlObject.search + cleanUrlObject.hash
  window.history.replaceState({}, document.title, cleanUrl || '/')
}

const getServerErrorMessage = (error, fallback) => {
  const response = error?.response?.data
  const fieldError = response?.errors && Object.values(response.errors).flat()[0]
  if (fieldError) return apiErrorText(error, locale.value) || fallback
  if (error?.response?.status === 401 || error?.response?.status === 422) {
    return fallback
  }
  return readableMessage(response?.message, locale.value, fallback)
}

const logUnexpectedAuthError = (error) => {
  const status = error?.response?.status
  if (![401, 422].includes(status)) console.error(error)
}

const handleForgotPassword = async () => {
  if (!validateForgotPasswordForm()) {
    globalError.value = t('auth.please_fix_errors');
    return;
  }
  clearMessages()
  authState.loading = true
  try {
    const email = forgotPasswordForm.email.trim()
    const ticket = await authActions.forgotPassword(email)
    // The typed email stays, so Back from the code step finds it again; it is cleared after a successful reset or when the modal closes.
    openVerification({ target: ticket?.target || email, purpose: 'password_reset', channel: ticket?.verification_channel, resendIn: ticket?.resend_available_in_seconds })
  } catch (error) {
    logUnexpectedAuthError(error)
    globalError.value = error?.response?.status === 429
      ? t('auth.too_many')
      : getServerErrorMessage(error, t('auth.reset_error'))
  } finally {
    authState.loading = false
  }
}

const openVerification = ({ target, purpose, channel, resendIn }) => {
  clearMessages()
  Object.assign(verifyState, { target, purpose, channel: channel || 'email', resendIn: Number(resendIn) > 0 ? Number(resendIn) : 60, resetToken: '' })
  currentTab.value = 'verify'
}

const leaveVerification = () => {
  clearMessages()
  currentTab.value = verifyState.purpose === 'password_reset' ? 'forgot-password' : 'register'
}

// A sign-up code logs the customer in (the session is stored by verifyOtp); a reset code unlocks the new-password form.
const onVerified = (data) => {
  if (verifyState.purpose === 'password_reset') {
    verifyState.resetToken = data?.reset_token || ''
    resetForm.password = ''
    currentTab.value = 'reset-password'
    return
  }
  globalSuccess.value = data?.message || t('auth.login_success')
  setTimeout(() => finishAuthentication(), 800)
}

// The reset token and the typed password never outlive the flow.
const clearResetSecrets = () => {
  verifyState.resetToken = ''
  resetForm.password = ''
  showResetPassword.value = false
}

const handleResetPassword = async () => {
  clearMessages()
  if (resetForm.password.length < 6) errors.resetPassword = t('auth.password_min')
  if (errors.resetPassword) return
  resetBusy.value = true
  try {
    await authActions.resetPassword({ reset_token: verifyState.resetToken, password: resetForm.password })
    clearResetSecrets()
    forgotPasswordForm.email = ''
    resetSuccess.value = true
  } catch (error) {
    logUnexpectedAuthError(error)
    globalError.value = error?.response?.status === 429 ? t('auth.too_many') : getServerErrorMessage(error, t('auth.reset_password_error'))
  } finally {
    resetBusy.value = false
  }
}

const handleLogin = async () => {
  if (!validateLoginForm()) {
    globalError.value = t('auth.please_fix_errors');
    return;
  }
  clearMessages()
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('c_remember', String(rememberMe.value))
    }
    const res = await authActions.login(loginForm, { remember: rememberMe.value })
    globalSuccess.value = res.message || t('auth.login_success')
    setTimeout(() => {
      finishAuthentication()
    }, 1000)
  } catch (error) {
    logUnexpectedAuthError(error)
    globalError.value = getServerErrorMessage(error, t('auth.login_error'))
  }
}

const handleRegister = async () => {
  if (!validateRegisterForm()) {
    globalError.value = t('auth.please_fix_errors');
    return;
  }
  clearMessages()
  try {
    const res = await authActions.register(registerForm)
    // The server holds the account until the emailed code is entered: no token yet.
    if (!res?.token) {
      openVerification({ target: res?.target || registerForm.email, purpose: 'register', channel: res?.verification_channel, resendIn: res?.resend_available_in_seconds ?? res?.data?.resend_available_in_seconds })
      return
    }
    globalSuccess.value = res.message || t('auth.login_success')
    setTimeout(() => {
      finishAuthentication()
    }, 1000)
  } catch (error) {
    logUnexpectedAuthError(error)
    globalError.value = getServerErrorMessage(error, t('auth.register_error'))
  }
}

// Google / Apple through Firebase: the window gives a Firebase token, the server turns it into a normal session.
const socialBusy = ref(false)

const handleSocial = async (provider) => {
  if (socialBusy.value) return
  clearMessages()
  socialBusy.value = true
  let social = null
  try {
    // Normally already loaded when the window opened (see preloadSocial); awaiting only when that is still running.
    social = socialModule || await import('../firebase/socialAuth')
    if (!social.isSocialAuthConfigured()) {
      globalError.value = t('auth.social_unavailable')
      return
    }
    const info = await social.signInWithProvider(provider)
    const res = await authActions.socialLogin(buildSocialLoginPayload(provider, info), { remember: true })
    globalSuccess.value = res.message || t('auth.login_success')
    setTimeout(() => {
      finishAuthentication()
    }, 1000)
  } catch (error) {
    if (social?.isSocialAuthCancelled(error)) return
    logUnexpectedAuthError(error)
    const firebaseKey = social?.socialAuthErrorKey(error)
    if (firebaseKey === 'social_domain') console.error(`Add ${window.location.hostname} to the Firebase authorised domains (Authentication > Settings).`)
    // 404 = the server has no Google/Apple sign-in route yet
    globalError.value = firebaseKey
      ? t(`auth.${firebaseKey}`)
      : error?.response?.status === 404
        ? t('auth.social_unavailable')
        : getServerErrorMessage(error, t('auth.social_error'))
  } finally {
    socialBusy.value = false
  }
}

defineExpose({
  openModal,
  closeModal
})
</script>

<style scoped>
.auth-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: none;
  z-index: 999999 !important;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
}

.auth-modal-content {
  background: #fff;
  width: 100%;
  max-width: 460px;
  max-height: calc(100vh - 32px);
  border-radius: 8px;
  padding: 20px 22px;
  position: relative;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.18);
  margin: 16px;
  overflow-y: auto;
}

.auth-modal-content.success-modal-shell {
  width: 480px;
  max-width: calc(100vw - 32px);
  height: 287px;
  max-height: calc(100vh - 32px);
  padding: 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  overflow: hidden;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.101961);
}

.reset-success-state {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  text-align: center;
}

.checkmark-circle {
  width: 64px;
  height: 64px;
  flex: 0 0 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #10b981;
  border-radius: 24px;
}

.reset-success-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-top: -2px;
}

.reset-success-copy h2 {
  margin: 0;
  color: #000000;
  font-size: 20px;
  line-height: 30px;
  font-weight: 700;
}

.reset-success-copy p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
  line-height: 21px;
}

.reset-success-btn {
  width: 100%;
  height: 48px;
  margin-top: auto;
  border: 0;
  border-radius: 6px;
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  font: inherit;
  font-size: 16px;
  line-height: 24px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease;
}

.reset-success-btn:disabled,
.reset-success-btn:disabled:hover,
.reset-success-btn:disabled:active {
  background: var(--color-disabled-bg);
  border-color: var(--color-disabled-bg);
  color: var(--color-disabled-text);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.reset-success-btn:hover {
  background: var(--color-button-hover);
}

.reset-success-btn:active { background: var(--color-button-active); }

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;
}

.modal-header-text {
  flex: 1;
  text-align: right;
}

.auth-modal-content[dir="ltr"] .modal-header-text {
  text-align: left;
}

.close-btn {
  background: #f1f5f9;
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #6b7280;
  transition: all 0.2s;
  flex-shrink: 0;
  margin-top: 2px;
}

.close-btn:hover {
  background: #e5e7eb;
  color: #374151;
}

.title {
  font-size: 20px;
  line-height: 1.3;
  color: #111827;
  margin: 0 0 4px;
}

.subtitle {
  color: #6b7280;
  font-size: 13px;
  line-height: 1.4;
  margin: 0;
}

.tabs {
  display: flex;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 0;
  padding: 0;
  margin-bottom: 16px;
  direction: ltr; /* sign in on the left, new account on the right, in both languages */
}

.tab-btn {
  flex: 1;
  padding: 12px 0;
  border: none;
  background: transparent;
  color: #6b7280;
  font-size: 15px;
  font-weight: 700;
  border-radius: 0;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  box-shadow: none;
}

.custom-alert {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 10px;
  margin-bottom: 20px;
  font-size: 14px;
  font-weight: 700;
}

.success-alert {
  background: #ecfdf5;
  color: #059669;
  border: 1px solid #a7f3d0;
}

.error-alert {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
}

.form-group {
  margin-bottom: 20px;
  text-align: right;
}

.forgot-password-header {
  margin-bottom: 24px;
  text-align: right;
}

.forgot-password-header h2 {
  margin: 0 0 6px;
  color: #000000;
  font-size: 24px;
  line-height: 36px;
  font-weight: 800;
}

.forgot-password-header p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
  line-height: 21px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #374151;
  margin-bottom: 8px;
}

.input-wrapper {
  position: relative;
}

.input-wrapper input {
  width: 100%;
  padding: 13px 45px 13px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
  outline: none;
  text-align: right;
}

.input-wrapper input:focus,
.country-search-input:focus {
  border-color: #000000;
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.06);
}

.input-wrapper .input-icon {
  position: absolute;
  top: 50%;
  right: 15px;
  transform: translateY(-50%);
  color: #9ca3af;
  pointer-events: none;
  z-index: 1;
}

.eye-btn {
  position: absolute;
  top: 50%;
  left: 15px;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: #161616;
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  transition: opacity 0.2s, transform 0.15s ease;
  z-index: 2;
}

.eye-btn:hover {
  opacity: 0.7;
}

.eye-btn:active {
  transform: translateY(-50%) scale(0.9);
}

.eye-svg {
  width: 20px;
  height: 20px;
  display: block;
}

/* Eye Opening Animation */
.eye-open-svg {
  transform-origin: 10px 10px;
  animation: eye-open-pop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

/* Inner paths belong to PasswordEyeIcon; their origin is the eye's center in the icon's own coordinates */
.eye-open-svg :deep(.eye-contour) {
  transform-origin: 8.9583px 8.125px;
  animation: eye-lid-open 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

.eye-open-svg :deep(.eye-iris),
.eye-open-svg :deep(.eye-pupil) {
  transform-origin: 8.9583px 8.125px;
  animation: eye-pupil-reveal 0.32s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

/* Eye Closing Animation */
.eye-closed-svg {
  transform-origin: 10px 10px;
  animation: eye-lid-close 0.28s cubic-bezier(0.34, 1.3, 0.64, 1) forwards;
}

@keyframes eye-open-pop {
  0% {
    transform: scaleY(0.2) scaleX(0.85);
    opacity: 0.3;
  }
  65% {
    transform: scaleY(1.1) scaleX(1.02);
    opacity: 1;
  }
  100% {
    transform: scaleY(1) scaleX(1);
    opacity: 1;
  }
}

@keyframes eye-lid-open {
  0% {
    transform: scaleY(0.15);
  }
  65% {
    transform: scaleY(1.12);
  }
  100% {
    transform: scaleY(1);
  }
}

@keyframes eye-pupil-reveal {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(0.4);
    opacity: 0.5;
  }
  75% {
    transform: scale(1.18);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes eye-lid-close {
  0% {
    transform: scaleY(0.2) translateY(-2px);
    opacity: 0.3;
  }
  60% {
    transform: scaleY(1.12) translateY(1px);
    opacity: 1;
  }
  100% {
    transform: scaleY(1) translateY(0);
    opacity: 1;
  }
}

/* Vue Eye Transition */
.eye-anim-enter-active {
  transition: opacity 0.15s ease-out;
}
.eye-anim-leave-active {
  transition: opacity 0.1s ease-in;
}
.eye-anim-enter-from,
.eye-anim-leave-to {
  opacity: 0;
}


/* other_desgin_cases/furniture-auth-*--validation-error: red label, red border, 12/18 red message. */
.form-group:has(.inline-error-msg) > label { color: #e53333; }
.form-group:has(.inline-error-msg) .input-wrapper input,
.input-wrapper input[aria-invalid="true"] { border-color: #e53333; }
.form-group:has(.inline-error-msg) .input-wrapper input:focus { border-color: #e53333; box-shadow: 0 0 0 2px rgba(229, 51, 51, 0.12); }

.inline-error-msg {
  color: #e53333;
  font-size: 12px;
  line-height: 18px;
  margin-top: 8px;
  display: block;
  font-weight: 400;
  text-align: right;
}

.password-hint {
  display: block;
  margin-top: 6px;
  color: #6b7280;
  font-size: 11px;
  line-height: 1.5;
}


.forgot-password {
  text-align: right;
  margin-bottom: 20px;
}

.login-options-row {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin-top: -12px; /* cancels the form-group's 20px gap down to 8px, same as margin-bottom */
  margin-bottom: 8px;
}

.remember-me-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #64748b;
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.remember-me-checkbox {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #000000;
  cursor: pointer;
}

.forgot-password a {
  color: #000000;
  font-size: 13px;
  text-decoration: none;
  font-weight: 500;
}

.forgot-password a:hover {
  text-decoration: underline;
}

.submit-btn {
  width: 100%;
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  border: none;
  padding: 12px 16px;
  min-height: 48px;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s;
}

.submit-btn:hover {
  background: var(--color-button-hover);
}

.submit-btn:active { background: var(--color-button-active); }

.submit-btn:disabled {
  background: #e2e8f0;
  color: #94a3b8;
  cursor: not-allowed;
}

.loading-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.button-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.45);
  border-top-color: #fff;
  border-radius: 50%;
  animation: auth-spin 0.7s linear infinite;
}

@keyframes auth-spin {
  to { transform: rotate(360deg); }
}

.continue-browsing {
  text-align: center;
  margin-top: 20px;
}

.continue-browsing a {
  color: #6b7280;
  font-size: 14px;
  text-decoration: none;
}

.continue-browsing a:hover {
  color: #374151;
  text-decoration: underline;
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

/* LTR Layout Adjustments for English */
.auth-modal-content[dir="ltr"] .input-wrapper input {
  padding: 14px 14px 14px 45px;
  text-align: left;
}

.auth-modal-content[dir="ltr"] .input-wrapper .input-icon {
  right: auto;
  left: 15px;
}

.auth-modal-content[dir="ltr"] .eye-btn {
  left: auto;
  right: 15px;
}

.auth-modal-content[dir="ltr"] .inline-error-msg {
  text-align: left;
}


.auth-modal-content[dir="ltr"] .forgot-password {
  text-align: left;
}

.auth-modal-content[dir="ltr"] .forgot-password-header {
  text-align: left;
}

/* 320px phones: 16 + 22 on each side left 244px, which cannot hold six 40px code boxes. */
@media (max-width: 360px) {
  .auth-modal-content { margin: 8px; padding: 18px 14px; max-height: calc(100vh - 16px); }
}

@media (max-width: 520px) {
  .auth-modal-content.success-modal-shell {
    height: 287px;
    padding: 24px;
  }

  .reset-success-copy p {
    max-width: 280px;
  }
}
</style>
