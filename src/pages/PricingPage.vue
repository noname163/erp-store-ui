<script setup>
import { onMounted, ref } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import BaseInput from '../components/BaseInput.vue'
import BaseModal from '../components/BaseModal.vue'
import BaseSelect from '../components/BaseSelect.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { customerApi, customerProductPriceApi, productApi } from '../services/storeApi'

const columns = [
  { key: 'customer', label: 'Customer', type: 'strong' },
  { key: 'product', label: 'Product' },
  { key: 'pricingType', label: 'Pricing Type' },
  { key: 'value', label: 'Value', align: 'right' },
  { key: 'period', label: 'Validity Period' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'center' },
]

const isPricingRuleModalOpen = ref(false)
const pricingRules = ref([])
const customerOptions = ref([{ value: '', label: 'All Customers' }])
const productOptions = ref([{ value: '', label: 'All Products' }])
const selectedCustomerId = ref('')
const selectedProductId = ref('')
const selectedActiveOnly = ref('true')
const isLoading = ref(false)
const isSaving = ref(false)
const errorMessage = ref('')
const pricingForm = ref({
  customerId: '',
  productId: '',
  pricingType: 'FIXED',
  fixedPrice: '',
  discountPercent: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
})

// Pagination
const page = ref(0)
const size = ref(25)
const total = ref(0)
function canPrev() { return page.value > 0 }
function canNext() { return (page.value + 1) * size.value < total.value }
function prevPage() { if (!canPrev()) return; page.value -= 1; loadPricingRules() }
function nextPage() { if (!canNext()) return; page.value += 1; loadPricingRules() }

const activeOptions = [
  { value: 'true', label: 'Active Rules' },
  { value: 'false', label: 'All Rules' },
]

function normalizeCollection(response) {
  return response?.content || []
}

function formatMoney(value) {
  return value === null || value === undefined ? '-' : `$${Number(value).toFixed(2)}`
}

function mapRule(rule) {
  const customer = customerOptions.value.find((option) => option.value === String(rule.customerId))?.label || `Customer ${rule.customerId}`
  const product = productOptions.value.find((option) => option.value === String(rule.productId))?.label || `Product ${rule.productId}`
  const value = rule.pricingType === 'DISCOUNT' ? `${rule.discountPercent || 0}% off` : formatMoney(rule.fixedPrice)

  return {
    id: rule.id,
    customer,
    product,
    pricingType: rule.pricingType,
    value,
    period: `${rule.effectiveFrom || '-'} - ${rule.effectiveTo || 'Open'}`,
    status: rule.active === false ? 'inactive' : 'active',
  }
}

async function loadLookups() {
  const [customers, products] = await Promise.all([
    customerApi.list({ page: 0, size: 100, sort: ['customerName,asc'] }),
    productApi.list({ page: 0, size: 100, sort: ['productName,asc'] }),
  ])

  customerOptions.value = [
    { value: '', label: 'All Customers' },
    ...normalizeCollection(customers).map((customer) => ({
      value: String(customer.id),
      label: `${customer.customerName} (${customer.customerCode})`,
    })),
  ]
  productOptions.value = [
    { value: '', label: 'All Products' },
    ...normalizeCollection(products).map((product) => ({
      value: String(product.id),
      label: `${product.productName} (${product.productCode})`,
    })),
  ]
}

async function loadPricingRules() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await customerProductPriceApi.list({
      customerId: selectedCustomerId.value,
      productId: selectedProductId.value,
      activeOnly: selectedActiveOnly.value === 'true',
      page: page.value,
      size: size.value,
      sort: ['effectiveFrom,desc'],
    })
    pricingRules.value = normalizeCollection(response).map(mapRule)
    total.value = response?.totalElements ?? pricingRules.value.length
  } catch (error) {
    errorMessage.value = error.message
    pricingRules.value = []
  } finally {
    isLoading.value = false
  }
}

