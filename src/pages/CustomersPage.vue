<script setup>
import { computed, ref } from 'vue'
import BaseInput from '../components/BaseInput.vue'
import BaseSelect from '../components/BaseSelect.vue'
import CustomerMobileCard from '../components/CustomerMobileCard.vue'
import CustomerTable from '../components/CustomerTable.vue'
import IconSymbol from '../components/IconSymbol.vue'
import KpiCard from '../components/KpiCard.vue'
import PageHeader from '../components/PageHeader.vue'
import { customers, kpis, quickFilters, regionOptions, statusOptions } from '../data/customers'

const emit = defineEmits(['open-customer-form'])

const query = ref('')
const status = ref('')
const region = ref('')
const activeQuickFilter = ref('all')

const filteredCustomers = computed(() => {
  const search = query.value.trim().toLowerCase()

  return customers.filter((customer) => {
    const quickFilterMatch =
      activeQuickFilter.value === 'all' ||
      (activeQuickFilter.value === 'high-value' && customer.volumeValue >= 50000) ||
      (activeQuickFilter.value === 'pending-sync' && customer.status === 'review') ||
      (activeQuickFilter.value === 'inactive' && customer.status === 'inactive')

    const statusMatch = !status.value || customer.status === status.value
    const regionMatch = !region.value || customer.region === region.value
    const searchMatch =
      !search ||
      [customer.name, customer.code, customer.email, customer.phone].join(' ').toLowerCase().includes(search)

    return quickFilterMatch && statusMatch && regionMatch && searchMatch
  })
})
</script>

<template>
  <PageHeader
    title="Customer Management"
    description="Manage, filter, and track your global customer database."
    :actions="[
      { label: 'Export', variant: 'secondary', icon: 'download' },
      { id: 'create-customer', label: 'Create Customer', variant: 'primary', icon: 'add' },
    ]"
    @action="(action) => action.id === 'create-customer' && emit('open-customer-form')"
  />

  <section class="toolbar" aria-label="Customer filters">
    <BaseInput
      v-model="query"
      class="toolbar__search"
      icon="search"
      placeholder="Search by name, email or phone..."
      aria-label="Search customers"
    />
    <div class="toolbar__filters">
      <BaseSelect v-model="status" :options="statusOptions" aria-label="Filter by status" />
      <BaseSelect v-model="region" :options="regionOptions" aria-label="Filter by region" />
      <button class="icon-button icon-button--framed" type="button" aria-label="Advanced filters">
        <IconSymbol name="filter_list" />
      </button>
    </div>
  </section>

  <section class="quick-filter" aria-label="Quick filters">
    <button
      v-for="filter in quickFilters"
      :key="filter.value"
      type="button"
      class="quick-filter__item"
      :class="{ 'quick-filter__item--active': activeQuickFilter === filter.value }"
      @click="activeQuickFilter = filter.value"
    >
      {{ filter.label }}
    </button>
  </section>

  <CustomerTable class="desktop-table" :customers="filteredCustomers" />

  <section class="mobile-list" aria-label="Customer records">
    <CustomerMobileCard v-for="customer in filteredCustomers" :key="customer.code" :customer="customer" />
  </section>

  <section class="kpi-grid" aria-label="Customer insights">
    <KpiCard v-for="kpi in kpis" :key="kpi.label" v-bind="kpi" />
  </section>
</template>
