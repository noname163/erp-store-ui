<script setup>
import IconSymbol from './IconSymbol.vue'

defineProps({
  label: {
    type: String,
    required: true,
  },
  value: {
    type: String,
    required: true,
  },
  note: {
    type: String,
    required: true,
  },
  icon: {
    type: String,
    required: true,
  },
  tone: {
    type: String,
    default: 'neutral',
  },
})
</script>

<template>
  <article class="kpi-card">
    <div>
      <p>{{ label }}</p>
      <strong>{{ value }}</strong>
      <span :class="`kpi-card__note kpi-card__note--${tone}`">{{ note }}</span>
    </div>
    <IconSymbol class="kpi-card__watermark" :name="icon" size="88" />
  </article>
</template>
