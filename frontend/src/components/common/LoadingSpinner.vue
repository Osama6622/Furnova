<script setup>
defineProps({
  label: { type: String, default: 'Loading...' },
});
</script>

<template>
  <div class="d-flex flex-column align-items-center justify-content-center py-5 my-4">
    <div
      class="spinner-border"
      style="width: 2.2rem; height: 2.2rem; color: var(--furnova-secondary)"
      role="status"
    >
      <span class="visually-hidden">{{ label }}</span>
    </div>
    <p class="text-muted-warm small mt-3 mb-0">{{ label }}</p>
  </div>
</template>
