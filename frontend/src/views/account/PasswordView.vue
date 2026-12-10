<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';

const auth = useAuthStore();
const toast = useToastStore();
const form = reactive({ currentPassword: '', newPassword: '', confirm: '' });
const saving = ref(false);

async function save() {
  if (form.newPassword !== form.confirm) return toast.error('New passwords do not match.');
  saving.value = true;
  try {
    await auth.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
    toast.success('Password changed.');
    Object.assign(form, { currentPassword: '', newPassword: '', confirm: '' });
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="furnova-card p-4" style="max-width: 520px">
    <h4 class="font-serif">Change password</h4>
    <form @submit.prevent="save">
      <div class="mb-3"><label class="form-label">Current password</label><input v-model="form.currentPassword" type="password" class="form-control" required autocomplete="current-password" /></div>
      <div class="mb-3"><label class="form-label">New password</label><input v-model="form.newPassword" type="password" minlength="8" class="form-control" required autocomplete="new-password" /></div>
      <div class="mb-3"><label class="form-label">Confirm new password</label><input v-model="form.confirm" type="password" class="form-control" required autocomplete="new-password" /></div>
      <button class="btn btn-furnova px-4" :disabled="saving">{{ saving ? 'Saving…' : 'Update password' }}</button>
    </form>
  </div>
</template>
