<script setup>
import { computed, onMounted, ref } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import BaseDrawer from '../components/BaseDrawer.vue'
import BaseInput from '../components/BaseInput.vue'
import BaseModal from '../components/BaseModal.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { categoryApi, materialPurchaseApi, productApi } from '../services/storeApi'

const columns = [
  { key: 'code', label: 'Product Code', type: 'code' },
  { key: 'name', label: 'Product Name', type: 'strong' },
  { key: 'category', label: 'Category' },
  { key: 'basePrice', label: 'Base Price ($)', align: 'right' },
  { key: 'stock', label: 'Stock' },
  { key: 'status', label: 'Status', type: 'status' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'right' },
]

const productActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'history', icon: 'history', label: 'View price history' },
]

const unitOptions = [
  { value: '', label: 'Select Unit...' },
  { value: 'Piece', label: 'Piece' },
  { value: 'Pack', label: 'Pack' },
  { value: 'Box', label: 'Box' },
  { value: 'Set', label: 'Set' },
  { value: 'Kilogram', label: 'Kilogram' },
  { value: 'Gram', label: 'Gram' },
  { value: 'Liter', label: 'Liter' },
  { value: 'Milliliter', label: 'Milliliter' },
  { value: 'Meter', label: 'Meter' },
  { value: 'Roll', label: 'Roll' },
]

const isEditDrawerOpen = ref(false)
const isHistoryModalOpen = ref(false)
const products = ref([])
const categoryOptions = ref([{ value: '', label: 'Select Category...' }])
const selectedProduct = ref(null)
const isLoading = ref(false)
const errorMessage = ref('')
const productFormErrors = ref({})
const isSavingProduct = ref(false)
const isLoadingPrices = ref(false)
const priceHistory = ref([])
const productForm = ref({
  productCode: '',
  productName: '',
  basePrice: '',
  unit: '',
  categoryId: '',
  status: 'ACTIVE',
})

// Pagination
const page = ref(0)
const size = ref(25)
const total = ref(0)

function canPrev() {
  return page.value > 0
}

function canNext() {
  return (page.value + 1) * size.value < total.value
}

function prevPage() {
  if (!canPrev()) return
  page.value -= 1
  loadProducts()
}

function nextPage() {
  if (!canNext()) return
  page.value += 1
  loadProducts()
}

const productSubtitle = computed(() =>
  selectedProduct.value?.id ? `Modify attributes for ${selectedProduct.value.code}` : 'Create product attributes',
)

const historySubtitle = computed(() =>
  selectedProduct.value ? `Tracking SKU ${selectedProduct.value.code}` : 'Tracking product pricing',
)

function normalizeStatus(statusValue = 'active') {
  return ['inactive', 'review'].includes(String(statusValue).toLowerCase()) ? String(statusValue).toLowerCase() : 'active'
}

function getCategoryName(product) {
  return product.categoryName || product.category?.categoryName || product.category || '-'
}

function mapProduct(product) {
  return {
    id: product.id,
    code: product.productCode,
    name: product.productName,
    category: getCategoryName(product),
    basePrice: product.basePrice ? `$${product.basePrice}` : '-',
    status: normalizeStatus(product.status),
    stock: product.unit || '-',
    raw: product,
  }
}

function clearProductFormErrors() {
  productFormErrors.value = {}
}

function clearProductFieldError(field) {
  if (!productFormErrors.value[field]) return

  productFormErrors.value = {
    ...productFormErrors.value,
    [field]: '',
  }
}

function getProductErrorField(message = '') {
  const normalizedMessage = message.toLowerCase()

  if (normalizedMessage.includes('code')) return 'productCode'
  if (normalizedMessage.includes('name')) return 'productName'
  if (normalizedMessage.includes('price')) return 'basePrice'
  if (normalizedMessage.includes('category')) return 'categoryId'
  if (normalizedMessage.includes('unit')) return 'unit'

  return 'productName'
}

function setProductFormError(message) {
  const normalizedMessage = message || 'Unable to save product.'

  productFormErrors.value = {
    [getProductErrorField(normalizedMessage)]: normalizedMessage,
  }
}

