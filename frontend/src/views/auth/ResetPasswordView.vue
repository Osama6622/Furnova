<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';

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
    error.value = 'Passwords do not match.';
    return;
  }
  loading.value = true;
  try {
    await api.post('/auth/reset-password', { token: token.value, password: password.value });
    toast.success('Password reset. Please sign in.');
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
      <h1 class="text-center mb-4">Reset password</h1>
      <div v-if="error" class="alert alert-danger py-2 small">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="mb-3"><label class="form-label">Reset token</label><input v-model="token" class="form-control" required /></div>
        <div class="mb-3"><label class="form-label">New password</label><input v-model="password" type="password" minlength="8" class="form-control" required autocomplete="new-password" /></div>
        <div class="mb-3"><label class="form-label">Confirm new password</label><input v-model="confirm" type="password" class="form-control" required autocomplete="new-password" /></div>
        <button class="btn btn-furnova w-100" :disabled="loading">{{ loading ? 'Saving…' : 'Reset password' }}</button>
      </form>
    </div>
  </div>
</template>
