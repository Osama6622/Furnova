import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  const token = ref(localStorage.getItem('furnova_token') || null);
  const loading = ref(false);
  const initialized = ref(false);

  const isAuthenticated = computed(() => Boolean(user.value && token.value));
  const isAdmin = computed(() => user.value?.role === 'ADMIN');
  const fullName = computed(() =>
    user.value ? `${user.value.firstName} ${user.value.lastName}`.trim() : ''
  );

  function setSession(newToken, newUser) {
    token.value = newToken;
    user.value = newUser;
    if (newToken) {
      localStorage.setItem('furnova_token', newToken);
    } else {
      localStorage.removeItem('furnova_token');
    }
  }

  async function fetchMe() {
    if (!token.value) {
      initialized.value = true;
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      user.value = data.data.user;
      return user.value;
    } catch {
      setSession(null, null);
      return null;
    } finally {
      initialized.value = true;
    }
  }

  async function login(credentials) {
    loading.value = true;
    try {
      const { data } = await api.post('/auth/login', credentials);
      setSession(data.data.token, data.data.user);
      return data.data.user;
    } finally {
      loading.value = false;
    }
  }

  async function register(payload) {
    loading.value = true;
    try {
      const { data } = await api.post('/auth/register', payload);
      setSession(data.data.token, data.data.user);
      return data.data.user;
    } finally {
      loading.value = false;
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    setSession(null, null);
  }

  async function updateProfile(payload) {
    const { data } = await api.put('/users/profile', payload);
    user.value = data.data.user;
    return user.value;
  }

  async function changePassword(payload) {
    const { data } = await api.put('/users/password', payload);
    return data;
  }

  return {
    user,
    token,
    loading,
    initialized,
    isAuthenticated,
    isAdmin,
    fullName,
    fetchMe,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
  };
});