async function loadCategories() {
  const response = await categoryApi.list({
    status: 'ACTIVE',
    page: 0,
    size: 100,
    sort: ['categoryName,asc'],
  })
console.log('Loaded categories:', response)
  categoryOptions.value = [
    { value: '', label: 'Select Category...' },
    ...(response?.content || []).map((category) => ({
      value: category.id,
      label: `${category.categoryName} (${category.categoryCode})`,
    })),
  ]
}

async function loadProducts() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await productApi.list({ page: page.value, size: size.value, sort: ['productName,asc'] })
    products.value = (response?.content || []).map(mapProduct)
    total.value = response?.totalElements ?? (response?.content?.length || products.value.length)
  } catch (error) {
    errorMessage.value = error.message
    products.value = []
    total.value = 0
  } finally {
    isLoading.value = false
  }
}

function openCreateDrawer() {
  selectedProduct.value = null
  clearProductFormErrors()
  productForm.value = {
    productCode: '',
    productName: '',
    basePrice: '',
    unit: '',
    categoryId: '',
    status: 'ACTIVE',
  }
  isEditDrawerOpen.value = true
}

function openEditDrawer(product) {
  selectedProduct.value = product
  clearProductFormErrors()
  productForm.value = {
    productCode: product.code || '',
    productName: product.name || '',
    basePrice: product.raw?.basePrice === undefined || product.raw?.basePrice === null ? '' : String(product.raw.basePrice),
    unit: product.raw?.unit || '',
    categoryId: product.raw?.categoryId || product.raw?.category?.id || '',
    status: product.raw?.status || 'ACTIVE',
  }
  isEditDrawerOpen.value = true
}

function openHistoryModal(product) {
  selectedProduct.value = product
  isHistoryModalOpen.value = true
  loadPriceHistory(product.id)
}

function handleProductAction({ action, row }) {
  if (action === 'edit') {
    openEditDrawer(row)
  }

  if (action === 'history') {
    openHistoryModal(row)
  }
}

async function saveProduct() {
  isSavingProduct.value = true
  clearProductFormErrors()

  try {
    const payload = {
      productName: productForm.value.productName.trim(),
      unit: productForm.value.unit.trim() || undefined,
      categoryId: String(productForm.value.categoryId || '').trim() || undefined,
      status: productForm.value.status || undefined,
      basePrice: productForm.value.basePrice === '' ? undefined : Number(productForm.value.basePrice),
    }
    console.log('Saving product with payload:', payload)
    console.log('Selected product:', productForm.value)
    if (selectedProduct.value?.id) {
      await productApi.update(selectedProduct.value.id, payload)
    } else {
      await productApi.create({
        ...payload,
        productCode: productForm.value.productCode.trim(),
      })
    }

    isEditDrawerOpen.value = false
    await loadProducts()
  } catch (error) {
    setProductFormError(error.message)
  } finally {
    isSavingProduct.value = false
  }
}

async function loadPriceHistory(productId) {
  isLoadingPrices.value = true
  priceHistory.value = []

  try {
    priceHistory.value = await productApi.listPrices(productId)
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isLoadingPrices.value = false
  }
}

onMounted(async () => {
  try {
    await Promise.all([loadProducts(), loadCategories()])
  } catch (error) {
    errorMessage.value = error.message
  }
})
</script>

