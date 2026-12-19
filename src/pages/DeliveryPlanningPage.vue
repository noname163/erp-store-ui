<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import { breadRequest } from '../services/breadApi'
import { customerApi, deliveryApi, deliveryAreaApi, productApi, vehicleApi } from '../services/storeApi'

const props = defineProps({
  deliveryId: {
    type: [String, Number],
    default: null,
  },
})

const emit = defineEmits(['close-delivery-planning', 'open-bread-trip'])

const loadColumns = [
  { key: 'product', label: 'Product', type: 'strong' },
  { key: 'plannedQty', label: 'Planned Qty', align: 'right' },
  { key: 'actualLoaded', label: 'Actual Loaded', align: 'right' },
  { key: 'actions', label: 'Action', type: 'actions', align: 'center' },
]

const allocationColumns = [
  { key: 'customer', label: 'Customer', type: 'strong' },
  { key: 'product', label: 'Product' },
  { key: 'allocatedQuantity', label: 'Qty', align: 'right' },
  { key: 'expectedUnitPrice', label: 'Exp. Price', align: 'right' },
  { key: 'expectedCollectionAmount', label: 'Exp. Amount', align: 'right' },
  { key: 'actions', label: 'Action', type: 'actions', align: 'center' },
]

const isSaving = ref(false)
const errorMessage = ref('')
const linkedTrip = ref(null)
const successMessage = ref('')
const customerOptions = ref([{ value: '', label: 'Select Customer...' }])
const productOptions = ref([{ value: '', label: 'Select Product...' }])
const vehicleOptions = ref([{ value: '', label: 'Select Vehicle...' }])
const deliveryAreaOptions = ref([{ value: '', label: 'Select Delivery Area...' }])
const productsById = ref({})

const deliveryForm = ref({
  deliveryCode: '',
  deliveryDate: new Date().toISOString().slice(0, 10),
  areaId: '',
  vehicleId: '',
  driverCode: '',
  supportStaffCode: '',
  status: 'PLANNED',
  routeName: '',
  destinationNote: '',
  note: '',
})

const loadPlanForm = ref({
  productId: '',
  plannedLoadQuantity: '1',
    actualLoadedQuantity: '',
  note: '',
})

const allocationForm = ref({
  customerId: '',
  orderId: '',
  orderItemId: '',
  productId: '',
  allocatedQuantity: '1',
  expectedUnitPrice: '0',
  pricingSource: '',
  pricingRuleId: '',
  expectedCollectionAmount: '',
  note: '',
})

const loadPlans = ref([])
const allocations = ref([])
const isLoadingDelivery = ref(false)
const isEditMode = computed(() => props.deliveryId !== null && props.deliveryId !== '')

const plannedUnits = computed(() =>
  loadPlans.value.reduce((total, item) => total + Number(item.plannedLoadQuantity || 0), 0),
)
const expectedRevenue = computed(() => {
  const amount = allocations.value.reduce((total, allocation) => total + Number(allocation.expectedCollectionAmount || 0), 0)

  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount || 0))
})

function toOptionalNumber(value) {
  return value === '' || value === null || value === undefined ? undefined : Number(value)
}

function normalizeCollection(response) {
  if (Array.isArray(response)) return response
  return response?.content || response?.data || response?.items || []
}

function getProductName(product) {
  return product.productName || product.name || product.productCode || product.code || `Product ${product.id}`
}

function getCustomerName(customer) {
  return customer.customerName || customer.name || customer.customerCode || customer.code || `Customer ${customer.id}`
}

function getVehicleName(vehicle) {
  return vehicle.vehicleName || vehicle.plateNumber || vehicle.vehicleCode || `Vehicle ${vehicle.id}`
}

