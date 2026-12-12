<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';

const { t } = useI18n();
const auth = useAuthStore();
const toast = useToastStore();
const form = reactive({ firstName: auth.user.firstName, lastName: auth.user.lastName, phone: auth.user.phone || '' });
const saving = ref(false);

async function save() {
  saving.value = true;
  try {
    await auth.updateProfile({ ...form });
    toast.success(t('account.profileUpdated'));
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="furnova-card p-4">
    <h4 class="font-serif">{{ t('account.personalInfo') }}</h4>
    <form class="row g-3" @submit.prevent="save">
      <div class="col-md-6"><label class="form-label">{{ t('auth.firstName') }}</label><input v-model="form.firstName" class="form-control" required /></div>
      <div class="col-md-6"><label class="form-label">{{ t('auth.lastName') }}</label><input v-model="form.lastName" class="form-control" required /></div>
      <div class="col-md-6"><label class="form-label">{{ t('auth.email') }}</label><input :value="auth.user.email" class="form-control" disabled /></div>
      <div class="col-md-6"><label class="form-label">{{ t('checkout.phone') }}</label><input v-model="form.phone" class="form-control" /></div>
      <div class="col-12"><button class="btn btn-furnova px-4" :disabled="saving">{{ saving ? t('auth.saving') : t('account.saveChanges') }}</button></div>
    </form>
  </div>
</template>
