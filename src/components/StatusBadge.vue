<script setup>
const labels = {
  active: 'Active',
  inactive: 'Inactive',
  review: 'Review',
}

defineProps({
  status: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <span class="status-badge" :class="`status-badge--${status}`">
    {{ labels[status] || status }}
  </span>
</template>