function resetDeliveryForm() {
  deliveryForm.value = {
    deliveryCode: '',
    deliveryDate: new Date().toISOString().slice(0, 10),
    areaId: '',
    vehicleId: '',
    driverCode: '',
    supportStaffCode: '',
    status: 'PLANNED',
    routeName: '',
    destinationNote: '',
    note: '',
  }
  loadPlans.value = []
  allocations.value = []
}

async function loadDelivery(id) {
  if (!id) {
    resetDeliveryForm()
    return
  }

  isLoadingDelivery.value = true
  errorMessage.value = ''

  try {
    const delivery = await deliveryApi.get(id)

    deliveryForm.value.deliveryCode = delivery.deliveryCode || ''
    deliveryForm.value.deliveryDate = delivery.deliveryDate ? String(delivery.deliveryDate).slice(0, 10) : new Date().toISOString().slice(0, 10)
    deliveryForm.value.areaId = delivery.areaId != null ? String(delivery.areaId) : ''
    deliveryForm.value.vehicleId = delivery.vehicleId != null ? String(delivery.vehicleId) : ''
    deliveryForm.value.driverCode = delivery.driverCode || ''
    deliveryForm.value.supportStaffCode = delivery.supportStaffCode || ''
    deliveryForm.value.status = delivery.status || 'PLANNED'
    deliveryForm.value.routeName = delivery.routeName || ''
    deliveryForm.value.destinationNote = delivery.destinationNote || ''
    deliveryForm.value.note = delivery.note || ''

    loadPlans.value = normalizeCollection(delivery.loadPlans || []).map((item, index) => ({
      id: item.id || `load-${index}-${item.productId}`,
      productId: String(item.productId),
      product: getProductName(item),
      plannedLoadQuantity: String(item.plannedLoadQuantity || ''),
      plannedQty: String(item.plannedLoadQuantity || ''),
      actualLoaded: item.actualLoadedQuantity ?? '—',
      actualLoadedQuantity: item.actualLoadedQuantity,
      note: item.note || '',
    }))

    allocations.value = normalizeCollection(delivery.allocations || []).map((item, index) => ({
      id: item.id || `allocation-${index}-${item.customerId}-${item.productId}`,
      customerId: String(item.customerId),
      customer: getOptionLabel(customerOptions.value, item.customerId) || String(item.customerId),
      orderId: item.orderId != null ? String(item.orderId) : '',
      orderItemId: item.orderItemId != null ? String(item.orderItemId) : '',
      productId: String(item.productId),
      product: getOptionLabel(productOptions.value, item.productId) || getProductName(item),
      allocatedQuantity: String(item.allocatedQuantity || ''),
      expectedUnitPrice: String(item.expectedUnitPrice || ''),
      pricingSource: item.pricingSource || '',
      pricingRuleId: item.pricingRuleId != null ? String(item.pricingRuleId) : '',
      expectedCollectionAmount: String(item.expectedCollectionAmount || ''),
      note: item.note || '',
    }))
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isLoadingDelivery.value = false
  }
}

function isCreateMode() {
  return !isEditMode.value
}

function getOptionLabel(options, value) {
  return options.find((option) => option.value === String(value))?.label || value
}

function getProductPrice(productId) {
  const product = productsById.value[productId]
  return parseMoney(product?.basePrice ?? product?.unitPrice ?? product?.price ?? product?.sellingPrice)
}

async function loadCustomers() {
  const response = await customerApi.list({ page: 0, size: 100, sort: ['customerName,asc'] })
  customerOptions.value = [
    { value: '', label: 'Select Customer...' },
    ...normalizeCollection(response).map((customer) => ({
      value: String(customer.id),
      label: `${getCustomerName(customer)}${customer.customerCode ? ` (${customer.customerCode})` : ''}`,
    })),
  ]
}

async function loadProducts() {
  const response = await productApi.list({ page: 0, size: 100, sort: ['productName,asc'] })
  const products = normalizeCollection(response)

  productsById.value = products.reduce((index, product) => {
    index[String(product.id)] = product
    return index
  }, {})

  productOptions.value = [
    { value: '', label: 'Select Product...' },
    ...products.map((product) => ({
      value: String(product.id),
      label: `${getProductName(product)}${product.productCode || product.code ? ` (${product.productCode || product.code})` : ''}`,
    })),
  ]
}

