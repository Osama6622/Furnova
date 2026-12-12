<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';

const { t } = useI18n();
const email = ref('');
const loading = ref(false);
const message = ref('');
const error = ref('');
const devToken = ref('');

async function submit() {
  loading.value = true;
  error.value = '';
  message.value = '';
  try {
    const { data } = await api.post('/auth/forgot-password', { email: email.value });
    message.value = data.message;
    devToken.value = data.data?.devResetToken || '';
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
      <h1 class="text-center mb-1">{{ t('auth.forgotTitle') }}</h1>
      <p class="text-center text-muted-warm mb-4">{{ t('auth.forgotSub') }}</p>
      <div v-if="error" class="alert alert-danger py-2 small">{{ error }}</div>
      <div v-if="message" class="alert alert-success py-2 small">{{ message }}</div>
      <div v-if="devToken" class="alert alert-warning small">
        {{ t('auth.devResetNotice') }}
        <router-link :to="{ name: 'reset-password', query: { token: devToken } }" class="d-block mt-1">{{ t('auth.openResetPage') }}</router-link>
      </div>
      <form @submit.prevent="submit">
        <div class="mb-3"><label class="form-label">{{ t('auth.email') }}</label><input v-model="email" type="email" class="form-control" required /></div>
        <button class="btn btn-furnova w-100" :disabled="loading">{{ loading ? t('auth.sending') : t('auth.sendReset') }}</button>
      </form>
      <p class="text-center small mt-3 mb-0"><router-link to="/login">{{ t('auth.backToSignIn') }}</router-link></p>
    </div>
  </div>
</template>
