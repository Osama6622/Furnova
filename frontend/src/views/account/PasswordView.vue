<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';

const { t } = useI18n();
const auth = useAuthStore();
const toast = useToastStore();
const form = reactive({ currentPassword: '', newPassword: '', confirm: '' });
const saving = ref(false);

async function save() {
  if (form.newPassword !== form.confirm) return toast.error(t('auth.passwordMismatch'));
  saving.value = true;
  try {
    await auth.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
    toast.success(t('account.passwordChanged'));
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
    <h4 class="font-serif">{{ t('account.changePassword') }}</h4>
    <form @submit.prevent="save">
      <div class="mb-3"><label class="form-label">{{ t('account.currentPassword') }}</label><input v-model="form.currentPassword" type="password" class="form-control" required autocomplete="current-password" /></div>
      <div class="mb-3"><label class="form-label">{{ t('auth.newPassword') }}</label><input v-model="form.newPassword" type="password" minlength="8" class="form-control" required autocomplete="new-password" /></div>
      <div class="mb-3"><label class="form-label">{{ t('auth.confirmNewPassword') }}</label><input v-model="form.confirm" type="password" class="form-control" required autocomplete="new-password" /></div>
      <button class="btn btn-furnova px-4" :disabled="saving">{{ saving ? t('auth.saving') : t('account.updatePassword') }}</button>
    </form>
  </div>
</template>
