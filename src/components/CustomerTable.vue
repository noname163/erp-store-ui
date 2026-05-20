<script setup>
import BaseButton from './BaseButton.vue'
import IconSymbol from './IconSymbol.vue'
import StatusBadge from './StatusBadge.vue'

defineProps({
  customers: {
    type: Array,
    required: true,
  },
  total: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['edit-customer', 'view-customer'])
</script>

<template>
  <section class="table-card" aria-label="Customer table">
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th>Customer Code</th>
            <th>Customer Name</th>
            <th>Phone</th>
            <th class="data-table__center">Status</th>
            <th>Created Date</th>
            <th class="data-table__right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="customer in customers" :key="customer.id">
            <td class="data-table__code">{{ customer.code }}</td>
            <td>
              <div class="customer-cell">
                <div class="avatar" :class="customer.avatarClass">{{ customer.initials }}</div>
                <div>
                  <strong>{{ customer.name }}</strong>
                  <span>{{ customer.email }}</span>
                </div>
              </div>
            </td>
            <td>{{ customer.phone }}</td>
            <td class="data-table__center">
              <StatusBadge :status="customer.status" />
            </td>
            <td>{{ customer.createdAt }}</td>
            <td>
              <div class="row-actions">
                <button class="icon-button" type="button" :aria-label="`View ${customer.name}`" @click="emit('view-customer', customer.id)">
                  <IconSymbol name="visibility" size="20" />
                </button>
                <button class="icon-button" type="button" :aria-label="`Edit ${customer.name}`" @click="emit('edit-customer', customer.id)">
                  <IconSymbol name="edit" size="20" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="customers.length === 0">
            <td class="empty-state" colspan="6">No customers match the selected filters.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="table-card__footer">
      <p>
        Showing <strong>{{ customers.length ? 1 : 0 }}</strong> to
        <strong>{{ customers.length }}</strong> of <strong>{{ total || customers.length }}</strong> customers
      </p>
      <div class="pagination" aria-label="Pagination">
        <BaseButton variant="ghost" icon="chevron_left" aria-label="Previous page" />
        <button class="pagination__page pagination__page--active" type="button">1</button>
        <button class="pagination__page" type="button">2</button>
        <button class="pagination__page" type="button">3</button>
        <span>...</span>
        <button class="pagination__page" type="button">12</button>
        <BaseButton variant="ghost" icon="chevron_right" aria-label="Next page" />
      </div>
    </footer>
  </section>
</template>
