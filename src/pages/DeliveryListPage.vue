<script setup>
import { computed, ref, onMounted } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import PageHeader from '../components/PageHeader.vue'
import { deliveryApi } from '../services/storeApi'

const emit = defineEmits(['open-delivery-planning'])

const deliveries = ref([])
const isLoading = ref(false)
const errorMessage = ref('')
const page = ref(0)
const size = ref(25)
const total = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / size.value)))
const pageNumbers = computed(() => Array.from({ length: totalPages.value }, (_, index) => index + 1))

const columns = [
  { key: 'deliveryCode', label: 'Delivery Code', type: 'strong' },
  { key: 'status', label: 'Status' },
  { key: 'expectedTotalLoadedQty', label: 'Loaded Qty', align: 'right' },
  { key: 'expectedTotalSalesAmount', label: 'Sales Amount', align: 'right' },
  { key: 'expectedTotalCollectionAmount', label: 'Collection Amount', align: 'right' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'center' },
]

const rowActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'delete', icon: 'delete', label: 'Delete' },
]

function normalizeCollection(response) {
  if (Array.isArray(response)) return response
  return response?.content || response?.data || response?.items || []
}

function formatAmount(value) {
  if (value === null || value === undefined || value === '') return '-'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value))
}

async function loadDeliveries() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await deliveryApi.list({ page: page.value, size: size.value, sort: ['deliveryCode,asc'] })
    const content = normalizeCollection(response)
    deliveries.value = content.map((delivery) => ({
      id: delivery.id,
      deliveryCode: delivery.deliveryCode || `Delivery ${delivery.id}`,
      status: delivery.status || '-',
      expectedTotalLoadedQty: delivery.expectedTotalLoadedQty != null ? String(delivery.expectedTotalLoadedQty) : '-',
      expectedTotalSalesAmount: formatAmount(delivery.expectedTotalSalesAmount),
      expectedTotalCollectionAmount: formatAmount(delivery.expectedTotalCollectionAmount),
    }))
    total.value = response?.totalElements ?? deliveries.value.length
  } catch (error) {
    errorMessage.value = error.message
    deliveries.value = []
  } finally {
    isLoading.value = false
  }
}

function openCreate() {
  emit('open-delivery-planning', null)
}

async function handleRowAction({ action, row }) {
  if (action === 'edit') {
    emit('open-delivery-planning', row.id)
    return
  }

  if (action === 'delete') {
    const confirmed = window.confirm(`Delete delivery ${row.deliveryCode}?`)
    if (!confirmed) return

    try {
      await deliveryApi.delete(row.id)
      await loadDeliveries()
    } catch (error) {
      errorMessage.value = error.message
    }
  }
}

function canPrev() {
  return page.value > 0
}

function canNext() {
  return (page.value + 1) * size.value < total.value
}

async function prevPage() {
  if (!canPrev()) return
  page.value -= 1
  await loadDeliveries()
}

async function nextPage() {
  if (!canNext()) return
  page.value += 1
  await loadDeliveries()
}

async function goToPage(pageNumber) {
  const targetPage = pageNumber - 1
  if (targetPage === page.value || targetPage < 0 || targetPage >= totalPages.value) return
  page.value = targetPage
  await loadDeliveries()
}

onMounted(loadDeliveries)
</script>

<template>
  <PageHeader
    title="Deliveries"
    description="View delivery plans and manage delivery records."
    :actions="[{ id: 'create', label: 'Create Delivery', variant: 'primary', icon: 'add' }]"
    @action="(action) => action.id === 'create' && openCreate()"
  />

  <p v-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>
  <p v-if="isLoading" class="feedback-message">Loading deliveries...</p>

  <DataTable
    :columns="columns"
    :rows="deliveries"
    :row-actions="rowActions"
    @row-action="handleRowAction"
    empty-text="No delivery records found."
  />

  <footer class="table-card__footer">
    <p>
      Showing <strong>{{ deliveries.length ? page * size + 1 : 0 }}</strong>
      to <strong>{{ Math.min((page + 1) * size, total) }}</strong>
      of <strong>{{ total }}</strong> deliveries
    </p>
    <div class="pagination">
      <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />

      <button
        v-for="pageNumber in pageNumbers"
        :key="pageNumber"
        type="button"
        class="pagination__page"
        :class="{ 'pagination__page--active': pageNumber - 1 === page }"
        @click="goToPage(pageNumber)"
      >
        {{ pageNumber }}
      </button>

      <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
    </div>
  </footer>
</template>
