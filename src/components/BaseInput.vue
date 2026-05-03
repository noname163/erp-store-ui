<script setup>
import IconSymbol from './IconSymbol.vue'

defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  icon: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <label class="field" :class="{ 'field--with-icon': icon }">
    <IconSymbol v-if="icon" class="field__icon" :name="icon" size="20" />
    <input
      class="field__control"
      :value="modelValue"
      v-bind="$attrs"
      @input="emit('update:modelValue', $event.target.value)"
    />
  </label>
</template>
