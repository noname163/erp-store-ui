<script setup>
import BaseButton from './BaseButton.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  actions: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['action'])
</script>

<template>
  <section class="page-header">
    <div>
      <h1>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
    <div v-if="actions.length" class="page-header__actions">
      <BaseButton
        v-for="action in actions"
        :key="action.id || action.label"
        :variant="action.variant"
        :icon="action.icon"
        type="button"
        @click="emit('action', action)"
      >
        {{ action.label }}
      </BaseButton>
    </div>
  </section>
</template>
