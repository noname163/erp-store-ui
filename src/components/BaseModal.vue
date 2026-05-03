<script setup>
import IconSymbol from './IconSymbol.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  open: {
    type: Boolean,
    default: false,
  },
  subtitle: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['close'])
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" role="presentation" @click.self="emit('close')">
      <section class="modal-panel" role="dialog" aria-modal="true" :aria-labelledby="`${title}-modal-title`">
        <header class="modal-panel__header">
          <div>
            <h2 :id="`${title}-modal-title`">{{ title }}</h2>
            <p v-if="subtitle" class="modal-panel__subtitle">{{ subtitle }}</p>
          </div>
          <button class="icon-button icon-button--framed" type="button" aria-label="Close dialog" @click="emit('close')">
            <IconSymbol name="close" size="20" />
          </button>
        </header>
        <slot />
      </section>
    </div>
  </Teleport>
</template>
