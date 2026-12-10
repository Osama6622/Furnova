<script setup>
defineProps({
  rating: { type: Number, default: 0 },
  count: { type: Number, default: null },
  size: { type: String, default: '0.85rem' },
});
</script>

<template>
  <span class="d-inline-flex align-items-center gap-1" :style="{ fontSize: size }">
    <span class="d-inline-flex" style="color: #c59b5f">
      <i
        v-for="n in 5"
        :key="n"
        class="bi"
        :class="
          n <= Math.round(rating)
            ? 'bi-star-fill'
            : n - 0.5 <= rating
              ? 'bi-star-half'
              : 'bi-star'
        "
      ></i>
    </span>
    <span v-if="count !== null" class="text-muted-warm ms-1" style="font-size: 0.78rem">
      {{ Number(rating || 0).toFixed(1) }} ({{ count }})
    </span>
  </span>
</template>
