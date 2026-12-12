<script setup>
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
</script>

<template>
  <div class="container py-5 text-center">
    <div class="display-1 font-serif" style="color: var(--furnova-secondary)">404</div>
    <h2>{{ t('notFound.title') }}</h2>
    <p class="text-muted-warm">{{ t('notFound.subtitle') }}</p>
    <router-link to="/" class="btn btn-furnova px-4">{{ t('notFound.backHome') }}</router-link>
  </div>
</template>
