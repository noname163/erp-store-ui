<script setup>
import IconSymbol from './IconSymbol.vue'

defineProps({
  variant: {
    type: String,
    default: 'secondary',
    validator: (value) => ['primary', 'secondary', 'ghost'].includes(value),
  },
  icon: {
    type: String,
    default: '',
  },
  fullWidth: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <button class="base-button" :class="[`base-button--${variant}`, { 'base-button--full': fullWidth }]">
    <IconSymbol v-if="icon" :name="icon" size="18" />
    <span><slot /></span>
  </button>
</template>
