<script setup>
import { ref } from 'vue';
import api from '@/services/api';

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
      <h1 class="text-center mb-1">Forgot password</h1>
      <p class="text-center text-muted-warm mb-4">Enter your email and we'll prepare a reset link.</p>
      <div v-if="error" class="alert alert-danger py-2 small">{{ error }}</div>
      <div v-if="message" class="alert alert-success py-2 small">{{ message }}</div>
      <div v-if="devToken" class="alert alert-warning small">
        <strong>Development mode:</strong> no email service is configured, so the reset link is shown here.
        <router-link :to="{ name: 'reset-password', query: { token: devToken } }" class="d-block mt-1">Open reset page →</router-link>
      </div>
      <form @submit.prevent="submit">
        <div class="mb-3"><label class="form-label">Email</label><input v-model="email" type="email" class="form-control" required /></div>
        <button class="btn btn-furnova w-100" :disabled="loading">{{ loading ? 'Sending…' : 'Send reset link' }}</button>
      </form>
      <p class="text-center small mt-3 mb-0"><router-link to="/login">Back to sign in</router-link></p>
    </div>
  </div>
</template>
