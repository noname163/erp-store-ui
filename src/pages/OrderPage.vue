<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import { selectOptions } from '../data/system'
import { customerApi, orderApi, productApi } from '../services/storeApi'

const columns = [
  { key: 'productId', label: 'Product ID', type: 'strong' },
  { key: 'orderedQuantity', label: 'Quantity', align: 'right' },
]

const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const customerOptions = ref([{ value: '', label: 'Select Customer...' }])
const addressOptions = ref([{ value: '', label: 'Select Address...' }])
const productOptions = ref([{ value: '', label: 'Select Product...' }])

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
  productId: '',
  orderedQuantity: '1',
})

const orderItems = computed(() => {
  if (!itemForm.value.productId) return []

  return [
    {
      id: `product-${itemForm.value.productId}`,
      productId: itemForm.value.productId,
      orderedQuantity: itemForm.value.orderedQuantity,
    },
  ]
})

const subtotal = computed(() => Number(itemForm.value.orderedQuantity || 0))

function toNumber(value) {
  return Number(value)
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
    ...(response?.content || []).map((product) => ({
      value: String(product.id),
      label: `${product.productName} (${product.productCode})`,
    })),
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

async function submitOrder() {
  isSaving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await orderApi.create({
      orderCode: orderForm.value.orderCode.trim() || undefined,
      customerId: toNumber(orderForm.value.customerId),
      deliveryAddressId: toNumber(orderForm.value.deliveryAddressId),
      orderDate: orderForm.value.orderDate,
      expectedDeliveryDate: orderForm.value.expectedDeliveryDate || undefined,
      status: orderForm.value.status || undefined,
      note: orderForm.value.note.trim() || undefined,
      items: [
        {
          productId: toNumber(itemForm.value.productId),
          orderedQuantity: toNumber(itemForm.value.orderedQuantity),
        },
      ],
    })
    successMessage.value = 'Order submitted.'
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSaving.value = false
  }
}

watch(() => orderForm.value.customerId, loadAddresses)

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
    title="Create New Order"
    description="Build a customer order with line items, pricing, and fulfillment notes."
    :actions="[
      { label: 'Save Draft', variant: 'secondary', icon: 'draft' },
      { id: 'submit', label: isSaving ? 'Submitting...' : 'Submit Order', variant: 'primary', icon: 'check' },
    ]"
    @action="(action) => action.id === 'submit' && submitOrder()"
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
          <BaseButton variant="secondary" icon="add">Add Item</BaseButton>
        </div>
        <div class="form-grid">
          <FormField v-model="itemForm.productId" label="Product" type="select" :options="productOptions" />
          <FormField v-model="itemForm.orderedQuantity" label="Quantity" type="number" placeholder="1" />
        </div>
        <DataTable :columns="columns" :rows="orderItems" />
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
        <div><dt>Line Items</dt><dd>{{ orderItems.length }}</dd></div>
        <div class="summary-card__total"><dt>Units</dt><dd>{{ subtotal }}</dd></div>
      </dl>
      <BaseButton variant="primary" icon="receipt_long" full-width @click="submitOrder">Review Order</BaseButton>
    </aside>
  </section>
</template>
