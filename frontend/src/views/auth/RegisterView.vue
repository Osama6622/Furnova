<script setup>
import { reactive, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useToastStore } from '@/stores/toastStore';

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
    error.value = 'Passwords do not match.';
    return;
  }
  try {
    const { confirm, ...payload } = form;
    await auth.register(payload);
    await cart.mergeGuestCartAfterLogin();
    toast.success('Account created. Welcome to Furnova!');
    router.push(route.query.redirect || '/');
  } catch (err) {
    error.value = err.response?.data?.details?.[0]?.message || err.friendlyMessage;
  }
}
</script>

<template>
  <div class="container py-5" style="max-width: 520px">
    <div class="furnova-card p-4 p-md-5">
      <h1 class="text-center mb-1">Create account</h1>
      <p class="text-center text-muted-warm mb-4">Join Furnova for faster checkout and order tracking</p>
      <div v-if="error" class="alert alert-danger py-2 small" role="alert">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="row g-3">
          <div class="col-6"><label class="form-label">First name</label><input v-model="form.firstName" class="form-control" required /></div>
          <div class="col-6"><label class="form-label">Last name</label><input v-model="form.lastName" class="form-control" required /></div>
          <div class="col-12"><label class="form-label">Email</label><input v-model="form.email" type="email" class="form-control" required autocomplete="email" /></div>
          <div class="col-12"><label class="form-label">Password</label><input v-model="form.password" type="password" minlength="8" class="form-control" required autocomplete="new-password" /><div class="form-text">At least 8 characters.</div></div>
          <div class="col-12"><label class="form-label">Confirm password</label><input v-model="form.confirm" type="password" class="form-control" :class="{ 'is-invalid': mismatch }" required /><div class="invalid-feedback">Passwords do not match.</div></div>
        </div>
        <button class="btn btn-furnova w-100 btn-lg mt-4" :disabled="auth.loading">{{ auth.loading ? 'Creating…' : 'Create account' }}</button>
      </form>
      <p class="text-center small mt-3 mb-0">Already have an account? <router-link to="/login">Sign in</router-link></p>
    </div>
  </div>
</template>