async function savePricingRule() {
  isSaving.value = true
  errorMessage.value = ''

  try {
    await customerProductPriceApi.create({
      customerId: Number(pricingForm.value.customerId),
      productId: Number(pricingForm.value.productId),
      pricingType: pricingForm.value.pricingType,
      fixedPrice: pricingForm.value.fixedPrice === '' ? undefined : Number(pricingForm.value.fixedPrice),
      discountPercent: pricingForm.value.discountPercent === '' ? undefined : Number(pricingForm.value.discountPercent),
      effectiveFrom: pricingForm.value.effectiveFrom,
      effectiveTo: pricingForm.value.effectiveTo || undefined,
      active: true,
    })
    isPricingRuleModalOpen.value = false
    await loadPricingRules()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSaving.value = false
  }
}

onMounted(async () => {
  try {
    await loadLookups()
    await loadPricingRules()
  } catch (error) {
    errorMessage.value = error.message
  }
})
</script>

<template>
  <PageHeader
    title="Customer Product Pricing"
    description="Manage customer-specific product price overrides and promotional rules."
    :actions="[{ id: 'add-pricing-rule', label: 'Add Pricing Rule', variant: 'primary', icon: 'add' }]"
    @action="(action) => action.id === 'add-pricing-rule' && (isPricingRuleModalOpen = true)"
  />

  <section class="toolbar">
    <BaseInput class="toolbar__search" icon="search" placeholder="Search rules, customers..." />
    <div class="toolbar__filters">
      <BaseSelect v-model="selectedCustomerId" :options="customerOptions" @update:model-value="loadPricingRules" />
      <BaseSelect v-model="selectedProductId" :options="productOptions" @update:model-value="loadPricingRules" />
      <BaseSelect v-model="selectedActiveOnly" :options="activeOptions" @update:model-value="loadPricingRules" />
    </div>
  </section>

  <p v-if="isLoading" class="feedback-message">Loading pricing rules...</p>
  <p v-else-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>

  <DataTable class="desktop-table" :columns="columns" :rows="pricingRules" />

  <footer class="table-card__footer pagination-footer">
    <p>Showing <strong>{{ pricingRules.length ? page*size + 1 : 0 }}</strong> to <strong>{{ Math.min((page+1)*size, total) }}</strong> of <strong>{{ total }}</strong></p>
    <div class="pagination">
      <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
      <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
      <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
    </div>
  </footer>

  <section class="mobile-list">
    <RecordCard
      v-for="rule in pricingRules"
      :key="rule.id"
      :title="rule.customer"
      :eyebrow="rule.pricingType"
      :status="rule.status"
      :meta="[
        { label: 'Product', value: rule.product },
        { label: 'Value', value: rule.value },
        { label: 'Range', value: rule.period },
        { label: 'Pricing Type', value: rule.pricingType },
      ]"
    />
  </section>

  <BaseModal
    title="Add New Pricing Rule"
    :open="isPricingRuleModalOpen"
    @close="isPricingRuleModalOpen = false"
  >
    <div class="form-grid">
      <FormField v-model="pricingForm.customerId" label="Select Customer" type="select" :options="customerOptions" />
      <FormField v-model="pricingForm.productId" label="Select Product" type="select" :options="productOptions" />
      <FormField v-model="pricingForm.pricingType" label="Pricing Type" type="select" :options="[{ value: 'FIXED', label: 'Fixed Price' }, { value: 'DISCOUNT', label: 'Discount Percent' }]" />
      <FormField v-model="pricingForm.fixedPrice" label="Fixed Price" type="number" placeholder="0.00" />
      <FormField v-model="pricingForm.discountPercent" label="Discount Percent" type="number" placeholder="0" />
      <FormField v-model="pricingForm.effectiveFrom" label="Effective From" type="date" />
      <FormField v-model="pricingForm.effectiveTo" label="Effective To" type="date" />
    </div>
    <footer class="modal-panel__footer">
      <BaseButton variant="secondary" icon="close" @click="isPricingRuleModalOpen = false">Cancel</BaseButton>
      <BaseButton variant="primary" icon="save" @click="savePricingRule">
        {{ isSaving ? 'Saving...' : 'Save Rule' }}
      </BaseButton>
    </footer>
  </BaseModal>
</template>
