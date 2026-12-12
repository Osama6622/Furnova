<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t, te } = useI18n();

const props = defineProps({
  status: { type: String, required: true },
});

const badgeClass = computed(() => {
  const map = {
    PENDING: 'bg-warning-subtle text-warning-emphasis border-warning-subtle',
    CONFIRMED: 'bg-info-subtle text-info-emphasis border-info-subtle',
    PROCESSING: 'bg-primary-subtle text-primary-emphasis border-primary-subtle',
    SHIPPED: 'bg-secondary-subtle text-dark border-secondary-subtle',
    DELIVERED: 'bg-success-subtle text-success-emphasis border-success-subtle',
    CANCELLED: 'bg-danger-subtle text-danger-emphasis border-danger-subtle',
    PAID: 'bg-success-subtle text-success-emphasis border-success-subtle',
    FAILED: 'bg-danger-subtle text-danger-emphasis border-danger-subtle',
    REFUNDED: 'bg-secondary-subtle text-secondary-emphasis border-secondary-subtle',
  };
  return map[props.status] || 'bg-light text-dark';
});

const label = computed(() => (te(`status.${props.status}`) ? t(`status.${props.status}`) : props.status));
</script>

<template>
  <span class="badge border rounded-pill fw-medium px-2 py-1" :class="badgeClass">
    {{ label }}
  </span>
</template>
