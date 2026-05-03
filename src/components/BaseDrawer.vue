<script setup>
import IconSymbol from './IconSymbol.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
  open: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close'])
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="drawer-backdrop" role="presentation" @click.self="emit('close')">
      <aside class="drawer-panel" role="dialog" aria-modal="true" :aria-labelledby="`${title}-drawer-title`">
        <header class="drawer-panel__header">
          <div>
            <h2 :id="`${title}-drawer-title`">{{ title }}</h2>
            <p v-if="subtitle">{{ subtitle }}</p>
          </div>
          <button class="icon-button" type="button" aria-label="Close drawer" @click="emit('close')">
            <IconSymbol name="close" size="22" />
          </button>
        </header>
        <div class="drawer-panel__body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="drawer-panel__footer">
          <slot name="footer" />
        </footer>
      </aside>
    </div>
  </Teleport>
</template>
