<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseInput from '../components/BaseInput.vue'
import BaseSelect from '../components/BaseSelect.vue'
import CustomerMobileCard from '../components/CustomerMobileCard.vue'
import CustomerTable from '../components/CustomerTable.vue'
import IconSymbol from '../components/IconSymbol.vue'
import KpiCard from '../components/KpiCard.vue'
import PageHeader from '../components/PageHeader.vue'
import { kpis, quickFilters, regionOptions, statusOptions } from '../data/customers'
import { customerApi } from '../services/storeApi'

const emit = defineEmits(['open-customer-form'])

const query = ref('')
const status = ref('')
const region = ref('')
const activeQuickFilter = ref('all')
const customers = ref([])
const totalCustomers = ref(0)
const isLoading = ref(false)
const errorMessage = ref('')

let searchTimer

// Pagination
const page = ref(0)
const size = ref(25)
function canPrev() { return page.value > 0 }
function canNext() { return (page.value + 1) * size.value < totalCustomers.value }
function prevPage() { if (!canPrev()) return; page.value -= 1; loadCustomers() }
function nextPage() { if (!canNext()) return; page.value += 1; loadCustomers() }

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'CU'
  )
}

function normalizeStatus(statusValue = 'active') {
  const normalized = statusValue.toLowerCase()
  return normalized === 'review' || normalized === 'inactive' ? normalized : 'active'
}

function mapCustomer(customer, index) {
  return {
    id: customer.id,
    code: customer.customerCode,
    name: customer.customerName,
    email: customer.email || 'No email',
    phone: customer.phone || 'No phone',
    status: normalizeStatus(customer.status),
    createdAt: customer.paymentTerms || 'Stored customer',
    region: '',
    initials: getInitials(customer.customerName),
    volume: customer.debtLimit ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(customer.debtLimit) : '$0.00',
    volumeValue: Number(customer.debtLimit || 0),
    avatarClass: ['avatar--blue', 'avatar--slate', 'avatar--amber', 'avatar--teal'][index % 4],
  }
}

async function loadCustomers() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await customerApi.list({
      keyword: query.value.trim(),
      status: status.value,
      page: page.value,
      size: size.value,
      sort: ['customerName,asc'],
    })

    const records = response?.content || []
    customers.value = records.map(mapCustomer)
    totalCustomers.value = response?.totalElements ?? records.length
  } catch (error) {
    errorMessage.value = error.message
    customers.value = []
    totalCustomers.value = 0
  } finally {
    isLoading.value = false
  }
}

const filteredCustomers = computed(() => {
  const search = query.value.trim().toLowerCase()

  return customers.value.filter((customer) => {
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

watch([query, status], () => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(loadCustomers, 300)
})

onMounted(loadCustomers)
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

  <p v-if="isLoading" class="feedback-message">Loading customers...</p>
  <p v-else-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>

  <CustomerTable
    class="desktop-table"
    :customers="filteredCustomers"
    :total="totalCustomers"
    @edit-customer="(id) => emit('open-customer-form', id)"
    @view-customer="(id) => emit('open-customer-form', id)"
  />

  <footer class="table-card__footer pagination-footer">
    <p>Showing <strong>{{ filteredCustomers.length ? page*size + 1 : 0 }}</strong> to <strong>{{ Math.min((page+1)*size, totalCustomers) }}</strong> of <strong>{{ totalCustomers }}</strong></p>
    <div class="pagination">
      <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
      <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
      <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
    </div>
  </footer>

  <section class="mobile-list" aria-label="Customer records">
    <CustomerMobileCard v-for="customer in filteredCustomers" :key="customer.id" :customer="customer" @edit="(id) => emit('open-customer-form', id)" @view="(id) => emit('open-customer-form', id)" />
  </section>

  <section class="kpi-grid" aria-label="Customer insights">
    <KpiCard v-for="kpi in kpis" :key="kpi.label" v-bind="kpi" />
  </section>
</template>
