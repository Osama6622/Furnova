<script setup>
import { useI18n } from 'vue-i18n';
import { formatPrice } from '@/utils/formatters';
const { t } = useI18n();
</script>

<template>
  <div class="bg-dark text-white py-2 text-center small" style="letter-spacing: 0.03em">
    <div class="container d-flex flex-wrap justify-content-center align-items-center gap-3">
      <span>{{ t('announcement.freeShipping', { amount: formatPrice(1000) }) }}</span>
      <span class="opacity-50 d-none d-md-inline">|</span>
      <span class="d-none d-md-inline">
        {{ t('announcement.coupon', { code: 'WELCOME10' }) }}
      </span>
    </div>
  </div>
</template>
