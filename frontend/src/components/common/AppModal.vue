<script setup>
defineProps({ title: { type: String, required: true }, size: { type: String, default: '' } });
const emit = defineEmits(['close']);
</script>

<template>
  <div>
    <div class="modal-backdrop fade show"></div>
    <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" @click.self="emit('close')">
      <div class="modal-dialog modal-dialog-scrollable modal-dialog-centered" :class="size">
        <div class="modal-content border-0 shadow">
          <div class="modal-header">
            <h5 class="modal-title font-serif fs-4">{{ title }}</h5>
            <button type="button" class="btn-close" aria-label="Close" @click="emit('close')"></button>
          </div>
          <div class="modal-body"><slot /></div>
          <div v-if="$slots.footer" class="modal-footer"><slot name="footer" /></div>
        </div>
      </div>
    </div>
  </div>
</template>
