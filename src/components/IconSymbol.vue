<script setup>
defineProps({
  name: {
    type: String,
    required: true,
  },
  size: {
    type: [String, Number],
    default: 24,
  },
})
</script>

<template>
  <span class="material-symbols-outlined icon-symbol" :style="{ fontSize: `${size}px` }" aria-hidden="true">
    {{ name }}
  </span>
</template>
