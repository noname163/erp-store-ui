<script setup>
import BaseInput from './BaseInput.vue'
import BaseSelect from './BaseSelect.vue'

defineProps({
  label: {
    type: String,
    required: true,
  },
  modelValue: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  icon: {
    type: String,
    default: '',
  },
  options: {
    type: Array,
    default: () => [],
  },
  invalid: {
    type: Boolean,
    default: false,
  },
  errorMessage: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <label class="form-field" :class="{ 'form-field--invalid': invalid || errorMessage }">
    <span>{{ label }}</span>
    <BaseSelect
      v-if="type === 'select'"
      :model-value="modelValue"
      :options="options"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <textarea
      v-else-if="type === 'textarea'"
      class="textarea-control"
      :value="modelValue"
      :placeholder="placeholder"
      rows="4"
      @input="emit('update:modelValue', $event.target.value)"
    />
    <BaseInput
      v-else
      :model-value="modelValue"
      :type="type"
      :icon="icon"
      :placeholder="placeholder"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <small v-if="errorMessage" class="form-field__error">{{ errorMessage }}</small>
  </label>
</template>
