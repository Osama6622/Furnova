<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const toast = useToastStore();

const token = ref(route.query.token || '');
const password = ref('');
const confirm = ref('');
const loading = ref(false);
const error = ref('');

async function submit() {
  error.value = '';
  if (password.value !== confirm.value) {
    error.value = t('auth.passwordMismatch');
    return;
  }
  loading.value = true;
  try {
    await api.post('/auth/reset-password', { token: token.value, password: password.value });
    toast.success(t('auth.resetSuccess'));
    router.push({ name: 'login' });
  } catch (err) {
    error.value = err.response?.data?.details?.[0]?.message || err.friendlyMessage;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="container py-5" style="max-width: 460px">
    <div class="furnova-card p-4 p-md-5">
      <h1 class="text-center mb-4">{{ t('auth.resetTitle') }}</h1>
      <div v-if="error" class="alert alert-danger py-2 small">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="mb-3"><label class="form-label">{{ t('auth.resetToken') }}</label><input v-model="token" class="form-control" required /></div>
        <div class="mb-3"><label class="form-label">{{ t('auth.newPassword') }}</label><input v-model="password" type="password" minlength="8" class="form-control" required autocomplete="new-password" /></div>
        <div class="mb-3"><label class="form-label">{{ t('auth.confirmNewPassword') }}</label><input v-model="confirm" type="password" class="form-control" required autocomplete="new-password" /></div>
        <button class="btn btn-furnova w-100" :disabled="loading">{{ loading ? t('auth.saving') : t('auth.resetBtn') }}</button>
      </form>
    </div>
  </div>
</template>
