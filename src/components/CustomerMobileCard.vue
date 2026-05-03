<script setup>
import StatusBadge from './StatusBadge.vue'

defineProps({
  customer: {
    type: Object,
    required: true,
  },
})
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
  </article>
</template>