async function loadVehicles() {
  const response = await vehicleApi.list({ page: 0, size: 100, sort: ['vehicleName,asc'] })
  vehicleOptions.value = [
    { value: '', label: 'Select Vehicle...' },
    ...normalizeCollection(response).map((vehicle) => ({
      value: String(vehicle.id),
      label: `${getVehicleName(vehicle)}${vehicle.plateNumber ? ` (${vehicle.plateNumber})` : ''}`,
    })),
  ]
}

async function loadDeliveryAreas() {
  const response = await deliveryAreaApi.list({ page: 0, size: 100, sort: ['areaName,asc'] })
  deliveryAreaOptions.value = [
    { value: '', label: 'Select Delivery Area...' },
    ...normalizeCollection(response).map((area) => ({
      value: String(area.id),
      label: `${area.areaName || 'Unnamed Area'}${area.areaCode ? ` (${area.areaCode})` : ''}`,
    })),
  ]
}

function resetLoadPlanForm() {
  loadPlanForm.value = {
    productId: '',
    plannedLoadQuantity: '1',
    actualLoadedQuantity: '',
    note: '',
  }
}

function resetAllocationForm() {
  allocationForm.value = {
    customerId: '',
    orderId: '',
    orderItemId: '',
    productId: '',
    allocatedQuantity: '1',
    expectedUnitPrice: '0',
    pricingSource: '',
    pricingRuleId: '',
    expectedCollectionAmount: '',
    note: '',
  }
}

function addProductLoad() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!loadPlanForm.value.productId) {
    errorMessage.value = 'Select a product before adding it to the load plan.'
    return
  }

  loadPlans.value.push({
    id: `load-${Date.now()}-${loadPlanForm.value.productId}`,
    productId: loadPlanForm.value.productId,
    product: getOptionLabel(productOptions.value, loadPlanForm.value.productId),
    plannedLoadQuantity: loadPlanForm.value.plannedLoadQuantity,
    plannedQty: loadPlanForm.value.plannedLoadQuantity,
    actualLoaded: loadPlanForm.value.actualLoadedQuantity || '—',
    actualLoadedQuantity: loadPlanForm.value.actualLoadedQuantity,
    note: loadPlanForm.value.note,
  })
  resetLoadPlanForm()
}

function addAllocation() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!allocationForm.value.customerId || !allocationForm.value.productId) {
    errorMessage.value = 'Select a customer and product before adding an allocation.'
    return
  }

  const expectedCollectionAmount =
    allocationForm.value.expectedCollectionAmount ||
    Number(allocationForm.value.allocatedQuantity || 0) * Number(allocationForm.value.expectedUnitPrice || 0)

  allocations.value.push({
    id: `allocation-${Date.now()}-${allocationForm.value.customerId}-${allocationForm.value.productId}`,
    customerId: allocationForm.value.customerId,
    customer: getOptionLabel(customerOptions.value, allocationForm.value.customerId),
    orderId: allocationForm.value.orderId,
    orderItemId: allocationForm.value.orderItemId,
    productId: allocationForm.value.productId,
    product: getOptionLabel(productOptions.value, allocationForm.value.productId),
    allocatedQuantity: allocationForm.value.allocatedQuantity,
    expectedUnitPrice: allocationForm.value.expectedUnitPrice,
    pricingSource: allocationForm.value.pricingSource,
    pricingRuleId: allocationForm.value.pricingRuleId,
    expectedCollectionAmount,
    note: allocationForm.value.note,
  })
  resetAllocationForm()
}

function removeLoadPlan(row) {
  loadPlans.value = loadPlans.value.filter((item) => item.id !== row.id)
}

