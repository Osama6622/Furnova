<script setup>
import { useToastStore } from '@/stores/toastStore';

const toastStore = useToastStore();
</script>

<template>
  <div class="toast-container position-fixed bottom-0 end-0 p-3" style="z-index: 1090">
    <div
      v-for="t in toastStore.toasts"
      :key="t.id"
      class="toast show align-items-center border-0 shadow-lg mb-2"
      :class="{
        'bg-dark text-white': t.type === 'success' || t.type === 'info',
        'bg-danger text-white': t.type === 'danger',
      }"
      role="alert"
    >
      <div class="d-flex align-items-center px-3 py-2">
        <i
          class="bi me-2"
          :class="{
            'bi-check-circle-fill text-success': t.type === 'success',
            'bi-exclamation-circle-fill': t.type === 'danger',
            'bi-info-circle-fill text-warning': t.type === 'info',
          }"
        ></i>
        <div class="toast-body p-1 small">{{ t.message }}</div>
        <button
          type="button"
          class="btn-close btn-close-white ms-auto"
          aria-label="Close"
          @click="toastStore.remove(t.id)"
        ></button>
      </div>
    </div>
  </div>
</template>