<template>
  <PageHeader
    title="Product Catalog"
    description="Maintain products, base prices, inventory status, and price history."
    :actions="[
      { label: 'Import', variant: 'secondary', icon: 'upload' },
      { id: 'new-product', label: 'New Product', variant: 'primary', icon: 'add' },
    ]"
    @action="(action) => action.id === 'new-product' && openCreateDrawer()"
  />

  <section class="toolbar">
    <BaseInput class="toolbar__search" icon="search" placeholder="Search code or name..." />
  </section>

  <p v-if="isLoading" class="feedback-message">Loading products...</p>
  <p v-else-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>

  <DataTable
    class="desktop-table"
    :columns="columns"
    :rows="products"
    :row-actions="productActions"
    @row-action="handleProductAction"
  />

  <footer class="table-card__footer pagination-footer">
    <p>Showing <strong>{{ products.length ? page*size + 1 : 0 }}</strong> to <strong>{{ Math.min((page+1)*size, total) }}</strong> of <strong>{{ total }}</strong></p>
    <div class="pagination">
      <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
      <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
      <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
    </div>
  </footer>

  <section class="mobile-list">
    <div v-for="product in products" :key="product.id" class="record-card-shell">
      <RecordCard
        :title="product.name"
        :eyebrow="product.code"
        :status="product.status"
        :meta="[
          { label: 'Current Price', value: product.basePrice },
          { label: 'Stock', value: product.stock },
        ]"
      />
      <div class="record-card-actions">
        <BaseButton variant="secondary" icon="edit" @click="openEditDrawer(product)">Edit</BaseButton>
        <BaseButton variant="secondary" icon="history" @click="openHistoryModal(product)">History</BaseButton>
      </div>
    </div>
  </section>

  <BaseDrawer
    title="Edit Product"
    :subtitle="productSubtitle"
    :open="isEditDrawerOpen"
    @close="isEditDrawerOpen = false"
  >
    <div class="form-grid form-grid--single">
      <FormField
        v-model="productForm.productName"
        label="Product Name"
        :error-message="productFormErrors.productName"
        @update:model-value="clearProductFieldError('productName')"
      />
      <FormField
        v-model="productForm.productCode"
        label="Product Code"
        :error-message="productFormErrors.productCode"
        @update:model-value="clearProductFieldError('productCode')"
      />
      <FormField
        v-model="productForm.basePrice"
        label="Base Price"
        type="number"
        :error-message="productFormErrors.basePrice"
        @update:model-value="clearProductFieldError('basePrice')"
      />
      <FormField
        v-model="productForm.categoryId"
        label="Category"
        type="select"
        :options="categoryOptions"
        :error-message="productFormErrors.categoryId"
        @update:model-value="clearProductFieldError('categoryId')"
      />
      <FormField
        v-model="productForm.unit"
        label="Unit"
        type="select"
        :options="unitOptions"
        :error-message="productFormErrors.unit"
        @update:model-value="clearProductFieldError('unit')"
      />
    </div>

    <div class="drawer-info">
      <span class="drawer-info__icon">i</span>
      <p>Changing the base price will automatically create a log in the Price History for audit compliance.</p>
    </div>

    <template #footer>
      <BaseButton variant="secondary" @click="isEditDrawerOpen = false">Discard</BaseButton>
      <BaseButton variant="primary" icon="save" @click="saveProduct">
        {{ isSavingProduct ? 'Saving...' : 'Save Changes' }}
      </BaseButton>
    </template>
  </BaseDrawer>

  <BaseModal
    title="Price History"
    :subtitle="historySubtitle"
    :open="isHistoryModalOpen"
    @close="isHistoryModalOpen = false"
  >
    <div class="timeline timeline--modal">
      <div v-if="isLoadingPrices"><strong>Loading...</strong><span>Fetching price history</span><time>{{ selectedProduct?.code || '-' }}</time></div>
      <template v-else>
        <div v-for="price in priceHistory" :key="price.id">
          <strong>${{ price.price }}</strong><span>{{ price.note || (price.active ? 'Active price' : 'Inactive price') }}</span><time>{{ price.effectiveFrom }} - {{ price.effectiveTo || 'Open' }}</time>
        </div>
      </template>
      <div v-if="!isLoadingPrices && priceHistory.length === 0"><strong>-</strong><span>No price history from API</span><time>{{ selectedProduct?.code || '-' }}</time></div>
    </div>
    <footer class="modal-panel__footer">
      <BaseButton variant="primary" icon="analytics" @click="isHistoryModalOpen = false">
        View Detailed Price Analytics
      </BaseButton>
    </footer>
  </BaseModal>
</template>
