<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import { selectOptions } from '../data/system'
import { customerApi, orderApi, productApi } from '../services/storeApi'

const props = defineProps({
  orderId: {
    type: [String, Number],
    default: null,
  },
})

const emit = defineEmits(['close-order-form'])

const tableColumns = [
  { key: 'productName', label: 'Product', type: 'strong' },
  { key: 'orderedQuantity', label: 'Quantity', align: 'right' },
  { key: 'unitPrice', label: 'Unit Price', align: 'right' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'center' },
]

const rowActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'remove', icon: 'delete', label: 'Remove' },
]

const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const customerOptions = ref([{ value: '', label: 'Select Customer...' }])
const addressOptions = ref([{ value: '', label: 'Select Address...' }])
const productOptions = ref([{ value: '', label: 'Select Product...' }])
const productMap = ref({})
const orderForm = ref({
  customerId: '',
  deliveryAddressId: '',
  orderDate: new Date().toISOString().slice(0, 10),
  expectedDeliveryDate: '',
  orderCode: '',
  status: 'DRAFT',
  paymentTerms: '',
  note: '',
})

const itemForm = ref({
  id: '',
  productId: '',
  orderedQuantity: '1',
})

const orderItemsList = ref([])

function parsePrice(value) {
  if (typeof value === 'number') return value
  if (!value) return 0
  const numeric = String(value).replace(/[^0-9.-]+/g, '')
  return Number(numeric) || 0
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)
}

function toNumber(value) {
  return Number(value)
}

const orderItems = computed(() => {
  return orderItemsList.value.map((item) => {
    const product = productMap.value[item.productId] || {}
    const unitPrice = parsePrice(product.unitPrice ?? product.basePrice ?? 0)
    const quantity = Number(item.orderedQuantity || 0)
    return {
      ...item,
      productName: product.productName || product.label || `Product ${item.productId}`,
      orderedQuantity: String(item.orderedQuantity),
      unitPrice: formatCurrency(unitPrice),
      total: formatCurrency(unitPrice * quantity),
    }
  })
})

const lineItems = computed(() => orderItemsList.value.length)
const units = computed(() => orderItemsList.value.reduce((sum, item) => sum + Number(item.orderedQuantity || 0), 0))
const orderAmount = computed(() => {
  return formatCurrency(
    orderItemsList.value.reduce((sum, item) => {
      const product = productMap.value[item.productId] || {}
      return sum + Number(item.orderedQuantity || 0) * parsePrice(product.unitPrice ?? product.basePrice ?? 0)
    }, 0)
  )
})

function resetItemForm() {
  itemForm.value = {
    id: '',
    productId: '',
    orderedQuantity: '1',
  }
}

function addOrUpdateItem() {
  if (!itemForm.value.productId) return

  const newItem = {
    id: itemForm.value.id || `item-${Date.now()}`,
    productId: itemForm.value.productId,
    orderedQuantity: itemForm.value.orderedQuantity || '1',
  }

  const existingIndex = orderItemsList.value.findIndex((item) => item.id === newItem.id)

  if (existingIndex >= 0) {
    orderItemsList.value.splice(existingIndex, 1, newItem)
  } else {
    orderItemsList.value.push(newItem)
  }

  resetItemForm()
}

function handleRowAction({ action, row }) {
  if (action === 'edit') {
    itemForm.value = {
      id: row.id,
      productId: row.productId,
      orderedQuantity: String(row.orderedQuantity),
    }
  }

  if (action === 'remove') {
    orderItemsList.value = orderItemsList.value.filter((item) => item.id !== row.id)
    if (itemForm.value.id === row.id) {
      resetItemForm()
    }
  }
}

async function loadCustomers() {
  const response = await customerApi.list({ page: 0, size: 100, sort: ['customerName,asc'] })
  customerOptions.value = [
    { value: '', label: 'Select Customer...' },
    ...(response?.content || []).map((customer) => ({
      value: String(customer.id),
      label: `${customer.customerName} (${customer.customerCode})`,
    })),
  ]
}

