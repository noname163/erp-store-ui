<script setup>
import StatusBadge from './StatusBadge.vue'
import IconSymbol from './IconSymbol.vue'

defineProps({
  customer: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['edit', 'view'])
</script>

<template>
  <article class="customer-card">
    <div class="customer-card__header">
      <div class="customer-card__identity">
        <div class="avatar avatar--large" :class="customer.avatarClass">{{ customer.initials }}</div>
        <div>
          <h2>{{ customer.name }}</h2>
          <p>{{ customer.code }}</p>
        </div>
      </div>
      <StatusBadge :status="customer.status" />
    </div>
    <dl class="customer-card__meta">
      <div>
        <dt>Contact</dt>
        <dd>{{ customer.phone }}</dd>
      </div>
      <div>
        <dt>Volume</dt>
        <dd>{{ customer.volume }}</dd>
      </div>
    </dl>
    <div class="record-card-actions">
      <button class="icon-button" type="button" aria-label="View customer" @click.stop="emit('view', customer.id)">
        <IconSymbol name="visibility" />
      </button>
      <button class="icon-button" type="button" aria-label="Edit customer" @click.stop="emit('edit', customer.id)">
        <IconSymbol name="edit" />
      </button>
    </div>
  </article>
</template>
