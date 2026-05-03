<script setup>
import IconSymbol from './IconSymbol.vue'
import StatusBadge from './StatusBadge.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  eyebrow: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    default: '',
  },
  meta: {
    type: Array,
    default: () => [],
  },
  icon: {
    type: String,
    default: 'more_vert',
  },
})
</script>

<template>
  <article class="record-card">
    <div class="record-card__header">
      <div>
        <p v-if="eyebrow">{{ eyebrow }}</p>
        <h2>{{ title }}</h2>
      </div>
      <StatusBadge v-if="status" :status="status" />
      <button v-else class="icon-button" type="button" aria-label="Record actions">
        <IconSymbol :name="icon" size="20" />
      </button>
    </div>
    <dl class="record-card__meta">
      <div v-for="item in meta" :key="item.label">
        <dt>{{ item.label }}</dt>
        <dd>{{ item.value }}</dd>
      </div>
    </dl>
  </article>
</template>