function removeAllocation(row) {
  allocations.value = allocations.value.filter((item) => item.id !== row.id)
}

async function submitDelivery() {
  linkedTrip.value = null
  isSaving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const payload = {
      deliveryCode: deliveryForm.value.deliveryCode.trim(),
      deliveryDate: deliveryForm.value.deliveryDate,
      areaId: toOptionalNumber(deliveryForm.value.areaId),
      vehicleId: Number(deliveryForm.value.vehicleId),
      driverCode: deliveryForm.value.driverCode,
      supportStaffCode: deliveryForm.value.supportStaffCode || undefined,
      status: deliveryForm.value.status || undefined,
      routeName: deliveryForm.value.routeName || undefined,
      destinationNote: deliveryForm.value.destinationNote || undefined,
      note: deliveryForm.value.note || undefined,
      loadPlans: loadPlans.value.map((item) => ({
        productId: Number(item.productId),
        plannedLoadQuantity: Number(item.plannedLoadQuantity),
        actualLoadedQuantity: toOptionalNumber(item.actualLoadedQuantity),
        note: item.note || undefined,
      })),
      allocations: allocations.value.map((allocation) => ({
        customerId: Number(allocation.customerId),
        orderId: toOptionalNumber(allocation.orderId),
        orderItemId: toOptionalNumber(allocation.orderItemId),
        productId: Number(allocation.productId),
        allocatedQuantity: Number(allocation.allocatedQuantity),
        expectedUnitPrice: Number(allocation.expectedUnitPrice),
        pricingSource: allocation.pricingSource || undefined,
        pricingRuleId: toOptionalNumber(allocation.pricingRuleId),
        expectedCollectionAmount: toOptionalNumber(allocation.expectedCollectionAmount),
        note: allocation.note || undefined,
      })),
    }

    if (isEditMode.value) {
      await deliveryApi.update(props.deliveryId, payload)
      successMessage.value = 'Delivery updated successfully.'
    } else {
      await deliveryApi.create(payload)
      successMessage.value = 'Delivery plan dispatched.'
    }
  } catch (error) {
    errorMessage.value = error.message
    const replacementConflict = error.message === 'Conflict' || error.message === 'Trip is linked to bread stops'
    if (isEditMode.value && error.status === 409 && replacementConflict) {
      // Spring omits the guard reason in its standard 409 response. Confirm the link
      // via the scoped read before offering navigation to this persisted trip.
      try {
        const stops = await breadRequest('?tripId=' + encodeURIComponent(props.deliveryId))
        if (Array.isArray(stops) && stops.length) linkedTrip.value = props.deliveryId
      } catch {
        // Keep the original save error if the scoped read is unavailable or denied.
      }
    }
  } finally {
    isSaving.value = false
  }
}

watch(
  () => allocationForm.value.productId,
  (productId) => {
    if (!productId) return
    const price = getProductPrice(productId)
    if (price) allocationForm.value.expectedUnitPrice = String(price)
  },
)

watch(
  () => props.deliveryId,
  async (id) => {
    if (id) {
      await loadDelivery(id)
    } else {
      resetDeliveryForm()
    }
  },
  { immediate: true },
)

onMounted(async () => {
  try {
    await Promise.all([loadCustomers(), loadProducts(), loadVehicles(), loadDeliveryAreas()])
    if (props.deliveryId) {
      await loadDelivery(props.deliveryId)
    }
  } catch (error) {
    errorMessage.value = error.message
  }
})
</script>

