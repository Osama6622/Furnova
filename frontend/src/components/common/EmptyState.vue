<script setup>
defineProps({
  icon: { type: String, default: 'bi-box-seam' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  actionLabel: { type: String, default: '' },
  actionTo: { type: String, default: '' },
});
</script>

<template>
  <div class="text-center py-5 px-3 furnova-card">
    <div
      class="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle bg-sand"
      style="width: 68px; height: 68px"
    >
      <i class="bi fs-2" :class="icon" style="color: var(--furnova-secondary-dark)"></i>
    </div>
    <h4 class="font-serif mb-2">{{ title }}</h4>
    <p v-if="description" class="text-muted-warm mx-auto mb-4" style="max-width: 420px">
      {{ description }}
    </p>
    <router-link v-if="actionLabel && actionTo" :to="actionTo" class="btn btn-furnova px-4">
      {{ actionLabel }}
    </router-link>
    <slot />
  </div>
</template>