async function loadProducts() {
  const response = await productApi.list({ page: 0, size: 100, sort: ['productName,asc'] })
  productOptions.value = [
    { value: '', label: 'Select Product...' },
    ...(response?.content || []).map((product) => {
      productMap.value[String(product.id)] = product
      return {
        value: String(product.id),
        label: `${product.productName} (${product.productCode})`,
      }
    }),
  ]
}

async function loadAddresses(customerId) {
  addressOptions.value = [{ value: '', label: 'Select Address...' }]
  orderForm.value.deliveryAddressId = ''

  if (!customerId) return

  const addresses = await customerApi.listAddresses(customerId)
  addressOptions.value = [
    { value: '', label: 'Select Address...' },
    ...addresses.map((address) => ({
      value: String(address.id),
      label: `${address.defaultDelivery ? 'Default - ' : ''}${address.fullAddress}`,
    })),
  ]
}

async function loadOrder(orderId) {
  const response = await orderApi.get(orderId)

  orderForm.value.customerId = String(response.customerId ?? '')

  // populate addresses for the customer first so select options exist
  await loadAddresses(response.customerId)

  // ensure the API-provided deliveryAddress is present in the options
  if (response.deliveryAddress) {
    const addrVal = String(response.deliveryAddress.id)
    const exists = addressOptions.value.some((o) => o.value === addrVal)
    if (!exists) {
      addressOptions.value = [
        { value: '', label: 'Select Address...' },
        {
          value: addrVal,
          label: `${response.deliveryAddress.defaultDelivery ? 'Default - ' : ''}${response.deliveryAddress.fullAddress}`,
        },
        ...addressOptions.value.filter((o) => o.value !== ''),
      ]
    }
  }

  orderForm.value.deliveryAddressId = String(response.deliveryAddressId ?? '')

  console.log('Loaded order:', response)
  orderForm.value.orderDate = response.orderDate || new Date().toISOString().slice(0, 10)
  orderForm.value.expectedDeliveryDate = response.expectedDeliveryDate || ''
  orderForm.value.orderCode = response.orderCode || ''
  orderForm.value.status = response.status || 'DRAFT'
  orderForm.value.note = response.note || ''
  orderItemsList.value = (response.items || []).map((item) => ({
    id: item.id != null ? String(item.id) : `item-${Date.now()}-${item.productId}`,
    productId: String(item.productId),
    orderedQuantity: String(item.orderedQuantity || '1'),
    appliedUnitPrice: item.appliedUnitPrice,
    pricingSource: item.pricingSource || '',
    pricingRuleId: item.pricingRuleId != null ? String(item.pricingRuleId) : '',
    lineAmount: item.lineAmount,
    unitMaterialCost: item.unitMaterialCost,
    lineMaterialCost: item.lineMaterialCost,
    lineProfit: item.lineProfit,
  }))
}

function resetForm() {
  orderForm.value = {
    customerId: '',
    deliveryAddressId: '',
    orderDate: new Date().toISOString().slice(0, 10),
    expectedDeliveryDate: '',
    orderCode: '',
    status: 'DRAFT',
    paymentTerms: '',
    note: '',
  }
  resetItemForm()
  orderItemsList.value = []
}

async function submitOrder() {
  isSaving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const payload = {
      orderCode: orderForm.value.orderCode.trim() || undefined,
      customerId: toNumber(orderForm.value.customerId),
      deliveryAddressId: toNumber(orderForm.value.deliveryAddressId),
      orderDate: orderForm.value.orderDate,
      expectedDeliveryDate: orderForm.value.expectedDeliveryDate || undefined,
      status: orderForm.value.status || undefined,
      note: orderForm.value.note.trim() || undefined,
      items: orderItemsList.value.map((item) => ({
        productId: toNumber(item.productId),
        orderedQuantity: toNumber(item.orderedQuantity),
      })),
    }

    if (props.orderId) {
      await orderApi.update(props.orderId, payload)
      successMessage.value = 'Order updated.'
    } else {
      await orderApi.create(payload)
      successMessage.value = 'Order created.'
      resetForm()
    }
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSaving.value = false
  }
}

