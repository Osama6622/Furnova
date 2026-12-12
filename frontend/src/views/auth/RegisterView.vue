<script setup>
import { reactive, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useToastStore } from '@/stores/toastStore';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const toast = useToastStore();

const form = reactive({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
const error = ref('');
const mismatch = computed(() => form.confirm && form.password !== form.confirm);

async function submit() {
  error.value = '';
  if (form.password !== form.confirm) {
    error.value = t('auth.passwordMismatch');
    return;
  }
  try {
    const { confirm, ...payload } = form;
    await auth.register(payload);
    await cart.mergeGuestCartAfterLogin();
    toast.success(t('auth.accountCreated'));
    router.push(route.query.redirect || '/');
  } catch (err) {
    error.value = err.response?.data?.details?.[0]?.message || err.friendlyMessage;
  }
}
</script>

<template>
  <div class="container py-5" style="max-width: 520px">
    <div class="furnova-card p-4 p-md-5">
      <h1 class="text-center mb-1">{{ t('auth.registerTitle') }}</h1>
      <p class="text-center text-muted-warm mb-4">{{ t('auth.registerSub') }}</p>
      <div v-if="error" class="alert alert-danger py-2 small" role="alert">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="row g-3">
          <div class="col-6"><label class="form-label">{{ t('auth.firstName') }}</label><input v-model="form.firstName" class="form-control" required /></div>
          <div class="col-6"><label class="form-label">{{ t('auth.lastName') }}</label><input v-model="form.lastName" class="form-control" required /></div>
          <div class="col-12"><label class="form-label">{{ t('auth.email') }}</label><input v-model="form.email" type="email" class="form-control" required autocomplete="email" /></div>
          <div class="col-12"><label class="form-label">{{ t('auth.password') }}</label><input v-model="form.password" type="password" minlength="8" class="form-control" required autocomplete="new-password" /><div class="form-text">{{ t('auth.passwordHint') }}</div></div>
          <div class="col-12"><label class="form-label">{{ t('auth.confirmPassword') }}</label><input v-model="form.confirm" type="password" class="form-control" :class="{ 'is-invalid': mismatch }" required /><div class="invalid-feedback">{{ t('auth.passwordMismatch') }}</div></div>
        </div>
        <button class="btn btn-furnova w-100 btn-lg mt-4" :disabled="auth.loading">{{ auth.loading ? t('auth.creating') : t('auth.createAccount') }}</button>
      </form>
      <p class="text-center small mt-3 mb-0">{{ t('auth.alreadyHaveAccount') }} <router-link to="/login">{{ t('auth.signInBtn') }}</router-link></p>
    </div>
  </div>
</template>
