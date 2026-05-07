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
import { materialPurchaseApi, productApi } from '../services/storeApi'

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

const isEditDrawerOpen = ref(false)
const isHistoryModalOpen = ref(false)
const products = ref([])
const selectedProduct = ref(null)
const isLoading = ref(false)
const errorMessage = ref('')
const isSavingProduct = ref(false)
const isRecordingPurchase = ref(false)
const isLoadingPrices = ref(false)
const purchaseError = ref('')
const purchaseMessage = ref('')
const priceHistory = ref([])
const productForm = ref({
  productCode: '',
  productName: '',
  basePrice: '',
  unit: '',
  category: '',
  status: 'ACTIVE',
})
const purchaseForm = ref({
  materialId: '',
  purchaseDate: new Date().toISOString().slice(0, 10),
  quantity: '1',
  unitCost: '0',
  supplierName: '',
  note: '',
})

const productSubtitle = computed(() =>
  selectedProduct.value?.id ? `Modify attributes for ${selectedProduct.value.code}` : 'Create product attributes',
)

const historySubtitle = computed(() =>
  selectedProduct.value ? `Tracking SKU ${selectedProduct.value.code}` : 'Tracking product pricing',
)

function normalizeStatus(statusValue = 'active') {
  return ['inactive', 'review'].includes(String(statusValue).toLowerCase()) ? String(statusValue).toLowerCase() : 'active'
}

function mapProduct(product) {
  return {
    id: product.id,
    code: product.productCode,
    name: product.productName,
    category: product.category || product.unit || '-',
    basePrice: product.basePrice ? `$${product.basePrice}` : '-',
    status: normalizeStatus(product.status),
    stock: product.unit || '-',
    raw: product,
  }
}

async function loadProducts() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await productApi.list({ page: 0, size: 100, sort: ['productName,asc'] })
    products.value = (response?.content || []).map(mapProduct)
  } catch (error) {
    errorMessage.value = error.message
    products.value = []
  } finally {
    isLoading.value = false
  }
}

function openCreateDrawer() {
  selectedProduct.value = null
  productForm.value = {
    productCode: '',
    productName: '',
    basePrice: '',
    unit: '',
    category: '',
    status: 'ACTIVE',
  }
  isEditDrawerOpen.value = true
}

function openEditDrawer(product) {
  selectedProduct.value = product
  productForm.value = {
    productCode: product.code || '',
    productName: product.name || '',
    basePrice: product.raw?.basePrice === undefined || product.raw?.basePrice === null ? '' : String(product.raw.basePrice),
    unit: product.raw?.unit || '',
    category: product.raw?.category || '',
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

async function recordMaterialPurchase() {
  isRecordingPurchase.value = true
  purchaseError.value = ''
  purchaseMessage.value = ''

  try {
    const purchase = await materialPurchaseApi.create(Number(purchaseForm.value.materialId), {
      purchaseDate: purchaseForm.value.purchaseDate,
      quantity: Number(purchaseForm.value.quantity),
      unitCost: Number(purchaseForm.value.unitCost),
      supplierName: purchaseForm.value.supplierName.trim() || undefined,
      note: purchaseForm.value.note.trim() || undefined,
    })

    purchaseMessage.value = `Purchase recorded${purchase?.totalAmount ? `: $${purchase.totalAmount}` : '.'}`
  } catch (error) {
    purchaseError.value = error.message
  } finally {
    isRecordingPurchase.value = false
  }
}

async function saveProduct() {
  isSavingProduct.value = true
  errorMessage.value = ''

  try {
    const payload = {
      productName: productForm.value.productName.trim(),
      unit: productForm.value.unit.trim() || undefined,
      category: productForm.value.category.trim() || undefined,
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
    errorMessage.value = error.message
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

onMounted(loadProducts)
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
      <FormField v-model="productForm.productName" label="Product Name" />
      <FormField v-model="productForm.productCode" label="Product Code" :invalid="Boolean(selectedProduct?.id)" />
      <FormField v-model="productForm.basePrice" label="Base Price" type="number" :invalid="Boolean(selectedProduct?.id)" />
      <FormField
        v-model="productForm.category"
        label="Category"
        placeholder="Category"
      />
      <FormField v-model="productForm.unit" label="Unit" placeholder="pcs" />
    </div>

    <div class="drawer-info">
      <span class="drawer-info__icon">i</span>
      <p>Changing the base price will automatically create a log in the Price History for audit compliance.</p>
    </div>

    <div class="drawer-section">
      <h3>Material Purchase</h3>
      <div class="form-grid form-grid--single">
        <FormField v-model="purchaseForm.materialId" label="Material ID" type="number" placeholder="1001" />
        <FormField v-model="purchaseForm.purchaseDate" label="Purchase Date" type="date" />
        <FormField v-model="purchaseForm.quantity" label="Quantity" type="number" placeholder="10" />
        <FormField v-model="purchaseForm.unitCost" label="Unit Cost" type="number" placeholder="25.50" />
        <FormField v-model="purchaseForm.supplierName" label="Supplier" placeholder="Acme Supply" />
        <FormField v-model="purchaseForm.note" label="Note" type="textarea" placeholder="Purchase notes..." />
      </div>
      <p v-if="purchaseError" class="feedback-message feedback-message--error">{{ purchaseError }}</p>
      <p v-else-if="purchaseMessage" class="feedback-message feedback-message--success">{{ purchaseMessage }}</p>
      <BaseButton variant="secondary" icon="add" full-width @click="recordMaterialPurchase">
        {{ isRecordingPurchase ? 'Recording...' : 'Record Purchase' }}
      </BaseButton>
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