watch(() => orderForm.value.customerId, loadAddresses)
watch(
  () => props.orderId,
  async (newOrderId) => {
    if (!newOrderId) {
      resetForm()
      return
    }

    try {
      await loadOrder(newOrderId)
    } catch (error) {
      errorMessage.value = error.message
    }
  },
  { immediate: true },
)

onMounted(async () => {
  try {
    await Promise.all([loadCustomers(), loadProducts()])
  } catch (error) {
    errorMessage.value = error.message
  }
})
</script>

<template>
  <PageHeader
    :title="props.orderId ? 'Edit Order' : 'Create New Order'"
    :description="props.orderId ? `Update order ${props.orderId} and manage order details.` : 'Build a customer order with line items, pricing, and fulfillment notes.'"
    :actions="[
      { id: 'cancel', label: 'Cancel', variant: 'secondary', icon: 'arrow_back' },
      { id: 'submit', label: isSaving ? 'Submitting...' : 'Submit Order', variant: 'primary', icon: 'check' },
    ]"
    @action="(action) => {
      if (action.id === 'cancel') emit('close-order-form')
      if (action.id === 'submit') submitOrder()
    }"
  />

  <p v-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>
  <p v-else-if="successMessage" class="feedback-message feedback-message--success">{{ successMessage }}</p>

  <section class="form-layout form-layout--wide">
    <div class="stack">
      <article class="panel">
        <div class="panel__header">
          <h2>Order Details</h2>
        </div>
        <div class="form-grid">
          <FormField v-model="orderForm.customerId" label="Customer" type="select" :options="customerOptions" />
          <FormField v-model="orderForm.deliveryAddressId" label="Delivery Address" type="select" :options="addressOptions" />
          <FormField v-model="orderForm.orderDate" label="Order Date" type="date" />
          <FormField v-model="orderForm.expectedDeliveryDate" label="Expected Delivery" type="date" />
          <FormField v-model="orderForm.orderCode" label="Reference Number" placeholder="PO-94821" />
          <FormField v-model="orderForm.paymentTerms" label="Payment Terms" type="select" :options="selectOptions.paymentTerms" />
        </div>
      </article>

      <article class="panel">
        <div class="panel__header">
          <h2>Order Items</h2>
          <BaseButton variant="secondary" icon="add" @click="addOrUpdateItem">
            {{ itemForm.id ? 'Save Item' : 'Add Item' }}
          </BaseButton>
        </div>
        <div class="form-grid">
          <FormField v-model="itemForm.productId" label="Product" type="select" :options="productOptions" />
          <FormField v-model="itemForm.orderedQuantity" label="Quantity" type="number" placeholder="1" />
        </div>
        <DataTable :columns="tableColumns" :rows="orderItems" :row-actions="rowActions" @row-action="handleRowAction" />
      </article>

      <article class="panel">
        <FormField v-model="orderForm.note" label="Internal Notes" type="textarea" placeholder="Add private notes for fulfillment team..." />
      </article>
    </div>

    <aside class="summary-card">
      <h2>Order Summary</h2>
      <dl>
        <div><dt>Customer ID</dt><dd>{{ orderForm.customerId || '-' }}</dd></div>
        <div><dt>Address ID</dt><dd>{{ orderForm.deliveryAddressId || '-' }}</dd></div>
        <div><dt>Line Items</dt><dd>{{ lineItems }}</dd></div>
        <div><dt>Units</dt><dd>{{ units }}</dd></div>
        <div class="summary-card__total"><dt>Total Amount</dt><dd>{{ orderAmount }}</dd></div>
      </dl>
      <BaseButton variant="primary" icon="receipt_long" full-width @click="submitOrder">Review Order</BaseButton>
    </aside>
  </section>
</template>
