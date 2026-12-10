<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useToastStore } from '@/stores/toastStore';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const wishlist = useWishlistStore();
const toast = useToastStore();

const form = reactive({ email: '', password: '' });
const error = ref('');

async function submit() {
  error.value = '';
  try {
    const user = await auth.login(form);
    await cart.mergeGuestCartAfterLogin();
    await wishlist.fetchWishlist();
    toast.success(`Welcome back, ${user.firstName}!`);
    router.push(route.query.redirect || (user.role === 'ADMIN' ? '/admin' : '/'));
  } catch (err) {
    error.value = err.response?.data?.details?.[0]?.message || err.friendlyMessage;
  }
}

function fillDemo(kind) {
  form.email = kind === 'admin' ? 'admin@furnova.com' : 'customer@furnova.com';
  form.password = kind === 'admin' ? 'Admin@123456' : 'Customer@123456';
}
</script>

<template>
  <div class="container py-5" style="max-width: 460px">
    <div class="furnova-card p-4 p-md-5">
      <h1 class="text-center mb-1">Welcome back</h1>
      <p class="text-center text-muted-warm mb-4">Sign in to your Furnova account</p>
      <div v-if="error" class="alert alert-danger py-2 small" role="alert">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="mb-3"><label class="form-label" for="email">Email</label><input id="email" v-model="form.email" type="email" class="form-control" required autocomplete="email" /></div>
        <div class="mb-2"><label class="form-label" for="pw">Password</label><input id="pw" v-model="form.password" type="password" class="form-control" required autocomplete="current-password" /></div>
        <div class="text-end mb-3"><router-link to="/forgot-password" class="small">Forgot password?</router-link></div>
        <button class="btn btn-furnova w-100 btn-lg" :disabled="auth.loading">{{ auth.loading ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <p class="text-center small mt-3 mb-0">New to Furnova? <router-link to="/register">Create an account</router-link></p>
      <div class="mt-4 p-3 rounded-3 bg-sand small">
        <strong>Demo credentials (development only)</strong>
        <div class="d-flex gap-2 mt-2">
          <button type="button" class="btn btn-sm btn-furnova-outline" @click="fillDemo('customer')">Use customer</button>
          <button type="button" class="btn btn-sm btn-furnova-outline" @click="fillDemo('admin')">Use admin</button>
        </div>
      </div>
    </div>
  </div>
</template>
