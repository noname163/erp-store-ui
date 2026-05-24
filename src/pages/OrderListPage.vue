<script setup>
import { ref, onMounted } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import PageHeader from '../components/PageHeader.vue'
import { orderApi } from '../services/storeApi'

const orders = ref([])
const isLoading = ref(false)
const errorMessage = ref('')
const page = ref(0)
const size = ref(10)
const total = ref(0)

const columns = [
  { key: 'orderCode', label: 'Order', type: 'strong' },
  { key: 'customerId', label: 'Customer', align: 'center' },
  { key: 'orderDate', label: 'Order Date', align: 'center' },
  { key: 'status', label: 'Status', align: 'center' },
  { key: 'totalAmount', label: 'Amount', align: 'right' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'center' },
]

const rowActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'delete', icon: 'delete', label: 'Delete' },
]

const emit = defineEmits(['open-order-form'])

function formatCurrency(value) {
  const numberValue = Number(String(value).replace(/[^0-9.-]+/g, ''))
  if (Number.isNaN(numberValue)) return value || '-'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(numberValue)
}

function canPrev() {
  return page.value > 0
}

function canNext() {
  return (page.value + 1) * size.value < total.value
}

function prevPage() {
  if (!canPrev()) return
  page.value -= 1
  loadOrders()
}

function nextPage() {
  if (!canNext()) return
  page.value += 1
  loadOrders()
}

async function loadOrders() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await orderApi.list({ page: page.value, size: size.value, sort: ['orderDate,desc'] })
    orders.value = (response?.content || []).map((order) => ({
      id: order.id,
      orderCode: order.orderCode || `Order ${order.id}`,
      customerId: String(order.customerId || '-'),
      orderDate: order.orderDate || '-',
      status: order.status || '-',
      totalAmount: formatCurrency(order.totalAmount),
    }))
    total.value = response?.totalElements ?? orders.value.length
  } catch (error) {
    errorMessage.value = error.message || 'Unable to load orders.'
    orders.value = []
    total.value = 0
  } finally {
    isLoading.value = false
  }
}

function handleRowAction({ action, row }) {
  if (action === 'edit') {
    emit('open-order-form', row.id)
  }

  if (action === 'delete') {
    orderApi.delete(row.id)
      .then(() => loadOrders())
      .catch((error) => {
        errorMessage.value = error.message || 'Unable to delete order.'
      })
  }
}

function handleCreate() {
  emit('open-order-form', null)
}

onMounted(loadOrders)
</script>

<template>
  <PageHeader
    title="Orders"
    description="Review customer orders, manage status, and create new purchase orders."
    :actions="[
      { id: 'create', label: 'Create Order', variant: 'primary', icon: 'add' },
    ]"
    @action="(action) => action.id === 'create' && handleCreate()"
  />

  <p v-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>

  <DataTable
    :columns="columns"
    :rows="orders"
    :row-actions="rowActions"
    @row-action="handleRowAction"
    :empty-text="isLoading ? 'Loading orders...' : 'No orders available.'"
  />

  <footer class="table-card__footer pagination-footer">
    <p>Showing <strong>{{ orders.length ? page * size + 1 : 0 }}</strong> to <strong>{{ Math.min((page + 1) * size, total) }}</strong> of <strong>{{ total }}</strong></p>
    <div class="pagination">
      <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
      <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
      <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
    </div>
  </footer>
</template>
