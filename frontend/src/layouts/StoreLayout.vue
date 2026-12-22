<script setup>
import AnnouncementBar from '@/components/layout/AnnouncementBar.vue';
import SiteNavbar from '@/components/layout/SiteNavbar.vue';
import SiteFooter from '@/components/layout/SiteFooter.vue';
import ShoppingAssistant from '@/components/assistant/ShoppingAssistant.vue';
</script>

<template>
  <div class="d-flex flex-column min-vh-100">
    <AnnouncementBar />
    <SiteNavbar />
    <main class="flex-grow-1">
      <router-view />
    </main>
    <SiteFooter />
    <ShoppingAssistant />
  </div>
</template>