<template>
  <PageHeader
    :title="isEditMode ? 'Edit Delivery Plan' : 'Manual Delivery Planning'"
    description="Plan vehicle loads and customer allocations for delivery execution."
    :actions="[
      { id: 'cancel', label: 'Cancel', variant: 'ghost', icon: 'close' },
      { id: 'save', label: 'Save Plan', variant: 'secondary', icon: 'save' },
      { id: 'dispatch', label: isSaving ? 'Dispatching...' : 'Dispatch', variant: 'primary', icon: 'local_shipping' },
    ]"
    @action="(action) => {
      if (action.id === 'cancel') emit('close-delivery-planning')
      if (action.id === 'dispatch' || action.id === 'save') submitDelivery()
    }"
  />

  <button v-if="linkedTrip" type="button" @click="emit('open-bread-trip', linkedTrip)">
    Open this trip in Bread stops
  </button>
  <p v-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>
  <p v-else-if="successMessage" class="feedback-message feedback-message--success">{{ successMessage }}</p>

  <section class="form-layout form-layout--wide">
    <div class="stack">
      <article class="panel">
        <div class="form-grid">
          <FormField v-model="deliveryForm.deliveryCode" label="Delivery Code" placeholder="DLV-2026-001" />
          <FormField v-model="deliveryForm.deliveryDate" label="Delivery Date" type="date" />
          <FormField v-model="deliveryForm.vehicleId" label="Vehicle" type="select" :options="vehicleOptions" />
          <FormField v-model="deliveryForm.driverCode" label="Driver Code" placeholder="DRV-001" />
          <FormField v-model="deliveryForm.areaId" label="Delivery Area" type="select" :options="deliveryAreaOptions" />
          <FormField v-model="deliveryForm.routeName" label="Route Name" placeholder="Northwest District" />
        </div>
      </article>

      <article class="panel">
        <div class="panel__header">
          <h2>Product Load Plan</h2>
          <BaseButton variant="secondary" icon="add" @click="addProductLoad">Add Product</BaseButton>
        </div>
        <div class="form-grid">
          <FormField v-model="loadPlanForm.productId" label="Product" type="select" :options="productOptions" />
          <FormField v-model="loadPlanForm.plannedLoadQuantity" label="Planned Quantity" type="number" placeholder="120" />
          <FormField v-model="loadPlanForm.actualLoadedQuantity" label="Actual loaded quantity" type="number" />
        </div>
        <DataTable
          :columns="loadColumns"
          :rows="loadPlans"
          :row-actions="[{ name: 'remove', icon: 'delete', label: 'Remove' }]"
          @row-action="({ row }) => removeLoadPlan(row)"
        />
      </article>

      <article class="panel">
        <div class="panel__header">
          <h2>Customer Allocation</h2>
          <BaseButton variant="secondary" icon="add" @click="addAllocation">Add Location</BaseButton>
        </div>
        <div class="form-grid">
          <FormField v-model="allocationForm.customerId" label="Customer" type="select" :options="customerOptions" />
          <FormField v-model="allocationForm.productId" label="Product" type="select" :options="productOptions" />
          <FormField v-model="allocationForm.allocatedQuantity" label="Allocated Quantity" type="number" placeholder="24" />
          <FormField v-model="allocationForm.expectedUnitPrice" label="Expected Unit Price" type="number" placeholder="249.99" />
        </div>
        <DataTable
          :columns="allocationColumns"
          :rows="allocations"
          :row-actions="[{ name: 'remove', icon: 'delete', label: 'Remove' }]"
          @row-action="({ row }) => removeAllocation(row)"
        />
      </article>

        </div>

    <aside class="summary-card">
      <h2>Plan Summary</h2>
      <dl>
        <div><dt>Vehicle ID</dt><dd>{{ deliveryForm.vehicleId || '-' }}</dd></div>
        <div><dt>Allocations</dt><dd>{{ allocations.length }}</dd></div>
        <div><dt>Planned Units</dt><dd>{{ plannedUnits }}</dd></div>
        <div class="summary-card__total"><dt>Expected Revenue</dt><dd>{{ expectedRevenue }}</dd></div>
      </dl>
      <BaseButton variant="primary" icon="route" full-width @click="submitDelivery">Optimize Route</BaseButton>
    </aside>
  </section>
</template>
